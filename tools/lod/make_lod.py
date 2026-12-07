# blender -b --factory-startup --python tools/lod/make_lod.py -- <src.glb> <lod1.glb> <lod2.glb> [--r1 0.382] [--r2 0.146] [--no-bake]
# Hoặc chạy theo lô:
# blender -b --factory-startup --python tools/lod/make_lod.py -- --batch <jobs.json>
#
# Tạo LOD1 (~38.2% = 1/φ²) và LOD2 (~14.6% = 1/φ⁴) tam giác cho model .glb tĩnh (không xương),
# giữ UV0, viền hình (sharp edges 38° / delimit UV+MATERIAL) và màu đỉnh (COLOR_0),
# nướng normal map tiếp tuyến từ LOD0 xuống LOD1/LOD2 bằng Cycles GPU (OPTIX/CUDA),
# xuất GLB nén Draco.
import argparse
import bpy
import bmesh
import json
import math
import os
import sys
import tempfile
from mathutils import Vector

SHARP_ANGLE = math.radians(38.0)
MIN_MODEL_TRIS = 24
MIN_PART_TRIS = 8
MIN_BAKE_TRIS = 64
PHI_R1 = 0.382
PHI_R2 = 0.146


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


def setup_gpu():
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'GPU'
    sc.cycles.samples = 8
    sc.cycles.use_adaptive_sampling = False
    sc.cycles.use_denoising = False
    want = os.environ.get('C3D_GPU', '1080').lower()
    order = [want, '4060' if want == '1080' else '1080'] if want in ('1080', '4060') else ['1080', '4060']
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for backend in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
        except Exception:
            continue
        gpu_devs = [d for d in prefs.devices if d.type == backend]
        if not gpu_devs:
            continue
        chosen = None
        for card in order:
            hits = [d for d in gpu_devs if card in d.name]
            if hits:
                chosen = hits[0]
                break
        if chosen is None:
            chosen = gpu_devs[0]
        for d in prefs.devices:
            d.use = (d == chosen)
        return f'{backend}:{chosen.name}'
    raise RuntimeError('Không thấy card NVIDIA (OPTIX/CUDA) cho Cycles — cấm nướng bằng CPU')


def mark_sharp_edges(me):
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


def decimate_object(o, target_ratio):
    me = o.data
    part_tris = sum(max(0, len(p.vertices) - 2) for p in me.polygons)
    if part_tris <= MIN_PART_TRIS:
        return part_tris
    mark_sharp_edges(me)
    eff_ratio = max(target_ratio, MIN_PART_TRIS / float(part_tris))
    if eff_ratio >= 0.98:
        return part_tris

    target_tris = max(MIN_PART_TRIS, int(round(part_tris * target_ratio)))
    has_uv = len(me.uv_layers) > 0
    has_mat = len(me.materials) > 1
    strategies = []
    if has_uv and has_mat:
        strategies.append({'UV', 'MATERIAL'})
    if has_uv:
        strategies.append({'UV'})
    if has_mat:
        strategies.append({'MATERIAL'})
    strategies.append(set())

    orig_data = me.copy()
    best_data = None
    best_diff = float('inf')

    for delim in strategies:
        work_data = orig_data.copy()
        o.data = work_data
        bpy.context.view_layer.objects.active = o
        d = o.modifiers.new('lod_decimate', 'DECIMATE')
        d.decimate_type = 'COLLAPSE'
        d.ratio = eff_ratio
        d.use_collapse_triangulate = True
        d.delimit = delim
        bpy.ops.object.modifier_apply(modifier=d.name)

        now_tris = sum(max(0, len(p.vertices) - 2) for p in o.data.polygons)
        diff = abs(now_tris - target_tris)
        if now_tris <= target_tris * 1.18 and now_tris >= max(MIN_PART_TRIS, target_tris * 0.68):
            if best_data is not None and best_data != o.data:
                bpy.data.meshes.remove(best_data)
            best_data = o.data
            break
        if diff < best_diff:
            prev = best_data
            best_diff = diff
            best_data = work_data
            if prev is not None and prev != work_data:
                bpy.data.meshes.remove(prev)
        else:
            o.data = best_data if best_data is not None else orig_data
            bpy.data.meshes.remove(work_data)

    if best_data is not None and o.data != best_data:
        o.data = best_data

    now_tris = sum(max(0, len(p.vertices) - 2) for p in o.data.polygons)
    if now_tris > target_tris * 1.20 and now_tris > 24:
        d2 = o.modifiers.new('lod_decimate2', 'DECIMATE')
        d2.decimate_type = 'COLLAPSE'
        d2.ratio = max(target_tris / float(now_tris), 0.05)
        d2.use_collapse_triangulate = True
        d2.delimit = {'MATERIAL'} if has_mat else set()
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=d2.name)
        now_tris = sum(max(0, len(p.vertices) - 2) for p in o.data.polygons)

    if orig_data.users == 0:
        bpy.data.meshes.remove(orig_data)
    return now_tris


def decimate_scene(meshes, target_ratio):
    for o in meshes:
        decimate_object(o, target_ratio)


def bbox_diag(meshes):
    pts = []
    for o in meshes:
        for v in o.bound_box:
            pts.append(o.matrix_world @ Vector(v))
    if not pts:
        return 1.0
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return max(0.05, (mx - mn).length)


def ensure_uv_lod(lod_meshes):
    uv_name = 'UV_LOD'
    for o in lod_meshes:
        me = o.data
        if len(me.uv_layers) == 0:
            me.uv_layers.new(name='UVMap')
        uv = me.uv_layers.get(uv_name) or me.uv_layers.new(name=uv_name)
        me.uv_layers.active = uv
        uv.active_render = False
    bpy.ops.object.select_all(action='DESELECT')
    for o in lod_meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = lod_meshes[0]
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.02, scale_to_bounds=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    return uv_name


def make_hi_proxy(lod0_backups, orig_transforms):
    copies = []
    col = bpy.context.scene.collection
    for idx, (o_ref, me_copy) in enumerate(lod0_backups.items()):
        me = me_copy.copy()
        hi = bpy.data.objects.new(f'__hi_{idx}', me)
        hi.matrix_world = orig_transforms[o_ref].copy()
        col.objects.link(hi)
        copies.append(hi)
    bpy.ops.object.select_all(action='DESELECT')
    for c in copies:
        c.select_set(True)
    bpy.context.view_layer.objects.active = copies[0]
    if len(copies) > 1:
        bpy.ops.object.join()
    hi_obj = bpy.context.view_layer.objects.active
    hi_obj.name = '__LOD0_HIGH'
    return hi_obj


def bake_normal_from_lod0(lod0_backups, orig_transforms, lod_meshes, tris0, name_tag):
    if tris0 < MIN_BAKE_TRIS or not lod_meshes:
        return None
    tex_size = 512 if tris0 >= 1500 else 256
    uv_name = ensure_uv_lod(lod_meshes)
    hi_obj = make_hi_proxy(lod0_backups, orig_transforms)
    diag = bbox_diag(lod_meshes)

    img = bpy.data.images.new(name_tag, width=tex_size, height=tex_size, alpha=False, float_buffer=False)
    img.colorspace_settings.name = 'Non-Color'

    # Chuẩn bị vật liệu riêng cho LOD để gắn node ảnh nướng
    mat_map = {}
    bake_nodes = []
    for o in lod_meshes:
        if len(o.data.materials) == 0:
            m = bpy.data.materials.new(name=f'mat_{name_tag}')
            m.use_nodes = True
            o.data.materials.append(m)
        for i, m in enumerate(list(o.data.materials)):
            if m is None:
                m = bpy.data.materials.new(name=f'mat_{name_tag}_{i}')
                m.use_nodes = True
                o.data.materials[i] = m
            if m not in mat_map:
                mc = m.copy()
                mc.use_nodes = True
                nt = mc.node_tree
                bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
                if bsdf is None:
                    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
                    out_n = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None) or nt.nodes.new('ShaderNodeOutputMaterial')
                    nt.links.new(bsdf.outputs['BSDF'], out_n.inputs['Surface'])
                tex_node = nt.nodes.new('ShaderNodeTexImage')
                tex_node.image = img
                tex_node.select = True
                nt.nodes.active = tex_node
                uv_node = nt.nodes.new('ShaderNodeUVMap')
                uv_node.uv_map = uv_name
                nt.links.new(uv_node.outputs['UV'], tex_node.inputs['Vector'])
                mat_map[m] = (mc, tex_node, uv_node, bsdf)
                bake_nodes.append((nt, tex_node))
            o.data.materials[i] = mat_map[m][0]

    sc = bpy.context.scene
    sc.render.bake.use_selected_to_active = True
    sc.render.bake.normal_space = 'TANGENT'
    sc.render.bake.cage_extrusion = max(0.008, min(0.5, diag * 0.035))
    sc.render.bake.max_ray_distance = max(0.03, min(2.0, diag * 0.14))
    sc.render.bake.margin = 4

    for idx, lo in enumerate(lod_meshes):
        sc.render.bake.use_clear = (idx == 0)
        bpy.ops.object.select_all(action='DESELECT')
        hi_obj.select_set(True)
        lo.select_set(True)
        bpy.context.view_layer.objects.active = lo
        bpy.ops.object.bake(type='NORMAL')

    # Lưu PNG nén rồi nạp lại + pack để GLB gọn tối đa
    with tempfile.NamedTemporaryFile(suffix='.png', delete=False) as tf:
        tmp_png = tf.name
    try:
        img.filepath_raw = tmp_png
        img.file_format = 'PNG'
        img.save()
        img_packed = bpy.data.images.load(tmp_png, check_existing=False)
        img_packed.name = name_tag
        img_packed.colorspace_settings.name = 'Non-Color'
        img_packed.pack()
    finally:
        if os.path.exists(tmp_png):
            os.remove(tmp_png)
    bpy.data.images.remove(img)

    # Nối normal map vào Principled BSDF.Normal
    for m, (mc, tex_node, uv_node, bsdf) in mat_map.items():
        tex_node.image = img_packed
        nrm_node = mc.node_tree.nodes.new('ShaderNodeNormalMap')
        nrm_node.space = 'TANGENT'
        nrm_node.uv_map = uv_name
        nrm_node.inputs['Strength'].default_value = 0.85
        mc.node_tree.links.new(tex_node.outputs['Color'], nrm_node.inputs['Color'])
        mc.node_tree.links.new(nrm_node.outputs['Normal'], bsdf.inputs['Normal'])

    hi_me = hi_obj.data
    bpy.data.objects.remove(hi_obj, do_unlink=True)
    if hi_me.users == 0:
        bpy.data.meshes.remove(hi_me)
    return tex_size


def export_glb(path):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    kw = dict(
        filepath=path,
        export_format='GLB',
        export_materials='EXPORT',
        export_image_format='AUTO',
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_keep_originals=False,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_animations=False,
        export_skins=False,
    )
    try:
        bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE', export_all_vertex_colors=True)
    except TypeError:
        bpy.ops.export_scene.gltf(**kw, export_colors=True)


def process_one(src, out1, out2, r1=PHI_R1, r2=PHI_R2, bake_normal=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)

    for o in list(bpy.context.scene.objects):
        if o.type in ('CAMERA', 'LIGHT'):
            bpy.data.objects.remove(o, do_unlink=True)

    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    ok, reason = is_static_model(meshes)
    if not ok:
        return {'src': src, 'skipped': reason}

    for o in meshes:
        if o.data.users > 1:
            o.data = o.data.copy()

    tris0 = count_tris(meshes)
    if tris0 < MIN_MODEL_TRIS:
        return {'src': src, 'tris0': tris0, 'skipped': 'too_small'}

    gpu_used = setup_gpu() if bake_normal and tris0 >= MIN_BAKE_TRIS else None
    backups = {o: o.data.copy() for o in meshes}
    orig_mats = {o: list(o.data.materials) for o in meshes}
    orig_xform = {o: o.matrix_world.copy() for o in meshes}
    stem = os.path.splitext(os.path.basename(src))[0]

    # --- LOD1 (~38.2%) ---
    decimate_scene(meshes, r1)
    tris1 = count_tris(meshes)
    has_uv = any(len(o.data.uv_layers) > 0 for o in meshes)
    has_col = any(len(o.data.color_attributes) > 0 for o in meshes)
    made1 = tris1 > 0 and tris1 <= tris0 * 0.85
    nrm1 = None
    if made1:
        if bake_normal and tris0 >= MIN_BAKE_TRIS:
            nrm1 = bake_normal_from_lod0(backups, orig_xform, meshes, tris0, f'{stem}_lod1_nrm')
        export_glb(out1)

    # Khôi phục LOD0 thuần để decimate & nướng LOD2 (~14.6%)
    for o, orig_me in backups.items():
        old = o.data
        o.data = orig_me.copy()
        o.data.materials.clear()
        for m in orig_mats[o]:
            o.data.materials.append(m)
        if old.users == 0:
            bpy.data.meshes.remove(old)

    decimate_scene(meshes, r2)
    tris2 = count_tris(meshes)
    made2 = tris2 > 0 and tris2 <= (tris1 if made1 else tris0) * 0.85
    nrm2 = None
    if made2:
        if bake_normal and tris0 >= MIN_BAKE_TRIS:
            nrm2 = bake_normal_from_lod0(backups, orig_xform, meshes, tris0, f'{stem}_lod2_nrm')
        export_glb(out2)

    for me in backups.values():
        if me.users == 0:
            bpy.data.meshes.remove(me)

    return {
        'src': src,
        'tris0': tris0,
        'tris1': tris1 if made1 else None,
        'tris2': tris2 if made2 else None,
        'pct1': round(100.0 * tris1 / tris0, 1) if made1 else None,
        'pct2': round(100.0 * tris2 / tris0, 1) if made2 else None,
        'uv': has_uv,
        'col': has_col,
        'nrm1': nrm1,
        'nrm2': nrm2,
        'gpu': gpu_used,
        'lod1': out1 if made1 else None,
        'lod2': out2 if made2 else None,
    }


def main():
    argv = sys.argv[sys.argv.index('--') + 1:]
    ap = argparse.ArgumentParser()
    ap.add_argument('pos', nargs='*')
    ap.add_argument('--batch', help='JSON danh sách job')
    ap.add_argument('--r1', type=float, default=PHI_R1)
    ap.add_argument('--r2', type=float, default=PHI_R2)
    ap.add_argument('--no-bake', action='store_true')
    args = ap.parse_args(argv)

    if args.batch:
        jobs = json.load(open(args.batch, encoding='utf-8'))
        for jb in jobs:
            try:
                res = process_one(jb['src'], jb['lod1'], jb['lod2'], jb.get('r1', args.r1), jb.get('r2', args.r2), not args.no_bake)
                res['rel'] = jb.get('rel')
            except Exception as exc:
                res = {'src': jb['src'], 'rel': jb.get('rel'), 'error': str(exc)}
            print('LOD_JSON ' + json.dumps(res, ensure_ascii=False), flush=True)
    else:
        src, out1, out2 = args.pos[0], args.pos[1], args.pos[2]
        r1 = float(args.pos[3]) if len(args.pos) > 3 else args.r1
        r2 = float(args.pos[4]) if len(args.pos) > 4 else args.r2
        res = process_one(src, out1, out2, r1, r2, not args.no_bake)
        print('LOD_JSON ' + json.dumps(res, ensure_ascii=False), flush=True)


if __name__ == '__main__':
    main()
