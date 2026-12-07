# blender -b --factory-startup --python tools/bake/model_ao.py -- <in.glb> <out.glb> [--samples=512] [--ao-k=0.618] [--max-tri-inc=0.30] [--no-subdiv]
# blender -b --factory-startup --python tools/bake/model_ao.py -- --batch <jobs.json> [--samples=512] [--ao-k=0.618] [--max-tri-inc=0.30]
#
# Nuong Ambient Occlusion (Cycles GPU) vao mau dinh (COLOR_0) cho mo hinh .glb:
# - Tam tia AO = duong cheo hop bao / phi^3 (~0.236 * diag).
# - Nhan he so AO f = 1 - k * (1 - ao) (mac dinh k = 1/phi = 0.618) vao mau dinh san co (hoac 1.0), giu nguyen vat lieu/texture/xuong/clip.
# - Mo hinh tinh co mat lon (canh > 0.75 * ao_dist, dien tich > (0.45 * ao_dist)^2) duoc chia nho co kiem soat, tam giac tang <= 30 %.
import bpy
import bmesh
import sys
import os
import json
import math
import time
import struct
from mathutils import Vector

PHI = (1.0 + math.sqrt(5.0)) / 2.0
PHI3 = PHI ** 3
DEFAULT_K = 1.0 / PHI  # 0.6180339887...


def read_glb_meta(path):
    """Doc nhanh header JSON cua file .glb de biet co xuong/animation/webp/mesh."""
    with open(path, 'rb') as f:
        hdr = f.read(12)
        if len(hdr) < 12 or hdr[:4] != b'glTF':
            return {'rigged': False, 'webp': False, 'meshes': 1}
        while True:
            ch = f.read(8)
            if len(ch) < 8:
                break
            clen, ctype = struct.unpack('<II', ch)
            if ctype == 0x4E4F534A:
                g = json.loads(f.read(clen).decode('utf-8'))
                exts = set(g.get('extensionsUsed') or [])
                rigged = bool(g.get('skins') or g.get('animations'))
                return {
                    'rigged': rigged,
                    'webp': 'EXT_texture_webp' in exts,
                    'meshes': len(g.get('meshes') or []),
                }
            f.seek(clen, 1)
    return {'rigged': False, 'webp': False, 'meshes': 1}


def setup_cycles_gpu(samples):
    """Cau hinh Cycles chay tren GPU NVIDIA (OptiX/CUDA), khong bao gio dung CPU."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    pin_env = os.environ.get('BAKE_GPU')
    pin = (pin_env or '1080').strip().lower()
    dev = None
    for t in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = t
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == t]
            if not gpus:
                continue
            for d in prefs.devices:
                d.use = (d.type == t) and (not pin or pin in d.name.lower())
            if not any(d.use for d in prefs.devices) and not pin_env:
                # Neu khong ghim BAKE_GPU ma khong co 1080, chon GPU NVIDIA dau tien
                for d in prefs.devices:
                    d.use = (d.type == t)
            if any(d.use for d in prefs.devices):
                dev = t + ':' + ','.join(d.name for d in prefs.devices if d.use)
                break
        except TypeError:
            pass
    if not dev:
        raise SystemExit('KHONG THAY CARD NVIDIA (OptiX/CUDA) — khong nuong bang CPU')
    sc.cycles.device = 'GPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = False
    try:
        sc.cycles.use_auto_tile = True
        sc.cycles.tile_size = 512
    except AttributeError:
        pass
    return dev


def clear_scene():
    """Xoa sach object va data block cu giua cac model trong che do batch."""
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for coll in (
        bpy.data.meshes, bpy.data.materials, bpy.data.images,
        bpy.data.textures, bpy.data.actions, bpy.data.armatures,
        bpy.data.cameras, bpy.data.lights, bpy.data.worlds, bpy.data.node_groups
    ):
        for item in list(coll):
            if item.users == 0:
                coll.remove(item)


def world_bbox_diag(meshes):
    """Tinh duong cheo hop bao the gioi qua tat ca luoi."""
    bmin = Vector((1e18, 1e18, 1e18))
    bmax = Vector((-1e18, -1e18, -1e18))
    any_v = False
    for o in meshes:
        M = o.matrix_world
        for v in o.data.vertices:
            w = M @ v.co
            any_v = True
            for k in range(3):
                if w[k] < bmin[k]:
                    bmin[k] = w[k]
                if w[k] > bmax[k]:
                    bmax[k] = w[k]
    if not any_v:
        return 1.0
    return max((bmax - bmin).length, 1e-4)


def tri_count(meshes):
    return sum(sum(max(0, len(p.vertices) - 2) for p in o.data.polygons) for o in meshes)


def tri_world_area(face, M):
    vs = [M @ v.co for v in face.verts]
    if len(vs) < 3:
        return 0.0
    area = 0.0
    v0 = vs[0]
    for i in range(1, len(vs) - 1):
        area += 0.5 * (vs[i] - v0).cross(vs[i + 1] - v0).length
    return area


def subdivide_large_faces(meshes, ao_dist, max_tri_inc, max_tris_cap=0):
    """Chia nho co kiem soat chi o cac mat lon (canh dai), dam bao tam giac tang <= max_tri_inc."""
    t0 = tri_count(meshes)
    if t0 <= 0 or max_tri_inc <= 0:
        return t0, t0
    t_max = int(math.floor(t0 * (1.0 + max_tri_inc)))
    if max_tris_cap > 0:
        t_max = min(t_max, max_tris_cap)
    budget = t_max - t0
    if budget <= 0:
        return t0, t0

    len_min = ao_dist * 0.75
    area_min = (ao_dist * 0.45) ** 2
    added_total = 0

    for _round in range(3):
        rem = budget - added_total
        if rem <= 0:
            break
        # Thu thap canh dai tren mat lon qua tat ca luoi
        bms = []
        cands = []
        for mi, o in enumerate(meshes):
            bm = bmesh.new()
            bm.from_mesh(o.data)
            bmesh.ops.triangulate(bm, faces=bm.faces[:])
            bm.edges.ensure_lookup_table()
            bm.faces.ensure_lookup_table()
            M = o.matrix_world
            M3 = M.to_3x3()
            f_areas = [tri_world_area(f, M) for f in bm.faces]
            for ei, e in enumerate(bm.edges):
                elen = (M3 @ (e.verts[1].co - e.verts[0].co)).length
                if elen <= len_min:
                    continue
                max_a = max((f_areas[f.index] for f in e.link_faces), default=0.0)
                if max_a <= area_min:
                    continue
                est = max(1, len(e.link_faces))
                if est <= rem:
                    cands.append((elen, max_a, mi, ei, est))
            bms.append((o, bm))

        if not cands:
            for _, bm in bms:
                bm.free()
            break

        cands.sort(key=lambda x: (x[0], x[1]), reverse=True)
        chosen_by_mesh = {}
        est_sum = 0
        for elen, max_a, mi, ei, est in cands:
            if est_sum + est > rem:
                continue
            chosen_by_mesh.setdefault(mi, []).append(ei)
            est_sum += est

        if not chosen_by_mesh:
            for _, bm in bms:
                bm.free()
            break

        round_added = 0
        for mi, eis in chosen_by_mesh.items():
            o, bm = bms[mi]
            before_m = len(bm.faces)
            edges = [bm.edges[ei] for ei in eis]
            bmesh.ops.subdivide_edges(
                bm, edges=edges, cuts=1,
                use_grid_fill=True, quad_corner_type='STRAIGHT_CUT',
                smooth=0.0
            )
            non_tris = [f for f in bm.faces if len(f.verts) > 3]
            if non_tris:
                bmesh.ops.triangulate(bm, faces=non_tris)
            bm.to_mesh(o.data)
            o.data.update()
            round_added += len(bm.faces) - before_m

        for _, bm in bms:
            bm.free()

        added_total += round_added
        if round_added == 0:
            break

    return t0, tri_count(meshes)


def mat_has_alpha(m):
    """Kiem tra vat lieu co cat alpha/trong suot de giu khi nuong AO."""
    if not m:
        return False
    if getattr(m, 'blend_method', 'OPAQUE') in ('CLIP', 'HASHED', 'BLEND'):
        return True
    if m.use_nodes and m.node_tree:
        bsdf = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if bsdf:
            a = bsdf.inputs.get('Alpha')
            if a and (a.is_linked or a.default_value < 0.99):
                return True
    return False


def bake_one(src, out_glb=None, ao_json=None, samples=512, ao_k=DEFAULT_K, max_tri_inc=0.30, allow_subdiv=True, max_tris_cap=0):
    t_start = time.time()
    meta = read_glb_meta(src)
    if meta['meshes'] == 0:
        return {'src': src, 'skipped': 'no_meshes'}

    clear_scene()
    is_rigged = meta['rigged']
    # Mo hinh tinh se chia nho + xuat GLB: merge_vertices=True giup chia canh lien mach qua UV seam.
    # Mo hinh co xuong hoac xuat ao_json: merge_vertices=False giu nguyen chi so dinh goc.
    use_merge = (not is_rigged) and (ao_json is None) and allow_subdiv
    bpy.ops.import_scene.gltf(filepath=src, merge_vertices=use_merge, disable_bone_shape=True)

    sc = bpy.context.scene
    for o in list(sc.objects):
        if o.type in ('CAMERA', 'LIGHT'):
            bpy.data.objects.remove(o, do_unlink=True)

    meshes = [o for o in sc.objects if o.type == 'MESH' and len(o.data.polygons) > 0 and len(o.data.vertices) > 0]
    if not meshes:
        return {'src': src, 'skipped': 'no_valid_meshes'}

    if any(o.type == 'ARMATURE' for o in sc.objects) or len(bpy.data.actions) > 0:
        is_rigged = True

    # Dat lai tat ca armature ve tu the nghi (REST) truoc khi do kich thuoc va nuong AO
    # (tranh Blender tu ap clip dau tien nhu Death/Attack lam meo bong AO)
    if is_rigged:
        for o in sc.objects:
            if o.type == 'ARMATURE':
                if o.animation_data:
                    o.animation_data.action = None
                o.data.pose_position = 'REST'
                for pb in o.pose.bones:
                    pb.location = (0.0, 0.0, 0.0)
                    pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
                    pb.rotation_euler = (0.0, 0.0, 0.0)
                    pb.scale = (1.0, 1.0, 1.0)

    # Tach mesh dung chung giua nhieu node (vd 4 banh xe, kiem hero) de moi node nuong AO khong ghi de nhau
    orig_mesh_names = {}
    for o in meshes:
        orig_mesh_names[o.name] = o.data.name
        if o.data.users > 1:
            o.data = o.data.copy()

    bpy.context.view_layer.update()
    diag = world_bbox_diag(meshes)
    ao_dist = max(diag / PHI3, 1e-4)

    if not sc.world:
        sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = ao_dist

    t_before = tri_count(meshes)
    t_after = t_before
    if not is_rigged and allow_subdiv:
        t_before, t_after = subdivide_large_faces(meshes, ao_dist, max_tri_inc, max_tris_cap)

    # Gan vat lieu duc tam thoi de Cycles AO nuong chuan xac, giu nguyen vat lieu co alpha
    bake_mat = bpy.data.materials.new('__ao_bake_mat')
    saved_mats = {}
    ao_attrs = {}
    for o in meshes:
        o.hide_render = False
        o.hide_viewport = False
        me = o.data
        orig_slots = [s.material for s in o.material_slots]
        orig_poly_idx = [p.material_index for p in me.polygons]
        saved_mats[o.name] = (orig_slots, orig_poly_idx)

        if not orig_slots:
            me.materials.append(bake_mat)
        else:
            for idx, m in enumerate(orig_slots):
                if not mat_has_alpha(m):
                    o.material_slots[idx].material = bake_mat

        ao_ca = me.color_attributes.new(name='__AO_TMP', type='FLOAT_COLOR', domain='CORNER')
        me.color_attributes.active_color = ao_ca
        me.color_attributes.render_color_index = list(me.color_attributes).index(ao_ca)
        ao_attrs[o.name] = ao_ca.name

    if bpy.context.active_object and bpy.context.active_object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')

    ao_sum = 0.0
    ao_cnt = 0
    export_ao_verts = []

    for o in meshes:
        me = o.data
        # Khoi phuc vat lieu goc
        orig_slots, orig_poly_idx = saved_mats[o.name]
        if not orig_slots:
            me.materials.clear()
        else:
            for idx, m in enumerate(orig_slots):
                o.material_slots[idx].material = m
            for p, mi in zip(me.polygons, orig_poly_idx):
                p.material_index = mi

        ao_ca = me.color_attributes['__AO_TMP']
        n_loops = len(me.loops)
        col_buf = [0.0] * (n_loops * 4)
        ao_ca.data.foreach_get('color', col_buf)
        raw_ao = [max(0.0, min(1.0, col_buf[i * 4])) for i in range(n_loops)]
        avg_ao = sum(raw_ao) / max(1, n_loops)

        # Lam min nhieu Monte-Carlo tren cung dinh va cung huong phap tuyen (giu canh sac net)
        if avg_ao < 0.12:
            f_loops = [1.0] * n_loops
        else:
            acc = {}
            loop_keys = [None] * n_loops
            for li, lp in enumerate(me.loops):
                n = lp.normal
                key = (lp.vertex_index, round(n.x, 2), round(n.y, 2), round(n.z, 2))
                loop_keys[li] = key
                prev = acc.get(key)
                if prev is None:
                    acc[key] = [raw_ao[li], 1]
                else:
                    prev[0] += raw_ao[li]
                    prev[1] += 1
            f_loops = [
                1.0 - ao_k * (1.0 - (acc[k][0] / acc[k][1]))
                for k in loop_keys
            ]
            ao_sum += avg_ao * n_loops
            ao_cnt += n_loops

        # Tim mau dinh san co (neu co) de nhan f vao
        orig_ca = next((c for c in me.color_attributes if c.name != '__AO_TMP'), None)
        base_cols = None
        if orig_ca is not None:
            if orig_ca.domain == 'CORNER':
                base_cols = [1.0] * (n_loops * 4)
                orig_ca.data.foreach_get('color', base_cols)
            elif orig_ca.domain == 'POINT':
                pt_cols = [1.0] * (len(me.vertices) * 4)
                orig_ca.data.foreach_get('color', pt_cols)
                base_cols = [1.0] * (n_loops * 4)
                for li, lp in enumerate(me.loops):
                    vi4 = lp.vertex_index * 4
                    li4 = li * 4
                    base_cols[li4:li4 + 4] = pt_cols[vi4:vi4 + 4]

        out_buf = [0.0] * (n_loops * 4)
        for li in range(n_loops):
            f = f_loops[li]
            i4 = li * 4
            if base_cols is not None:
                out_buf[i4] = max(0.0, min(1.0, base_cols[i4] * f))
                out_buf[i4 + 1] = max(0.0, min(1.0, base_cols[i4 + 1] * f))
                out_buf[i4 + 2] = max(0.0, min(1.0, base_cols[i4 + 2] * f))
                out_buf[i4 + 3] = max(0.0, min(1.0, base_cols[i4 + 3]))
            else:
                out_buf[i4] = f
                out_buf[i4 + 1] = f
                out_buf[i4 + 2] = f
                out_buf[i4 + 3] = 1.0

        # Ghi thuoc tinh mau dinh cuoi cung ten 'Col'
        for name in [c.name for c in me.color_attributes]:
            me.color_attributes.remove(me.color_attributes[name])
        col_ca = me.color_attributes.new(name='Col', type='BYTE_COLOR', domain='CORNER')
        col_ca.data.foreach_set('color', out_buf)
        me.color_attributes.active_color = col_ca
        me.color_attributes.render_color_index = 0

        if ao_json:
            # Khi merge_vertices=False, moi dinh Blender ung 1-1 voi dinh glTF theo thu tu [prim0..., prim1...]
            n_verts = len(me.vertices)
            v_sum = [0.0] * n_verts
            v_cnt = [0] * n_verts
            for li, lp in enumerate(me.loops):
                vi = lp.vertex_index
                v_sum[vi] += f_loops[li]
                v_cnt[vi] += 1
            f_verts = [round(v_sum[vi] / v_cnt[vi], 4) if v_cnt[vi] else 1.0 for vi in range(n_verts)]
            export_ao_verts.append({
                'node': o.name,
                'mesh': orig_mesh_names.get(o.name, o.data.name),
                'n_verts': n_verts,
                'f': f_verts,
            })

    if ao_json:
        os.makedirs(os.path.dirname(os.path.abspath(ao_json)), exist_ok=True)
        with open(ao_json, 'w', encoding='utf-8') as f:
            json.dump({'ao_dist': ao_dist, 'meshes': export_ao_verts}, f)

    if out_glb:
        os.makedirs(os.path.dirname(os.path.abspath(out_glb)), exist_ok=True)
        img_fmt = 'WEBP' if meta['webp'] else 'AUTO'
        kw = dict(
            filepath=out_glb,
            export_format='GLB',
            export_yup=True,
            export_materials='EXPORT',
            export_texcoords=True,
            export_normals=True,
            export_image_format=img_fmt,
            export_animations=is_rigged,
            export_skins=is_rigged,
            export_bake_animation=False,
            export_optimize_animation_size=True,
        )
        try:
            bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE')
        except TypeError:
            bpy.ops.export_scene.gltf(**kw, export_colors=True)

    return {
        'src': src,
        'out': out_glb,
        'ao_json': ao_json,
        'rigged': is_rigged,
        'diag': round(diag, 3),
        'ao_dist': round(ao_dist, 4),
        'tris_before': t_before,
        'tris_after': t_after,
        'ao_mean': round(ao_sum / max(1, ao_cnt), 3),
        'secs': round(time.time() - t_start, 2),
    }


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opt = lambda k, d=None: next((a.split('=', 1)[1] for a in args if a.startswith(f'--{k}=')), d)
    pos = [a for a in args if not a.startswith('--')]

    samples = int(opt('samples', '512'))
    ao_k = float(opt('ao-k', str(DEFAULT_K)))
    max_tri_inc = float(opt('max-tri-inc', '0.30'))
    allow_subdiv = '--no-subdiv' not in args
    batch_path = opt('batch')
    if not batch_path and '--batch' in args:
        bi = args.index('--batch')
        if bi + 1 < len(args):
            batch_path = args[bi + 1]
            if args[bi + 1] in pos:
                pos.remove(args[bi + 1])

    dev = setup_cycles_gpu(samples)

    if batch_path:
        jobs = json.load(open(batch_path, encoding='utf-8'))
        results = []
        for idx, job in enumerate(jobs):
            try:
                res = bake_one(
                    job['in'],
                    out_glb=job.get('out'),
                    ao_json=job.get('ao_out'),
                    samples=int(job.get('samples', samples)),
                    ao_k=float(job.get('ao_k', ao_k)),
                    max_tri_inc=float(job.get('max_tri_inc', max_tri_inc)),
                    allow_subdiv=bool(job.get('subdiv', allow_subdiv)),
                    max_tris_cap=int(job.get('max_tris', 0)),
                )
            except Exception as exc:
                res = {'src': job['in'], 'error': str(exc)}
            results.append(res)
            if (idx + 1) % 20 == 0 or idx + 1 == len(jobs) or 'error' in res:
                print(f'MODEL_AO_PROGRESS {idx + 1}/{len(jobs)} ' + json.dumps(res, ensure_ascii=False), flush=True)
        out_summary = opt('summary')
        if out_summary:
            with open(out_summary, 'w', encoding='utf-8') as f:
                json.dump({'device': dev, 'samples': samples, 'results': results}, f, ensure_ascii=False)
        print('MODEL_AO_BATCH_DONE ' + json.dumps({'device': dev, 'count': len(results), 'errors': sum(1 for r in results if 'error' in r)}, ensure_ascii=False))
    else:
        if len(pos) < 2:
            raise SystemExit('Dung: blender -b --factory-startup --python tools/bake/model_ao.py -- <in.glb> <out.glb> [--samples=512]')
        res = bake_one(
            pos[0],
            out_glb=pos[1],
            ao_json=opt('ao-json'),
            samples=samples,
            ao_k=ao_k,
            max_tri_inc=max_tri_inc,
            allow_subdiv=allow_subdiv,
        )
        res['device'] = dev
        print('MODEL_AO_JSON ' + json.dumps(res, ensure_ascii=False))


if __name__ == '__main__':
    main()
