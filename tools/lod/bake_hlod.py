# blender -b --factory-startup --python tools/lod/bake_hlod.py -- <src.glb> <out.hlod.glb> [--target-tris 3000]
# Nướng cụm HLOD thành .hlod.glb bằng Blender (Cycles GPU + Decimate giữ màu đỉnh + sharp edges 38° + Draco).
import argparse
import bpy
import bmesh
import json
import math
import os
import sys

SHARP_ANGLE = math.radians(38.0)


def setup_gpu():
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'GPU'
    want = os.environ.get('C3D_GPU', '1080').lower()
    order = [want, '4060' if want == '1080' else '1080'] if want in ('1080', '4060') else ['1080', '4060']
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for backend in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
        except Exception:
            continue
        devs = [d for d in prefs.devices if d.type == backend]
        if not devs:
            continue
        chosen = None
        for card in order:
            hits = [d for d in devs if card in d.name]
            if hits:
                chosen = hits[0]
                break
        if chosen is None:
            chosen = devs[0]
        for d in prefs.devices:
            d.use = (d == chosen)
        return f'{backend}:{chosen.name}'
    raise RuntimeError('Không thấy card NVIDIA (OPTIX/CUDA) cho Blender Cycles')


def count_tris(o):
    return sum(max(0, len(p.vertices) - 2) for p in o.data.polygons)


def bake_one(src, out_path, ratio=0.146, max_tris=6500, min_tris=120):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    gpu_used = setup_gpu()
    bpy.ops.import_scene.gltf(filepath=src)

    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    if not meshes:
        return {'src': src, 'error': 'no_mesh'}

    bpy.ops.object.select_all(action='DESELECT')
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    tris0 = count_tris(obj)
    # Gộp các đỉnh trùng/sát nhau (5 cm) để giảm chi tiết nhỏ, giữ màu đỉnh
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.05)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.smooth:
            f0, f1 = e.link_faces[0], e.link_faces[1]
            if f0.smooth and f1.smooth and f0.normal.length > 1e-6 and f1.normal.length > 1e-6:
                if f0.normal.angle(f1.normal, 0.0) > SHARP_ANGLE:
                    e.smooth = False
    bm.to_mesh(obj.data)
    bm.free()

    now_tris = count_tris(obj)
    target_tris = max(min_tris, min(max_tris, int(round(tris0 * ratio))))
    if now_tris > target_tris and now_tris > min_tris:
        eff_ratio = max(0.005, min(0.95, target_tris / float(now_tris)))
        d = obj.modifiers.new('hlod_decimate', 'DECIMATE')
        d.decimate_type = 'COLLAPSE'
        d.ratio = eff_ratio
        d.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=d.name)

    # Cụm siêu lớn (vd. zone-school 224k tris) có nhiều khối rời: nới ngưỡng gộp đỉnh + decimate bồi để luôn đạt ngân sách <= max_tris
    for weld_dist in (0.18, 0.40, 0.75):
        cur_tris = count_tris(obj)
        if cur_tris <= max_tris:
            break
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=weld_dist)
        bm.to_mesh(obj.data)
        bm.free()
        cur_tris = count_tris(obj)
        if cur_tris > max_tris:
            d2 = obj.modifiers.new('hlod_decimate_pass', 'DECIMATE')
            d2.decimate_type = 'COLLAPSE'
            d2.ratio = max(0.05, min(0.95, target_tris / float(cur_tris)))
            d2.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier=d2.name)

    proxy_tris = count_tris(obj)

    # Dùng 1 vật liệu duy nhất (màu đỉnh) → 1 draw call
    mat = bpy.data.materials.new(name='hlod_mat')
    mat.use_nodes = True
    obj.data.materials.clear()
    obj.data.materials.append(mat)

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    kw = dict(
        filepath=out_path,
        export_format='GLB',
        export_materials='EXPORT',
        export_yup=True,
        export_apply=True,
        export_texcoords=False,
        export_normals=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_animations=False,
        export_skins=False,
    )
    try:
        bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE', export_all_vertex_colors=True)
    except TypeError:
        bpy.ops.export_scene.gltf(**kw, export_colors=True)

    return {'src': src, 'out': out_path, 'tris0': tris0, 'proxyTris': proxy_tris, 'gpu': gpu_used}


def main():
    argv = sys.argv[sys.argv.index('--') + 1:]
    ap = argparse.ArgumentParser()
    ap.add_argument('pos', nargs='*')
    ap.add_argument('--batch', help='JSON danh sách job [{name, src, out}]')
    ap.add_argument('--ratio', type=float, default=0.146)
    ap.add_argument('--max-tris', type=int, default=6500)
    args = ap.parse_args(argv)
    if args.batch:
        jobs = json.load(open(args.batch, encoding='utf-8'))
        for jb in jobs:
            try:
                res = bake_one(jb['src'], jb['out'], jb.get('ratio', args.ratio), jb.get('max_tris', args.max_tris))
                res['name'] = jb['name']
            except Exception as exc:
                res = {'name': jb['name'], 'src': jb['src'], 'error': str(exc)}
            print('HLOD_JSON ' + json.dumps(res, ensure_ascii=False), flush=True)
    else:
        res = bake_one(args.pos[0], args.pos[1], args.ratio, args.max_tris)
        print('HLOD_JSON ' + json.dumps(res, ensure_ascii=False), flush=True)


if __name__ == '__main__':
    main()
