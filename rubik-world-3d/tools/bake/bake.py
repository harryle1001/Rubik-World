# blender -b --factory-startup --python tools/bake/bake.py -- <vào.glb> <keys.json> <thư_mục_ra> <khu> [mẫu=64] [tầm_AO_m=1.618]
# BƯỚC 2 NƯỚNG SÁNG (GĐ 1b): Cycles trên card NVIDIA (OptiX, lùi CUDA) nướng bóng góc khuất (AO) vào màu đỉnh của các lưới bake__<i>;
# vật che occ__<i> chỉ góp bóng. Lưới không index → mỗi đỉnh đúng 1 góc → AO theo đúng thứ tự đỉnh glTF (Blender giữ thứ tự khi nhập).
# Ra: <thư_mục_ra>/<khu>.bin (Uint8, 1 byte/đỉnh, nối liền theo i) + <khu>.json ({v, zone, ao_m, samples, meshes:{khoá:{hash,n,off}}}).
import bpy, sys, json, os, array

a = sys.argv[sys.argv.index('--') + 1:]
src, keys_path, out_dir, zone = a[0], a[1], a[2], a[3]
samples = int(a[4]) if len(a) > 4 else 64
ao_m = float(a[5]) if len(a) > 5 else 1.618   # φ m: tầm tia AO — chỉ bóng tiếp xúc (3 m làm trong tháp/phòng tối đều)
MIN_TB = 0.28   # ngưỡng bỏ lưới kín/lộn mặt (lưới Batch chồng khối có mặt đáy ẩn AO≈0 nên TB thực ngoài trời ~0,30–0,55; <0,28 = kín/ngược mặt)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
dev = None
for t in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = t; prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type == t]
        if gpus:
            # BAKE_GPU=<một phần tên card> (vd 4060, 1080): ghim tiến trình này vào một card để 2 tiến trình nướng song song (tools/bake/run-many.mjs);
            # Mặc định 1080 (luật người dùng 06/12 23h: nướng sáng chạy trên GTX 1080 Ti 11 GB); BAKE_GPU=4060 để dùng card kia.
            # không đặt → dùng mọi card NVIDIA cùng lúc (RTX 4060 Ti + GTX 1080 Ti)
            pin = (os.environ.get('BAKE_GPU') or '1080').strip().lower()
            for d in prefs.devices: d.use = d.type == t and (not pin or pin in d.name.lower())
            if not any(d.use for d in prefs.devices): raise SystemExit('BAKE_GPU=%s không khớp card nào: %s' % (pin, [d.name for d in gpus]))
            dev = t + ':' + ','.join(d.name for d in prefs.devices if d.use); break
    except TypeError: pass
if not dev: raise SystemExit('KHÔNG THẤY CARD NVIDIA (OptiX/CUDA) — không nướng bằng CPU')
sc.cycles.device = 'GPU'; sc.cycles.samples = samples
try: sc.cycles.use_auto_tile = True; sc.cycles.tile_size = 512   # ô nhỏ → ít bộ nhớ card khi các app khác đang giữ VRAM
except AttributeError: pass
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
# mọi lưới (cả vật che) dùng 1 vật liệu đục: vật liệu "unlit" nhập từ glTF trong suốt với tia không phải camera → tia AO xuyên qua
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
with open(os.path.join(out_dir, zone + '.json'), 'w', encoding='utf-8') as f:
    json.dump({'v': 1, 'zone': zone, 'ao_m': ao_m, 'samples': samples, 'device': dev, 'meshes': meshes}, f, ensure_ascii=False)
avg = sum(buf) / max(1, len(buf)) / 255
print('BAKE_JSON ' + json.dumps({'zone': zone, 'meshes': len(meshes), 'verts': len(buf), 'ao_tb': round(avg, 3), 'device': dev, 'bo_qua_kin': skipped}, ensure_ascii=False))
