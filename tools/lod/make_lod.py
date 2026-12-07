# blender -b --factory-startup --python tools/lod/make_lod.py -- <src.glb> <lod1.glb> <lod2.glb> [r1=0.5] [r2=0.2]
# Hoặc chạy theo lô:
# blender -b --factory-startup --python tools/lod/make_lod.py -- --batch <jobs.json>
#
# Tạo LOD1 (~50% tam giác) và LOD2 (~20% tam giác) bằng Decimate (COLLAPSE) cho model .glb tĩnh (không xương),
# giữ nguyên viền bóng (sharp edges / smooth flags), toạ độ UV và màu đỉnh (COLOR_0).
import bpy
import bmesh
import json
import math
import os
import sys

SHARP_ANGLE = math.radians(38.0)
MIN_MODEL_TRIS = 24
MIN_PART_TRIS = 8


def count_tris(meshes):
    return sum(sum(max(0, len(p.vertices) - 2) for p in o.data.polygons) for o in meshes)


def is_static_model(meshes):
    if not meshes:
        return False, 'no_mesh'
    if any(o.type == 'ARMATURE' for o in bpy.context.scene.objects):
        return False, 'rigged'
    if len(bpy.data.actions) > 0:
        return False, 'animated'
    for o in meshes:
        if o.data.shape_keys is not None:
            return False, 'shape_keys'
        if any(m.type == 'ARMATURE' for m in o.modifiers):
            return False, 'armature_mod'
    return True, None


def mark_sharp_edges(me):
    # Giữ viền bóng rõ nét ở các cạnh gập > 38° khi mesh có mặt smooth
    if not any(p.use_smooth for p in me.polygons):
        return
    bm = bmesh.new()
    bm.from_mesh(me)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.smooth:
            f0, f1 = e.link_faces[0], e.link_faces[1]
            if f0.smooth and f1.smooth and f0.normal.length > 1e-6 and f1.normal.length > 1e-6:
                if f0.normal.angle(f1.normal, 0.0) > SHARP_ANGLE:
                    e.smooth = False
    bm.to_mesh(me)
    bm.free()


def decimate_scene(meshes, target_ratio):
    for o in meshes:
        me = o.data
        part_tris = sum(max(0, len(p.vertices) - 2) for p in me.polygons)
        if part_tris <= MIN_PART_TRIS:
            continue
        mark_sharp_edges(me)
        ratio = max(target_ratio, MIN_PART_TRIS / float(part_tris))
        if ratio >= 0.98:
            continue
        d = o.modifiers.new('lod_decimate', 'DECIMATE')
        d.decimate_type = 'COLLAPSE'
        d.ratio = ratio
        d.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=d.name)


def export_glb(path):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    kw = dict(
        filepath=path,
        export_format='GLB',
        export_materials='EXPORT',
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_keep_originals=True,
        export_draco_mesh_compression_enable=True,
        export_animations=False,
        export_skins=False,
    )
    try:
        bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE', export_all_vertex_colors=True)
    except TypeError:
        bpy.ops.export_scene.gltf(**kw, export_colors=True)


def process_one(src, out1, out2, r1=0.5, r2=0.2):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)

    for o in list(bpy.context.scene.objects):
        if o.type in ('CAMERA', 'LIGHT'):
            bpy.data.objects.remove(o, do_unlink=True)

    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    ok, reason = is_static_model(meshes)
    if not ok:
        return {'src': src, 'skipped': reason}

    # Tách mesh dùng chung thành bản riêng để modifer không ảnh hưởng chéo
    for o in meshes:
        if o.data.users > 1:
            o.data = o.data.copy()

    tris0 = count_tris(meshes)
    if tris0 < MIN_MODEL_TRIS:
        return {'src': src, 'tris0': tris0, 'skipped': 'too_small'}

    # Lưu bản gốc LOD0 trong bộ nhớ để LOD2 decimate trực tiếp từ LOD0 (không bị lỗi chồng)
    backups = {o: o.data.copy() for o in meshes}

    # --- LOD1 (~50%) ---
    decimate_scene(meshes, r1)
    tris1 = count_tris(meshes)
    has_uv = any(len(o.data.uv_layers) > 0 for o in meshes)
    has_col = any(len(o.data.color_attributes) > 0 for o in meshes)
    made1 = tris1 > 0 and tris1 <= tris0 * 0.85
    if made1:
        export_glb(out1)

    # Khôi phục LOD0 để decimate LOD2 (~20%)
    for o, orig_me in backups.items():
        old = o.data
        o.data = orig_me
        if old.users == 0:
            bpy.data.meshes.remove(old)

    decimate_scene(meshes, r2)
    tris2 = count_tris(meshes)
    made2 = tris2 > 0 and tris2 <= (tris1 if made1 else tris0) * 0.85
    if made2:
        export_glb(out2)

    return {
        'src': src,
        'tris0': tris0,
        'tris1': tris1 if made1 else None,
        'tris2': tris2 if made2 else None,
        'uv': has_uv,
        'col': has_col,
        'lod1': out1 if made1 else None,
        'lod2': out2 if made2 else None,
    }


def main():
    argv = sys.argv[sys.argv.index('--') + 1:]
    if argv[0] == '--batch':
        jobs = json.load(open(argv[1], encoding='utf-8'))
        for jb in jobs:
            try:
                res = process_one(jb['src'], jb['lod1'], jb['lod2'], jb.get('r1', 0.5), jb.get('r2', 0.2))
                res['rel'] = jb.get('rel')
            except Exception as exc:
                res = {'src': jb['src'], 'rel': jb.get('rel'), 'error': str(exc)}
            print('LOD_JSON ' + json.dumps(res, ensure_ascii=False), flush=True)
    else:
        src, out1, out2 = argv[0], argv[1], argv[2]
        r1 = float(argv[3]) if len(argv) > 3 else 0.5
        r2 = float(argv[4]) if len(argv) > 4 else 0.2
        res = process_one(src, out1, out2, r1, r2)
        print('LOD_JSON ' + json.dumps(res, ensure_ascii=False), flush=True)


if __name__ == '__main__':
    main()
