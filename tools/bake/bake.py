# blender -b --factory-startup --python tools/bake/bake.py -- <vào.glb> <keys.json> <thư_mục_ra> <khu> [mẫu=64] [tầm_AO_m=1.618]
# BƯỚC 2 NƯỚNG SÁNG (GĐ 1b): Cycles trên 1 card NVIDIA qua c3d.gpu() (OptiX, lùi CUDA) nướng bóng góc khuất (AO) vào màu đỉnh của các lưới bake__<i>;
# vật che occ__<i> chỉ góp bóng. Lưới không index → mỗi đỉnh đúng 1 góc → AO theo đúng thứ tự đỉnh glTF.
import bpy, sys, json, os, array

for _p in ('E:/CLAUDE CODE/concept3d', 'E:/CLAUDE CODE/concept3d-gop-0712'):
    if os.path.isdir(_p) and _p not in sys.path:
        sys.path.insert(0, _p)
import c3d

a = sys.argv[sys.argv.index('--') + 1:]
src, keys_path, out_dir, zone = a[0], a[1], a[2], a[3]
samples = int(a[4]) if len(a) > 4 else 64
ao_m = float(a[5]) if len(a) > 5 else 1.618   # φ m: tầm tia AO — chỉ bóng tiếp xúc
MIN_TB = 0.28   # ngưỡng bỏ lưới kín/lộn mặt

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
if not os.environ.get('C3D_GPU') and os.environ.get('BAKE_GPU'):
    os.environ['C3D_GPU'] = os.environ['BAKE_GPU']
dev = c3d.gpu(sc, samples=samples)
sc.cycles.use_denoising = True
try:
    sc.cycles.denoiser = 'OPTIX' if dev.startswith('OPTIX:') else 'OPENIMAGEDENOISE'
except Exception:
    pass
try:
    sc.cycles.use_auto_tile = True; sc.cycles.tile_size = 512
except AttributeError:
    pass
sc.world = sc.world or bpy.data.worlds.new('w')
sc.world.light_settings.distance = ao_m

bpy.ops.import_scene.gltf(filepath=src)
keys = json.load(open(keys_path, encoding='utf-8'))['keys']
objs = {o.name: o for o in sc.objects if o.type == 'MESH'}
mat = bpy.data.materials.new('bake'); mat.use_nodes = True
targets = []
for k in keys:
    o = objs.get('bake__%d' % k['i'])
    if not o: raise SystemExit('thiếu lưới bake__%d trong %s' % (k['i'], src))
    me = o.data
    if len(me.vertices) != k['n']: raise SystemExit('bake__%d: %d đỉnh ≠ %d (Blender gộp đỉnh?)' % (k['i'], len(me.vertices), k['n']))
    me.materials.clear(); me.materials.append(mat)
    ca = me.color_attributes.new(name='AO', type='FLOAT_COLOR', domain='CORNER'); me.color_attributes.active_color = ca
    targets.append((k, o))
for o in sc.objects:
    if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(mat)

bpy.ops.object.select_all(action='DESELECT')
for _, o in targets: o.select_set(True)
bpy.context.view_layer.objects.active = targets[0][1]
bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')

buf = array.array('B'); meshes = {}; skipped = []
for k, o in targets:
    me = o.data; n = len(me.vertices); ca = me.color_attributes['AO']
    vi = [0] * len(me.loops); me.loops.foreach_get('vertex_index', vi)
    col = [0.0] * (len(me.loops) * 4); ca.data.foreach_get('color', col)
    ao = [255] * n
    for li, v in enumerate(vi): ao[v] = max(0, min(255, round(col[li * 4] * 255)))
    if sum(ao) / max(1, n) / 255 < MIN_TB: skipped.append(k['key']); continue
    meshes[k['key']] = {'hash': k['hash'], 'n': n, 'off': len(buf)}
    buf.extend(ao)
os.makedirs(out_dir, exist_ok=True)
with open(os.path.join(out_dir, zone + '.bin'), 'wb') as f: buf.tofile(f)
old_meta = {}
meta_path = os.path.join(out_dir, zone + '.json')
if os.path.exists(meta_path):
    try: old_meta = json.load(open(meta_path, encoding='utf-8'))
    except Exception: old_meta = {}
meta = {'v': 1, 'zone': zone, 'ao_m': ao_m, 'samples': samples, 'device': dev, 'meshes': meshes}
for extra in ('lm', 'lmNight', 'lmFmt'):
    if extra in old_meta: meta[extra] = old_meta[extra]
lm_meta_path = os.path.join(out_dir, zone + '.lm.json')
if os.path.exists(lm_meta_path):
    try:
        lmm = json.load(open(lm_meta_path, encoding='utf-8'))
        meta['lm'] = True
        meta['lmNight'] = bool(lmm.get('night'))
        meta['lmFmt'] = lmm.get('fmt', 'ktx2')
    except Exception:
        pass
with open(meta_path, 'w', encoding='utf-8') as f:
    json.dump(meta, f, ensure_ascii=False)
avg = sum(buf) / max(1, len(buf)) / 255
print('BAKE_JSON ' + json.dumps({'zone': zone, 'meshes': len(meshes), 'verts': len(buf), 'ao_tb': round(avg, 3), 'device': dev, 'bo_qua_kin': skipped}, ensure_ascii=False))
