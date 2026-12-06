# blender -b --factory-startup --python tools/bake/bake_lm.py -- <vào.glb> <keys.json> <thư_mục_ra> <khu> [mẫu=4096] [cỡ=4096]
# NƯỚNG ẢNH ÁNH SÁNG (lightmap, đợt 2 — luật người dùng 07/12: chi tiết, chậm, 4096 px): Cycles trên MỘT card NVIDIA (BAKE_GPU, mặc định 1080).
# Nướng "độ thấy trời + ánh dội có màu" dưới bầu trời trắng đều, KHÔNG có mặt trời: game có ngày–đêm nên mặt trời vẫn vẽ thời gian thực,
# ảnh này chỉ NHÂN vào ánh trời (hemi) trong shader (baked.js) → đêm/ngày/mùa vẫn đúng, góc khuất tối mềm, tường đỏ hắt đỏ xuống nền.
#  · Màu bề mặt (albedo) lấy từ màu đỉnh COLOR_0 (export-zone.mjs giữ lại) → ánh dội đúng màu.
#  · UV riêng 'LM' cho mọi lưới bake__<i> trải chung MỘT tấm cỡ×cỡ (smart project + xếp đảo, chừa lề) → đúng thứ tự đỉnh glTF.
# Ra: <khu>-lm.webp (giá trị/LM_SCALE, sRGB) + <khu>.lm.bin (Uint16 u,v chuẩn hoá mỗi đỉnh) + <khu>.lm.json ({v, zone, size, samples, scale, meshes:{khoá:{hash,n,off}}}).
import bpy, sys, json, os, time, array
import numpy as np

a = sys.argv[sys.argv.index('--') + 1:]
src, keys_path, out_dir, zone = a[0], a[1], a[2], a[3]
samples = int(a[4]) if len(a) > 4 else 4096
size = int(a[5]) if len(a) > 5 else 4096
LM_SCALE = 1.25      # ảnh 8 bit chứa giá trị/1,25 (chỗ ánh dội mạnh có thể > 1)
MARGIN_PX = 16       # lề quanh mỗi đảo UV (chống rỉ màu khi mipmap)
t0 = time.time()

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
dev = None
pin = (os.environ.get('BAKE_GPU') or '1080').strip().lower()
for t in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = t; prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type == t]
        if gpus:
            for d in prefs.devices: d.use = d.type == t and pin in d.name.lower()   # MỘT card mỗi tiến trình (luật 06/12)
            if not any(d.use for d in prefs.devices): raise SystemExit('BAKE_GPU=%s không khớp card nào: %s' % (pin, [d.name for d in gpus]))
            dev = t + ':' + ','.join(d.name for d in prefs.devices if d.use); break
    except TypeError: pass
if not dev: raise SystemExit('KHÔNG THẤY CARD NVIDIA (OptiX/CUDA) — không nướng bằng CPU')
cy = sc.cycles
cy.device = 'GPU'; cy.samples = samples
cy.max_bounces = 8; cy.diffuse_bounces = 6; cy.glossy_bounces = 0; cy.transmission_bounces = 0; cy.transparent_max_bounces = 0
cy.caustics_reflective = False; cy.caustics_refractive = False
try: cy.use_auto_tile = True; cy.tile_size = 2048   # ô to → card bận hết công suất (1080 Ti 11 GB)
except AttributeError: pass

# trời trắng đều, cường độ 1: mặt hở hoàn toàn nhận ≈ 1,0
w = sc.world = bpy.data.worlds.new('trang'); w.use_nodes = True
bg = w.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.0

bpy.ops.import_scene.gltf(filepath=src)
keys = json.load(open(keys_path, encoding='utf-8'))['keys']
objs = {o.name: o for o in sc.objects if o.type == 'MESH'}
img = bpy.data.images.new('lm_' + zone, size, size, alpha=False, float_buffer=True)

def mat_for(with_image):
    m = bpy.data.materials.new('lm_img' if with_image else 'lm_occ'); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes.get('Principled BSDF')
    p.inputs['Roughness'].default_value = 1.0
    try: p.inputs['Specular IOR Level'].default_value = 0.0
    except KeyError: pass
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'Color'   # COLOR_0 → 'Color' khi nhập glTF
    nt.links.new(at.outputs['Color'], p.inputs['Base Color'])
    if with_image:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img
        uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'LM'; nt.links.new(uv.outputs['UV'], tx.inputs['Vector'])
        nt.nodes.active = tx   # ảnh đích của bake
    return m
M_IMG, M_OCC = mat_for(True), mat_for(False)

targets = []
for k in keys:
    o = objs.get('bake__%d' % k['i'])
    if not o: raise SystemExit('thiếu lưới bake__%d trong %s' % (k['i'], src))
    if len(o.data.vertices) != k['n']: raise SystemExit('bake__%d: %d đỉnh ≠ %d (Blender gộp đỉnh?)' % (k['i'], len(o.data.vertices), k['n']))
    targets.append((k, o))
tset = {o.name for _, o in targets}
for o in sc.objects:
    if o.type != 'MESH': continue
    me = o.data
    if 'Color' not in me.color_attributes:   # vật không có màu đỉnh → xám trung tính
        ca = me.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='CORNER')
        ca.data.foreach_set('color', [0.5, 0.5, 0.5, 1.0] * len(ca.data))
    me.materials.clear(); me.materials.append(M_IMG if o.name in tset else M_OCC)

# UV 'LM' chung một tấm. Lưới game KHÔNG index (mỗi tam giác 3 đỉnh riêng) → trải thẳng thì mỗi tam giác thành 1 đảo vụn.
# Cách làm: bản sao hàn đỉnh trùng (1 mm) → smart project + xếp đảo chung trên các bản sao → chép UV về bản gốc theo chỉ số góc (loop):
# hàn đỉnh không đổi thứ tự mặt/góc nên góc thứ i của bản sao = góc thứ i của bản gốc.
dups = []
for _, o in targets:
    d = o.copy(); d.data = o.data.copy(); d.name = o.name + '__uv'; sc.collection.objects.link(d)
    lm = d.data.uv_layers.get('LM') or d.data.uv_layers.new(name='LM'); d.data.uv_layers.active = lm
    dups.append(d)
bpy.ops.object.select_all(action='DESELECT')
for d in dups: d.select_set(True)
bpy.context.view_layer.objects.active = dups[0]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=0.001)
bpy.ops.uv.smart_project(angle_limit=1.15192, island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.select_all(action='SELECT')   # không chọn UV thì pack_islands bỏ qua → UV tràn ngoài [0,1]
bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, scale=True, shape_method='CONCAVE', margin_method='FRACTION', margin=MARGIN_PX / size)
bpy.ops.object.mode_set(mode='OBJECT')
for (k, o), d in zip(targets, dups):
    if len(d.data.loops) != len(o.data.loops): raise SystemExit('bake__%d: hàn đỉnh làm đổi số góc %d ≠ %d' % (k['i'], len(d.data.loops), len(o.data.loops)))
    uvs = [0.0] * (len(d.data.loops) * 2); d.data.uv_layers['LM'].data.foreach_get('uv', uvs)
    lm = o.data.uv_layers.get('LM') or o.data.uv_layers.new(name='LM'); lm.data.foreach_set('uv', uvs)
    bpy.data.objects.remove(d, do_unlink=True)
bpy.ops.object.select_all(action='DESELECT')
for _, o in targets: o.select_set(True)
bpy.context.view_layer.objects.active = targets[0][1]
for k, o in targets:
    xs = [0.0] * (len(o.data.loops) * 2); o.data.uv_layers['LM'].data.foreach_get('uv', xs)
    if xs and (min(xs) < -1e-4 or max(xs) > 1 + 1e-4): raise SystemExit('bake__%d: UV tràn ngoài [0,1] (%.3f..%.3f)' % (k['i'], min(xs), max(xs)))
t_uv = time.time() - t0

# nướng: DIFFUSE trực tiếp + gián tiếp, KHÔNG nhân màu → độ rọi (trời che khuất + ánh dội màu)
bk = sc.render.bake
bk.use_pass_direct = True; bk.use_pass_indirect = True; bk.use_pass_color = False
bk.margin = MARGIN_PX; bk.margin_type = 'EXTEND'; bk.target = 'IMAGE_TEXTURES'
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=MARGIN_PX, use_clear=True)
t_bake = time.time() - t0 - t_uv

# ảnh → 8 bit sRGB (giá trị/LM_SCALE) → webp
px = np.empty(size * size * 4, dtype=np.float32); img.pixels.foreach_get(px)
px = px.reshape(-1, 4)
rgb = np.clip(px[:, :3] / LM_SCALE, 0, 1)
srgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - 0.055)
out = bpy.data.images.new('lm_out', size, size, alpha=False, float_buffer=False)
out.colorspace_settings.name = 'Non-Color'   # đã tự đổi sang sRGB ở trên → ghi thẳng số
o4 = np.ones((size * size, 4), dtype=np.float32); o4[:, :3] = srgb
out.pixels.foreach_set(o4.ravel())
os.makedirs(out_dir, exist_ok=True)
sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.quality = 92; sc.render.image_settings.color_mode = 'RGB'
out.save_render(os.path.join(out_dir, zone + '-lm.webp'), scene=sc)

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
mean = float(px[:, :3].mean())
with open(os.path.join(out_dir, zone + '.lm.json'), 'w', encoding='utf-8') as f:
    json.dump({'v': 1, 'zone': zone, 'size': size, 'samples': samples, 'scale': LM_SCALE, 'device': dev, 'meshes': meshes}, f, ensure_ascii=False)
print('LM_JSON ' + json.dumps({'zone': zone, 'meshes': len(meshes), 'verts': len(buf) // 2, 'size': size, 'samples': samples, 'mean': round(mean, 3),
                               'device': dev, 'giay_uv': round(t_uv, 1), 'giay_nuong': round(t_bake, 1), 'giay': round(time.time() - t0, 1)}, ensure_ascii=False))
