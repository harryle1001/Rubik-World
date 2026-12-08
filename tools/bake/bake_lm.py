# blender -b --factory-startup --python tools/bake/bake_lm.py -- <vào.glb> <keys.json> <thư_mục_ra> <khu> [mẫu=1024] [cỡ=4096] [mode=both]
# NƯỚNG ẢNH ÁNH SÁNG 4096 PX (ngày + đêm, samples >= 1024 + khử nhiễu, AO + GI, nén KTX2/Basis):
# Dùng c3d.gpu() (OptiX -> CUDA, 1 card/job qua gpu-chay.mjs).
#  · Pass NGÀY: trời trắng đều (1,1,1) + bounce GI có màu từ albedo COLOR_0 → <khu>-lm.ktx2
#  · Pass ĐÊM:  trời trăng lam dịu + đèn đường + cửa sổ sáng + đèn trong nhà (emit__<i> + .lights.json) → <khu>-lm-night.ktx2
#  · Dùng chung 1 UV1 'LM' (<khu>.lm.bin + <khu>.lm.json) → 0 draw call thêm, 0 attribute thêm.
import bpy, sys, json, os, time, array, tempfile, subprocess, math
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

for _p in ('E:/CLAUDE CODE/concept3d', 'E:/CLAUDE CODE/concept3d-gop-0712'):
    if os.path.isdir(_p) and _p not in sys.path:
        sys.path.insert(0, _p)
import c3d

a = sys.argv[sys.argv.index('--') + 1:]
src, keys_path, out_dir, zone = a[0], a[1], a[2], a[3]
samples = max(1024, int(a[4])) if len(a) > 4 else 1024
size = int(a[5]) if len(a) > 5 else 4096
mode = a[6] if len(a) > 6 else 'both'
LM_SCALE = 1.25          # ảnh 8-bit chứa giá trị/1,25
LM_SCALE_NIGHT = 1.50    # đêm cho phép vùng đèn sáng rực hơn 1.0
MARGIN_PX = 16
TOKTX = os.environ.get('TOKTX') or 'E:/Apps/KTX-Software/bin/toktx.exe'
t0 = time.time()

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
if not os.environ.get('C3D_GPU') and os.environ.get('BAKE_GPU'):
    os.environ['C3D_GPU'] = os.environ['BAKE_GPU']
dev = c3d.gpu(sc, samples=samples)
cy = sc.cycles
cy.samples = samples
cy.use_adaptive_sampling = True
cy.adaptive_threshold = 0.012
cy.max_bounces = 6
cy.diffuse_bounces = 4
cy.glossy_bounces = 0
cy.transmission_bounces = 0
cy.transparent_max_bounces = 0
cy.caustics_reflective = False
cy.caustics_refractive = False
cy.use_denoising = True
try:
    cy.denoiser = 'OPTIX' if dev.startswith('OPTIX:') else 'OPENIMAGEDENOISE'
except Exception:
    pass
try:
    cy.use_auto_tile = True; cy.tile_size = 2048
except AttributeError:
    pass

w = sc.world = bpy.data.worlds.new('sky'); w.use_nodes = True
bg = w.node_tree.nodes.get('Background')
bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.0

bpy.ops.import_scene.gltf(filepath=src)
keys = json.load(open(keys_path, encoding='utf-8'))['keys']
lights_path = os.path.splitext(src)[0] + '.lights.json'
lights_data = json.load(open(lights_path, encoding='utf-8')).get('lights', []) if os.path.exists(lights_path) else []

objs = {o.name: o for o in sc.objects if o.type == 'MESH'}
img = bpy.data.images.new('lm_' + zone, size, size, alpha=False, float_buffer=True)

def mat_for(kind):
    m = bpy.data.materials.new('lm_' + kind); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes.get('Principled BSDF')
    p.inputs['Roughness'].default_value = 1.0
    try: p.inputs['Specular IOR Level'].default_value = 0.0
    except KeyError: pass
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'Color'
    nt.links.new(at.outputs['Color'], p.inputs['Base Color'])
    if kind == 'img':
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img
        uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'LM'; nt.links.new(uv.outputs['UV'], tx.inputs['Vector'])
        nt.nodes.active = tx
    elif kind == 'emit_night':
        # Phát sáng ấm cho đèn đường / cửa sổ trong pass đêm
        em = nt.nodes.new('ShaderNodeEmission')
        em.inputs['Color'].default_value = (1.0, 0.78, 0.44, 1.0)
        em.inputs['Strength'].default_value = 4.5
        out_n = nt.nodes.get('Material Output')
        nt.links.new(em.outputs['Emission'], out_n.inputs['Surface'])
    return m

M_IMG, M_OCC, M_EMIT_NIGHT = mat_for('img'), mat_for('occ'), mat_for('emit_night')

targets, emitters, all_meshes = [], [], []
for k in keys:
    o = objs.get('bake__%d' % k['i'])
    if not o: raise SystemExit('thiếu lưới bake__%d trong %s' % (k['i'], src))
    if len(o.data.vertices) != k['n']: raise SystemExit('bake__%d: %d đỉnh ≠ %d (Blender gộp đỉnh?)' % (k['i'], len(o.data.vertices), k['n']))
    targets.append((k, o))
tset = {o.name for _, o in targets}
for o in sc.objects:
    if o.type != 'MESH': continue
    all_meshes.append(o)
    me = o.data
    if 'Color' not in me.color_attributes:
        ca = me.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='CORNER')
        ca.data.foreach_set('color', [0.5, 0.5, 0.5, 1.0] * len(ca.data))
    if o.name.startswith('emit__'):
        emitters.append(o)
        o.visible_shadow = False
    me.materials.clear(); me.materials.append(M_IMG if o.name in tset else M_OCC)

# ---------- UV 'LM' chung một tấm ----------
dups = []
for _, o in targets:
    d = o.copy(); d.data = o.data.copy(); d.name = o.name + '__uv'; sc.collection.objects.link(d)
    lm = d.data.uv_layers.get('LM') or d.data.uv_layers.new(name='LM'); d.data.uv_layers.active = lm
    dups.append(d)
bpy.ops.object.select_all(action='DESELECT')
for d in dups: d.select_set(True)
bpy.context.view_layer.objects.active = dups[0]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=0.0002)
bpy.ops.uv.smart_project(angle_limit=1.15192, island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, scale=True, shape_method='CONCAVE', margin_method='FRACTION', margin=MARGIN_PX / size)
bpy.ops.object.mode_set(mode='OBJECT')

_all = []
for d in dups:
    _a = [0.0] * (len(d.data.loops) * 2); d.data.uv_layers['LM'].data.foreach_get('uv', _a); _all.append(_a)
_us = [x for a2 in _all for x in a2[0::2]]; _vs = [x for a2 in _all for x in a2[1::2]]
if _us and (min(_us) < 0 or max(_us) > 1 or min(_vs) < 0 or max(_vs) > 1):
    _m = MARGIN_PX / size; _u0, _v0 = min(_us), min(_vs); _sc = (1 - 2 * _m) / max(max(_us) - _u0, max(_vs) - _v0, 1e-9)
    print('UV_CO_DEU: %.3f..%.3f -> co x%.4f' % (min(min(_us), min(_vs)), max(max(_us), max(_vs)), _sc))
    for d, a2 in zip(dups, _all):
        a2[0::2] = [_m + (x - _u0) * _sc for x in a2[0::2]]; a2[1::2] = [_m + (x - _v0) * _sc for x in a2[1::2]]
        d.data.uv_layers['LM'].data.foreach_set('uv', a2)

for (k, o), d in zip(targets, dups):
    if len(d.data.loops) == len(o.data.loops):
        uvs = [0.0] * (len(d.data.loops) * 2); d.data.uv_layers['LM'].data.foreach_get('uv', uvs)
    else:
        d_me, o_me = d.data, o.data
        d_uv, d_verts, d_loops = d_me.uv_layers['LM'].data, d_me.vertices, d_me.loops
        kd_f, kd_v, d_fdata, v_uvs = KDTree(len(d_me.polygons)), KDTree(len(d_loops)), [], []
        for pi, p in enumerate(d_me.polygons):
            li0, tot = p.loop_start, p.loop_total
            pts = [d_verts[d_loops[li0 + j].vertex_index].co for j in range(tot)]
            luvs = [tuple(d_uv[li0 + j].uv) for j in range(tot)]
            kd_f.insert(sum(pts, Vector()) / tot, pi)
            d_fdata.append((pts, luvs, p.normal.copy()))
            for j in range(tot):
                kd_v.insert(pts[j], len(v_uvs)); v_uvs.append(luvs[j])
        kd_f.balance(); kd_v.balance()
        o_verts, o_loops = o_me.vertices, o_me.loops
        uvs = [0.0] * (len(o_loops) * 2)
        for p in o_me.polygons:
            li0, tot = p.loop_start, p.loop_total
            pts = [o_verts[o_loops[li0 + j].vertex_index].co for j in range(tot)]
            c, on, best = sum(pts, Vector()) / tot, p.normal, None
            for _, pi, dist in kd_f.find_n(c, 8):
                if dist > 0.01: break
                dpts, dluvs, dn = d_fdata[pi]
                if len(dpts) != tot: continue
                mx = max(min((pt - q).length for q in dpts) for pt in pts)
                if mx <= 0.0025:
                    score = (0 if on.dot(dn) >= 0 else 1, mx)
                    if best is None or score < best[0]: best = (score, dpts, dluvs)
            if best is not None:
                _, dpts, dluvs = best
                for j in range(tot):
                    u, v = dluvs[min(range(len(dpts)), key=lambda q: (pts[j] - dpts[q]).length)]
                    uvs[(li0 + j) * 2] = u; uvs[(li0 + j) * 2 + 1] = v
            else:
                _, vi_fb, _ = kd_v.find(c)
                u, v = v_uvs[vi_fb]
                for j in range(tot):
                    uvs[(li0 + j) * 2] = u; uvs[(li0 + j) * 2 + 1] = v
    lm = o.data.uv_layers.get('LM') or o.data.uv_layers.new(name='LM'); lm.data.foreach_set('uv', uvs)
    bpy.data.objects.remove(d, do_unlink=True)

for k, o in targets:
    xs = [0.0] * (len(o.data.loops) * 2); o.data.uv_layers['LM'].data.foreach_get('uv', xs)
    if xs and (min(xs) < -1e-4 or max(xs) > 1 + 1e-4): raise SystemExit('bake__%d: UV tràn ngoài [0,1] (%.3f..%.3f)' % (k['i'], min(xs), max(xs)))

# Gộp bản sao toàn bộ lưới đích thành 1 đối tượng duy nhất để Cycles chỉ dựng BVH & EXTEND lề 1 lần thay vì N lần
b_copies = []
for _, o in targets:
    c_obj = o.copy(); c_obj.data = o.data.copy(); c_obj.name = o.name + '__bake1'
    c_me = c_obj.data
    col_vals = None
    src_ca = c_me.color_attributes.get('Color')
    if src_ca:
        n_l = len(c_me.loops)
        col_vals = [0.5] * (n_l * 4)
        if src_ca.domain == 'CORNER':
            src_ca.data.foreach_get('color', col_vals)
        elif src_ca.domain == 'POINT':
            vcol = [0.5] * (len(c_me.vertices) * 4); src_ca.data.foreach_get('color', vcol)
            vi = [0] * n_l; c_me.loops.foreach_get('vertex_index', vi)
            for li, v in enumerate(vi): col_vals[li * 4:li * 4 + 4] = vcol[v * 4:v * 4 + 4]
    while len(c_me.color_attributes) > 0:
        c_me.color_attributes.remove(c_me.color_attributes[0])
    ca_new = c_me.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='CORNER')
    ca_new.data.foreach_set('color', col_vals if col_vals is not None else [0.5, 0.5, 0.5, 1.0] * len(c_me.loops))
    for uvl in list(c_me.uv_layers):
        if uvl.name != 'LM': c_me.uv_layers.remove(uvl)
    sc.collection.objects.link(c_obj)
    b_copies.append(c_obj)
    o.hide_render = True
bpy.ops.object.select_all(action='DESELECT')
for bc in b_copies: bc.select_set(True)
bpy.context.view_layer.objects.active = b_copies[0]
if len(b_copies) > 1:
    bpy.ops.object.join()
bake_combined = bpy.context.view_layer.objects.active
bake_combined.name = 'bake_combined'
bake_combined.data.materials.clear(); bake_combined.data.materials.append(M_IMG)
all_meshes.append(bake_combined)
t_uv = time.time() - t0
denoiser_name = getattr(cy, 'denoiser', 'OIDN') + '+CompositorOIDN'
print(f'STAGE_UV zone={zone} meshes={len(targets)} emitters={len(emitters)} lights={len(lights_data)} samples={samples} size={size} denoiser={denoiser_name} dev={dev} t={t_uv:.1f}s', flush=True)

# ---------- Chuẩn bị Compositor Denoise dùng lại cho cả 2 pass ----------
cam_d = bpy.data.cameras.new('den_cam'); cam_o = bpy.data.objects.new('den_cam', cam_d)
sc.collection.objects.link(cam_o); sc.camera = cam_o
sc.render.resolution_x = size; sc.render.resolution_y = size; sc.render.resolution_percentage = 100
sc.render.use_compositing = True
ng = bpy.data.node_groups.new('lm_denoise', 'CompositorNodeTree'); sc.compositing_node_group = ng
n_in = ng.nodes.new('CompositorNodeImage'); n_in.image = img
n_den = ng.nodes.new('CompositorNodeDenoise')
n_out = ng.nodes.new('NodeGroupOutput'); ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
ng.links.new(n_in.outputs['Image'], n_den.inputs['Image']); ng.links.new(n_den.outputs['Image'], n_out.inputs['Image'])

os.makedirs(out_dir, exist_ok=True)

def denoise_and_export(suffix, scale_val):
    for o in all_meshes: o.hide_render = True
    tmp_exr = os.path.join(tempfile.gettempdir(), f'lm_den_{zone}_{suffix}_{os.getpid()}.exr')
    tmp_png = os.path.join(tempfile.gettempdir(), f'lm_png_{zone}_{suffix}_{os.getpid()}.png')
    try:
        sc.render.filepath = tmp_exr
        sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.image_settings.exr_codec = 'NONE'
        sc.render.engine = 'BLENDER_WORKBENCH'
        print(f'STAGE_DENOISE_START {suffix}', flush=True)
        bpy.ops.render.render(write_still=True)
        print(f'STAGE_DENOISE_RENDERED {suffix}', flush=True)
        d_img = bpy.data.images.load(tmp_exr)
        px = np.empty(size * size * 4, dtype=np.float32); d_img.pixels.foreach_get(px)
        bpy.data.images.remove(d_img)
    finally:
        if os.path.exists(tmp_exr): os.remove(tmp_exr)
        for o in all_meshes:
            o.hide_render = (o in [t for _, t in targets])
        sc.render.engine = 'CYCLES'

    px = px.reshape(-1, 4)
    rgb = np.clip(px[:, :3] / scale_val, 0, 1)
    srgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - 0.055)
    out_im = bpy.data.images.new('lm_out_' + suffix, size, size, alpha=False, float_buffer=False)
    out_im.colorspace_settings.name = 'Non-Color'
    # Lật Y vì KTX2/CompressedTexture không dùng tex.flipY (row 0 = v=0)
    o4 = np.ones((size, size, 4), dtype=np.float32)
    o4[:, :, :3] = srgb.reshape(size, size, 3)[::-1]
    out_im.pixels.foreach_set(o4.ravel())

    # Nén KTX2/Basis UASTC+Zstd từ PNG không mất dữ liệu (giữ mipmap, giảm 4x VRAM)
    ktx_path = os.path.join(out_dir, f'{zone}{suffix}.ktx2')
    try:
        out_im.filepath_raw = tmp_png
        out_im.file_format = 'PNG'
        out_im.save()
        print(f'STAGE_TOKTX_START {suffix}', flush=True)
        if os.path.exists(TOKTX):
            subprocess.run([TOKTX, '--t2', '--encode', 'uastc', '--uastc_quality', '1', '--uastc_rdo_l', '2.5', '--zcmp', '12', '--genmipmap', '--assign_oetf', 'srgb', '--threads', '8', ktx_path, tmp_png], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
            if size >= 2048 and size % 1024 == 0:
                f_blk = size // 1024
                m1024 = o4.reshape(1024, f_blk, 1024, f_blk, 4).mean(axis=(1, 3))
                im1024 = bpy.data.images.new('lm_1024_' + suffix, 1024, 1024, alpha=False, float_buffer=False)
                im1024.colorspace_settings.name = 'Non-Color'
                im1024.pixels.foreach_set(m1024.ravel())
                tmp_png_1024 = os.path.join(tempfile.gettempdir(), f'lm_png1024_{zone}_{suffix}_{os.getpid()}.png')
                ktx_1024_path = os.path.join(out_dir, f'{zone}{suffix}-1024.ktx2')
                try:
                    im1024.filepath_raw = tmp_png_1024
                    im1024.file_format = 'PNG'
                    im1024.save()
                    subprocess.run([TOKTX, '--t2', '--encode', 'uastc', '--uastc_quality', '1', '--uastc_rdo_l', '2.5', '--zcmp', '12', '--genmipmap', '--assign_oetf', 'srgb', '--threads', '8', ktx_1024_path, tmp_png_1024], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
                finally:
                    if os.path.exists(tmp_png_1024): os.remove(tmp_png_1024)
                    bpy.data.images.remove(im1024)
        else:
            raise RuntimeError('Thiếu toktx.exe: ' + TOKTX)
        print(f'STAGE_DONE {suffix} kb={os.path.getsize(ktx_path)/1024:.1f}', flush=True)
    finally:
        if os.path.exists(tmp_png): os.remove(tmp_png)
        bpy.data.images.remove(out_im)
    return float(px[:, :3].mean()), os.path.getsize(ktx_path)

def run_bake():
    tb = time.time()
    print('STAGE_BAKE_START', flush=True)
    bpy.ops.object.select_all(action='DESELECT')
    bake_combined.select_set(True)
    bpy.context.view_layer.objects.active = bake_combined
    bk = sc.render.bake
    bk.use_pass_direct = True; bk.use_pass_indirect = True; bk.use_pass_color = False
    bk.margin = MARGIN_PX; bk.margin_type = 'EXTEND'; bk.target = 'IMAGE_TEXTURES'
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=MARGIN_PX, use_clear=True)
    print(f'STAGE_BAKE_DONE t={time.time()-tb:.1f}s', flush=True)

day_mean, day_bytes = 0.0, 0
night_mean, night_bytes = 0.0, 0
t_day, t_night = 0.0, 0.0

if mode in ('both', 'day'):
    t1 = time.time()
    bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.0
    for o in emitters:
        o.data.materials.clear(); o.data.materials.append(M_OCC)
    run_bake()
    day_mean, day_bytes = denoise_and_export('-lm', LM_SCALE)
    t_day = time.time() - t1

if mode in ('both', 'night'):
    t2 = time.time()
    # Trời đêm ánh trăng xanh dịu để vùng ngoài trời vẫn rõ nét, không bị tối đen
    bg.inputs[0].default_value = (0.22, 0.30, 0.56, 1.0); bg.inputs[1].default_value = 0.45
    for o in emitters:
        o.data.materials.clear(); o.data.materials.append(M_EMIT_NIGHT)
    night_lights = []
    for idx, L in enumerate(lights_data):
        ld = bpy.data.lights.new(f'nl_{idx}', type='POINT')
        ld.color = tuple(L.get('color', [1.0, 0.78, 0.45]))
        ld.energy = float(L.get('energy', 180))
        ld.shadow_soft_size = float(L.get('radius', 0.45))
        lo = bpy.data.objects.new(f'nl_{idx}', ld)
        # Blender Z-up ← glTF Y-up đã được import_scene.gltf xoay +90° quanh X (x, -z, y)
        lo.location = (float(L['x']), -float(L['z']), float(L['y']))
        sc.collection.objects.link(lo)
        night_lights.append(lo)
    run_bake()
    night_mean, night_bytes = denoise_and_export('-lm-night', LM_SCALE_NIGHT)
    for lo in night_lights:
        bpy.data.objects.remove(lo, do_unlink=True)
    t_night = time.time() - t2

# UV mỗi đỉnh (Uint16) theo đúng thứ tự đỉnh glTF
buf = array.array('H'); meshes = {}
for k, o in targets:
    me = o.data; n = len(me.vertices)
    vi = [0] * len(me.loops); me.loops.foreach_get('vertex_index', vi)
    uvs = [0.0] * (len(me.loops) * 2); me.uv_layers['LM'].data.foreach_get('uv', uvs)
    uv = [0] * (n * 2)
    for li, v in enumerate(vi):
        uv[v * 2] = max(0, min(65535, round(uvs[li * 2] * 65535))); uv[v * 2 + 1] = max(0, min(65535, round(uvs[li * 2 + 1] * 65535)))
    meshes[k['key']] = {'hash': k['hash'], 'n': n, 'off': len(buf) // 2}
    buf.extend(uv)
with open(os.path.join(out_dir, zone + '.lm.bin'), 'wb') as f: buf.tofile(f)

lm_meta_path = os.path.join(out_dir, zone + '.lm.json')
old_lm = json.load(open(lm_meta_path, encoding='utf-8')) if os.path.exists(lm_meta_path) else {}
lm_meta = {
    'v': 2, 'zone': zone, 'size': size, 'samples': samples,
    'scale': LM_SCALE, 'scaleNight': LM_SCALE_NIGHT,
    'fmt': 'ktx2', 'night': True if (mode in ('both', 'night') or old_lm.get('night')) else False,
    'denoiser': denoiser_name, 'device': dev, 'meshes': meshes,
}
with open(lm_meta_path, 'w', encoding='utf-8') as f:
    json.dump(lm_meta, f, ensure_ascii=False)

ao_meta_path = os.path.join(out_dir, zone + '.json')
try:
    ao_meta = json.load(open(ao_meta_path, encoding='utf-8')) if os.path.exists(ao_meta_path) else {'v': 1, 'zone': zone, 'meshes': {}}
    ao_meta['lm'] = True
    ao_meta['lmNight'] = lm_meta['night']
    ao_meta['lmFmt'] = 'ktx2'
    with open(ao_meta_path, 'w', encoding='utf-8') as f: json.dump(ao_meta, f, ensure_ascii=False)
except Exception:
    pass

print('LM_JSON ' + json.dumps({
    'zone': zone, 'meshes': len(meshes), 'verts': len(buf) // 2, 'size': size, 'samples': samples,
    'mean': round(day_mean, 3), 'night_mean': round(night_mean, 3),
    'kb_day': round(day_bytes / 1024, 1), 'kb_night': round(night_bytes / 1024, 1),
    'lights': len(lights_data), 'denoiser': denoiser_name, 'device': dev,
    'giay_uv': round(t_uv, 1), 'giay_ngay': round(t_day, 1), 'giay_dem': round(t_night, 1), 'giay': round(time.time() - t0, 1)
}, ensure_ascii=False))
