# blender -b --python tools/blender/normalize.py -- <vào.glb> <ra.glb> <pal.json> [cao_m|0] [tam_giac_toi_da|0]
# DÂY CHUYỀN CHUẨN HOÁ MODEL (docs/ke-hoach-nang-cap-do-hoa.md mục 3) — gọi qua tools/asset-normalize.mjs.
#  1. Màu: mỗi góc mặt lấy màu vật liệu × texture (theo UV) → đổi về màu gần nhất của bảng PAL → ghi màu đỉnh (COLOR_0).
#  2. Bỏ hết texture/vật liệu cũ → 1 vật liệu trắng (game toonify giữ vertexColors).
#  3. Không có xương: gộp 1 lưới, áp biến đổi, gốc ở giữa đáy; cao_m > 0 → co giãn đều cho đúng chiều cao.
#  4. Quá số tam giác → Decimate (collapse) về đúng ngân sách.
import bpy, bmesh, sys, json, math

argv = sys.argv[sys.argv.index('--') + 1:]
src, dst, pal_path = argv[0], argv[1], argv[2]
height = float(argv[3]) if len(argv) > 3 else 0.0
max_tris = int(argv[4]) if len(argv) > 4 else 0
PAL = [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in json.load(open(pal_path, encoding='utf-8'))]

def s2l(c):  # sRGB 0–1 → tuyến tính
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def l2s(c):
    c = max(0.0, min(1.0, c)); return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
def nearest(rgb255):
    return min(PAL, key=lambda p: (p[0] - rgb255[0]) ** 2 + (p[1] - rgb255[1]) ** 2 + (p[2] - rgb255[2]) ** 2)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
rigged = any(o.type == 'ARMATURE' for o in bpy.context.scene.objects)
for o in list(bpy.context.scene.objects):
    if o.type in ('CAMERA', 'LIGHT'): bpy.data.objects.remove(o, do_unlink=True)

# ---- màu: vật liệu × texture → bảng PAL → màu đỉnh ----
img_cache = {}
def mat_info(m):
    base, img = (1.0, 1.0, 1.0), None
    if m and m.use_nodes:
        bsdf = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if bsdf:
            inp = bsdf.inputs['Base Color']; base = tuple(inp.default_value[:3])
            stack = [l.from_node for l in inp.links]
            while stack:   # lần ngược tới ảnh (qua nút nhân màu nếu có)
                n = stack.pop()
                if n.type == 'TEX_IMAGE' and n.image: img = n.image; break
                for i in n.inputs: stack += [l.from_node for l in i.links]
    elif m: base = tuple(m.diffuse_color[:3])
    return base, img
def sample(img, u, v):
    if img.name not in img_cache:
        w, h = img.size; img_cache[img.name] = (w, h, img.pixels[:])
    w, h, px = img_cache[img.name]
    if not w or not h: return (1.0, 1.0, 1.0)
    x = int((u % 1.0) * w) % w; y = int((v % 1.0) * h) % h; i = (y * w + x) * 4
    return px[i:i + 3]   # ảnh 8 bit: giá trị sRGB

stats = {'vao_tam_giac': 0, 'mau_dung': set()}
for o in meshes:
    me = o.data; uv = me.uv_layers.active
    infos = [mat_info(s.material) for s in o.material_slots] or [((1.0, 1.0, 1.0), None)]
    col = me.color_attributes.new(name='Col', type='BYTE_COLOR', domain='CORNER')
    for poly in me.polygons:
        base, img = infos[min(poly.material_index, len(infos) - 1)]
        stats['vao_tam_giac'] += len(poly.vertices) - 2
        for li in poly.loop_indices:
            t = sample(img, *uv.data[li].uv) if (img and uv) else (1.0, 1.0, 1.0)
            s255 = [round(255 * l2s(base[k]) * (t[k] if img else 1.0)) for k in range(3)]
            p = nearest(s255); stats['mau_dung'].add('#%02x%02x%02x' % p)
            col.data[li].color = (s2l(p[0] / 255), s2l(p[1] / 255), s2l(p[2] / 255), 1.0)
    me.color_attributes.active_color = col
    for name in [c.name for c in me.color_attributes if c.name != 'Col']: me.color_attributes.remove(me.color_attributes[name])

# ---- 1 vật liệu trắng ----
white = bpy.data.materials.new('pal'); white.use_nodes = True
b = next(n for n in white.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
b.inputs['Base Color'].default_value = (1, 1, 1, 1); b.inputs['Metallic'].default_value = 0; b.inputs['Roughness'].default_value = 1
for o in meshes:
    o.data.materials.clear(); o.data.materials.append(white)
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])

# ---- gộp + biến đổi + gốc đáy + chiều cao (chỉ model không xương) ----
if not rigged and meshes:
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    for x in list(bpy.context.scene.objects):   # node rỗng thừa
        if x.type == 'EMPTY': bpy.data.objects.remove(x, do_unlink=True)
    o.parent = None
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    xs = [v.co.x for v in o.data.vertices]; ys = [v.co.y for v in o.data.vertices]; zs = [v.co.z for v in o.data.vertices]
    h0 = max(zs) - min(zs); k = (height / h0) if (height > 0 and h0 > 0) else 1.0
    cx, cy, z0 = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2, min(zs)
    for v in o.data.vertices: v.co.x = (v.co.x - cx) * k; v.co.y = (v.co.y - cy) * k; v.co.z = (v.co.z - z0) * k
    o.location = (0, 0, 0)
    tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if max_tris and tris > max_tris:
        d = o.modifiers.new('giam', 'DECIMATE'); d.ratio = max_tris / tris * 0.98
        bpy.ops.object.modifier_apply(modifier=d.name)
    stats['cao_m'] = round((max(zs) - min(zs)) * k, 3)
    stats['ra_tam_giac'] = sum(len(p.vertices) - 2 for p in o.data.polygons)
else:
    stats['ra_tam_giac'] = sum(sum(len(p.vertices) - 2 for p in m.data.polygons) for m in meshes)
    stats['ghi_chu'] = 'có xương: chỉ đổi màu, giữ nguyên biến đổi/gốc/số mặt'

kw = dict(filepath=dst, export_format='GLB', export_materials='EXPORT', export_yup=True, export_apply=True, export_texcoords=False, export_normals=True)
try: bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE')
except TypeError: bpy.ops.export_scene.gltf(**kw, export_colors=True)
stats['mau_dung'] = sorted(stats['mau_dung'])
print('NORMALIZE_JSON ' + json.dumps(stats, ensure_ascii=False))
