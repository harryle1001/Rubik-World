"""Render đẹp hàng loạt mô hình game trên GPU (Cycles) — mỗi tiến trình 1 card.

blender -b --factory-startup --python render_all.py -- <danh-sach.txt> <thu-muc-ra> <phan> <so-phan>
  danh-sach.txt: mỗi dòng 1 đường dẫn .glb/.gltf/.fbx/.blend (tương đối gốc E:/CLAUDE CODE hoặc tuyệt đối)
  phan / so-phan: tiến trình này lấy các dòng i % so-phan == phan
  Card: biến C3D_GPU=1080 (mặc định, việc nặng) | 4060 — mỗi tiến trình đúng 1 card, không gộp 2 card (xem c3d.gpu).
Ảnh ra: <thu-muc-ra>/<đường dẫn thay / bằng __>.png, khổ φ 1100×680, góc 3/4, nắng + trời.
"""
import sys, os, re, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import c3d

ROOT = "E:/CLAUDE CODE"
PHI = 1.61803
W, H = 1100, 680  # ≈ φ

_UNITY_INDEX_CACHE = {}

# Màu tô bằng code trong Rubik-World (client/js/island/wild/species.js & brooms.js)
# Dùng cho các model GLB trắng/không màu hoặc COLOR_0 trắng được game nhuộm khi nạp.
RUBIK_CODE_TINTS = {
    "wild/bear.glb": "#8a5a3a",        # Gấu nâu (biến thể: moonbear #33303a, polarbear #f4f1e8)
    "wild/bigcat.glb": "#f08a2a",      # Hổ (biến thể: panther #2b2630, lion #d9a85c)
    "wild/boar.glb": "#6b5546",        # Lợn rừng
    "wild/butterfly.glb": "#f58a1e",   # Bướm hổ vằn (biến thể: cabbage #fbfbf0, swallowtail #1fa88f, moth #b0703a)
    "wild/camel.glb": "#d9b98a",       # Lạc đà một bướu
    "wild/crocodile.glb": "#6f8f4a",   # Cá sấu Xiêm
    "wild/hammerhead.glb": "#9aa7b3",  # Cá mập đầu búa
    "wild/hippo.glb": "#a3909a",       # Hà mã (COLOR_0 trong file là trắng [1,1,1])
    "wild/hornet.glb": "#e8a82a",      # Ong bắp cày
    "wild/lemur.glb": "#b8b2aa",       # Vượn cáo đuôi vòng
    "wild/octopus.glb": "#e0705a",     # Bạch tuộc
    "wild/raven.glb": "#2a2a33",       # Quạ đen
    "wild/rhino.glb": "#b8b4ad",       # Tê giác trắng (COLOR_0 trong file là trắng [0.97..1])
    "wild/seal.glb": "#9aa3ad",        # Hải cẩu
    "wild/shrike.glb": "#d9b38a",      # Chim bách thanh (COLOR_0 trong file là trắng [1,1,1])
    "wild/spermwhale.glb": "#6f7684",  # Cá nhà táng
    "wild/spider.glb": "#c9a13c",      # Nhện vườn
    "wild/tortoise.glb": "#c9a54a",    # Rùa núi vàng
    "alley/broom.glb": "#9a6a3e",      # Chổi bay gỗ sồi (brooms.js)
}


def _hex_to_linear_rgba(hex_str):
    h = hex_str.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (lin[0], lin[1], lin[2], 1.0)


def _lookup_rubik_tint(model_path):
    norm = model_path.replace("\\", "/")
    marker = "Rubik-World/client/assets/models/"
    if marker in norm:
        rel = norm.split(marker, 1)[1]
        return RUBIK_CODE_TINTS.get(rel)
    return None


def _find_unity_assets_root(path):
    cur = os.path.dirname(os.path.abspath(path))
    for _ in range(8):
        if os.path.basename(cur).lower() == "assets" and os.path.isdir(cur):
            return cur
        nxt = os.path.dirname(cur)
        if nxt == cur:
            break
        cur = nxt
    return None


def _get_unity_index(assets_root):
    if assets_root in _UNITY_INDEX_CACHE:
        return _UNITY_INDEX_CACHE[assets_root]
    guid_to_img = {}
    tex_by_stem = {}
    mats = {}
    img_exts = {".png", ".jpg", ".jpeg", ".tga", ".bmp"}
    for dirpath, dirnames, filenames in os.walk(assets_root):
        # Bỏ qua worktree/thư mục tạm để quét nhanh và tránh trùng asset
        dirnames[:] = [d for d in dirnames if not d.startswith(".") and d.lower() not in ("library", "temp", "obj")]
        for fn in filenames:
            low = fn.lower()
            full = os.path.join(dirpath, fn)
            if low.endswith(".meta"):
                base = full[:-5]
                ext = os.path.splitext(base)[1].lower()
                if ext in img_exts and os.path.isfile(base):
                    try:
                        with open(full, "r", encoding="utf8", errors="ignore") as f:
                            for line in f:
                                if line.startswith("guid:"):
                                    g = line.split(":", 1)[1].strip()
                                    guid_to_img[g] = base
                                    break
                    except Exception:
                        pass
            elif os.path.splitext(low)[1] in img_exts:
                stem = os.path.splitext(low)[0]
                tex_by_stem.setdefault(stem, full)
            elif low.endswith(".mat"):
                try:
                    txt = open(full, "r", encoding="utf8", errors="ignore").read()
                    mname = os.path.splitext(fn)[0]
                    info = {"tex_guid": None, "scale": (1.0, 1.0), "color": None}
                    for prop in ("_BaseMap", "_MainTex", "_Albedo"):
                        pat = re.compile(
                            rf"-\s*{prop}:\s*\n\s*m_Texture:\s*\{{[^}}]*guid:\s*([0-9a-fA-F]+)"
                            rf"(?:[^\n]*\n\s*m_Scale:\s*\{{x:\s*([-0-9.eE]+),\s*y:\s*([-0-9.eE]+)\}})?",
                            re.MULTILINE,
                        )
                        mm = pat.search(txt)
                        if mm:
                            info["tex_guid"] = mm.group(1)
                            if mm.group(2) and mm.group(3):
                                info["scale"] = (float(mm.group(2)), float(mm.group(3)))
                            break
                    for cprop in ("_BaseColor", "_Color"):
                        cm = re.search(
                            rf"-\s*{cprop}:\s*\{{r:\s*([-0-9.eE]+),\s*g:\s*([-0-9.eE]+),\s*b:\s*([-0-9.eE]+),\s*a:\s*([-0-9.eE]+)\}}",
                            txt,
                        )
                        if cm:
                            info["color"] = tuple(float(cm.group(i)) for i in range(1, 5))
                            break
                    mats[mname] = info
                except Exception:
                    pass
    res = {"guid_to_img": guid_to_img, "tex_by_stem": tex_by_stem, "mats": mats}
    _UNITY_INDEX_CACHE[assets_root] = res
    return res


def _multiply_rgba(nt, src_socket, tint, dst_socket):
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    mix.inputs[7].default_value = (tint[0], tint[1], tint[2], 1.0)
    nt.links.new(src_socket, mix.inputs[6])
    nt.links.new(mix.outputs[2], dst_socket)


def _link_image_to_bsdf(nt, bsdf, img_path, scale=(1.0, 1.0), tint=None):
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(img_path, check_existing=True)
    if scale != (1.0, 1.0):
        uv = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (scale[0], scale[1], 1.0)
        nt.links.new(uv.outputs["UV"], mp.inputs[0])
        nt.links.new(mp.outputs[0], tex.inputs[0])
    if tint and any(abs(c - 1.0) > 1e-3 for c in tint[:3]):
        _multiply_rgba(nt, tex.outputs["Color"], tint, bsdf.inputs["Base Color"])
    else:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])


def _link_vertex_color(nt, bsdf, attr_name):
    att = nt.nodes.new("ShaderNodeAttribute")
    att.attribute_name = attr_name
    nt.links.new(att.outputs["Color"], bsdf.inputs["Base Color"])


def _pick_color_attr(me):
    if not me.color_attributes:
        return None
    names = [c.name for c in me.color_attributes]
    for pref in ("COLOR_0", "Color", "Col"):
        if pref in names:
            return pref
    return names[0]


def _find_fallback_texture(model_path, mat_name, tex_by_stem):
    clean = re.sub(r"^Mat_", "", mat_name or "", flags=re.IGNORECASE).lower()
    stem_model = os.path.splitext(os.path.basename(model_path))[0].lower()
    candidates = []
    for base in (clean, stem_model):
        if not base:
            continue
        for suf in ("", "_albedo", "_basemap", "_maintex", "_diffuse", "_color", "_c"):
            candidates.append(base + suf)
    for c in candidates:
        if c in tex_by_stem:
            return tex_by_stem[c]
    return None


def apply_materials(model_path, objs):
    """Gắn texture Unity (.mat / Textures), màu đỉnh (Color Attribute) và màu tô bằng code Rubik-World."""
    ext = os.path.splitext(model_path)[1].lower()
    unity_idx = None
    if ext == ".fbx":
        aroot = _find_unity_assets_root(model_path)
        if aroot:
            unity_idx = _get_unity_index(aroot)
    code_tint_hex = _lookup_rubik_tint(model_path)
    code_tint = _hex_to_linear_rgba(code_tint_hex) if code_tint_hex else None
    tinted_mats = set()

    for o in objs:
        me = o.data
        ca_name = _pick_color_attr(me)
        ca_names = {c.name for c in me.color_attributes} if ca_name else set()
        if len(me.materials) == 0 and (ca_name or code_tint):
            m = bpy.data.materials.new(f"{o.name}_auto")
            m.use_nodes = True
            me.materials.append(m)
        for m in me.materials:
            if not m:
                continue
            if not m.use_nodes:
                m.use_nodes = True
            nt = m.node_tree
            bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if not bsdf:
                continue
            bc = bsdf.inputs.get("Base Color")
            if not bc:
                continue

            # Sửa node Attribute đã có nếu tên thuộc tính trống/sai
            if bc.links and ca_name:
                src_node = bc.links[0].from_node
                if src_node.type == "ATTRIBUTE" and src_node.attribute_name not in ca_names:
                    src_node.attribute_name = ca_name

            if not bc.links:
                # 1) Thử tìm texture qua file .mat Unity
                linked = False
                if unity_idx:
                    minfo = unity_idx["mats"].get(m.name)
                    if minfo and minfo.get("tex_guid") in unity_idx["guid_to_img"]:
                        img_p = unity_idx["guid_to_img"][minfo["tex_guid"]]
                        _link_image_to_bsdf(nt, bsdf, img_p, minfo["scale"], minfo["color"])
                        linked = True
                    elif not ca_name:
                        fb_img = _find_fallback_texture(model_path, m.name, unity_idx["tex_by_stem"])
                        if fb_img:
                            _link_image_to_bsdf(nt, bsdf, fb_img)
                            linked = True
                # 2) Nếu chưa có texture và lưới có màu đỉnh (PhaoHam Dao/SinhVat, glb COLOR_0/Color/Col) → nối Attribute
                if not linked and ca_name:
                    _link_vertex_color(nt, bsdf, ca_name)
                    if "SinhVat" in model_path:
                        bsdf.inputs["Roughness"].default_value = 0.35
                    elif ext == ".fbx":
                        bsdf.inputs["Roughness"].default_value = 0.65

            # 3) Áp màu nhuộm bằng code từ Rubik-World (tránh nhân trùng nếu nhiều mesh dùng chung 1 material)
            if code_tint and id(m) not in tinted_mats:
                tinted_mats.add(id(m))
                if bc.links:
                    _multiply_rgba(nt, bc.links[0].from_socket, code_tint, bc)
                else:
                    cur = tuple(bc.default_value[:3])
                    if max(cur) - min(cur) < 1e-3 and min(cur) >= 0.79:
                        bc.default_value = code_tint
                    else:
                        bc.default_value = (cur[0] * code_tint[0], cur[1] * code_tint[1], cur[2] * code_tint[2], 1.0)
                met = bsdf.inputs.get("Metallic")
                if met and not met.links and met.default_value > 0.9:
                    met.default_value = 0.0
                rgh = bsdf.inputs.get("Roughness")
                if rgh and not rgh.links and rgh.default_value > 0.9:
                    rgh.default_value = 0.6


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def _obj_world_z_bounds(o, dg):
    oe = o.evaluated_get(dg)
    zs = [(oe.matrix_world @ Vector(c)).z for c in oe.bound_box]
    return min(zs), max(zs)


def load(path):
    ext = os.path.splitext(path)[1].lower()
    if ext in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=path)
    elif ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=path)
    elif ext == ".blend":
        with bpy.data.libraries.load(path) as (src, dst):
            dst.objects = src.objects
        for o in dst.objects:
            if o and o.type in ("MESH", "CURVE", "EMPTY"):
                bpy.context.scene.collection.objects.link(o)

    # Thu thập lưới dùng làm custom_shape của xương Armature (vd Icosphere ẩn trong GLB) để loại bỏ
    bone_shapes = set()
    for o in bpy.context.scene.objects:
        if o.type == "ARMATURE" and o.pose:
            for pb in o.pose.bones:
                if pb.custom_shape:
                    bone_shapes.add(pb.custom_shape.name)
        elif o.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(o)

    all_meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    meshes = []
    for o in all_meshes:
        if (not o.visible_get()) or o.hide_render or (o.name in bone_shapes) or len(o.data.vertices) == 0:
            o.hide_render = True
            continue
        meshes.append(o)

    if len(meshes) > 1:
        dg = bpy.context.evaluated_depsgraph_get()
        biggest = max(meshes, key=lambda o: len(o.data.vertices))
        b_verts = len(biggest.data.vertices)
        blo_z, bhi_z = _obj_world_z_bounds(biggest, dg)
        gap_tol = max(0.25, (bhi_z - blo_z) * 0.05)
        kept = []
        for o in meshes:
            if o != biggest and len(o.data.vertices) < b_verts * 0.05:
                olo_z, ohi_z = _obj_world_z_bounds(o, dg)
                # Mảnh rời nhỏ nằm hẳn phía dưới đáy thân chính (vd nòng pháo lệch trục khi export FBX)
                if ohi_z < blo_z - gap_tol:
                    o.hide_render = True
                    continue
            kept.append(o)
        meshes = kept

    if meshes:
        apply_materials(path, meshes)
    return meshes


def bounds(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    for o in objs:
        oe = o.evaluated_get(dg)
        for c in oe.bound_box:
            p = oe.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, p))
            hi = Vector(map(max, hi, p))
    return lo, hi


def stage(objs):
    sc = bpy.context.scene
    gpu_info = c3d.gpu(sc, samples=96)
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.film_transparent = False
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = -0.4
    lo, hi = bounds(objs)
    ctr, size = (lo + hi) / 2, max((hi - lo).length, 1e-3)
    # sàn bóng mờ + trời
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    sky = w.node_tree.nodes.new("ShaderNodeTexSky")
    try:
        sky.sky_type = "MULTIPLE_SCATTERING"
    except Exception:
        pass
    sky.sun_elevation = math.radians(38.2)
    sky.sun_rotation = math.radians(61.8)
    w.node_tree.links.new(sky.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 0.22
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(52), 0, math.radians(38)))
    sun = bpy.context.active_object
    sun.data.energy = 1.6
    sun.data.angle = math.radians(4)
    bpy.ops.mesh.primitive_plane_add(size=max(size * 20, 10.0), location=(ctr.x, ctr.y, lo.z))
    fl = bpy.context.active_object
    m = bpy.data.materials.new("san")
    m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.36, 0.33, 0.30, 1)
    m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.6
    fl.data.materials.append(m)
    # camera 3/4, chủ thể cân khung + clip_end đủ xa cho mô hình tỷ lệ cm
    bpy.ops.object.camera_add()
    cam = bpy.context.active_object
    sc.camera = cam
    cam.data.lens = 50
    cam.data.sensor_fit = "HORIZONTAL"
    cam.data.clip_start = max(0.01, size * 0.001)
    cam.data.clip_end = max(2000.0, size * 30.0)
    d = Vector((1.0, -PHI, 0.75)).normalized()
    cam.location = ctr + d * size * 1.9
    cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", "Y").to_euler()
    return gpu_info


def frame_camera(objs):
    """Đặt camera ôm vật theo đỉnh thật (không cắt mép, chừa lề đều)."""
    sc = bpy.context.scene
    cam = sc.camera
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in objs:
        oe = o.evaluated_get(dg)
        verts = oe.data.vertices
        if 0 < len(verts) <= 4000:
            mw = oe.matrix_world
            pts.extend(mw @ v.co for v in verts)
        elif len(verts) > 4000:
            mw = oe.matrix_world
            step = max(1, len(verts) // 2000)
            pts.extend(mw @ verts[i].co for i in range(0, len(verts), step))
        else:
            mw = oe.matrix_world
            pts.extend(mw @ Vector(c) for c in oe.bound_box)
    lo, hi = bounds(objs)
    ctr = (lo + hi) / 2
    co = [x for p in pts for x in p]
    loc, _ = cam.camera_fit_coords(dg, co)
    cam.location = loc
    bpy.context.view_layer.update()
    # Lùi theo tỷ lệ khoảng cách (≈ 26%) để vật cao/dài/vuông đều có lề ~10% mỗi phía, không chạm mép
    fwd = cam.matrix_world.to_quaternion() @ Vector((0, 0, -1))
    dist = max((loc - ctr).length, (hi - lo).length)
    cam.location = loc - fwd * (dist * 0.26)


def _is_cuda_error(err_msg):
    low = err_msg.lower()
    return any(k in low for k in ("cuda", "optix", "illegal address", "failed to retain", "out of memory"))


def main():
    a = sys.argv[sys.argv.index("--") + 1:]
    lst, out, part, nparts = a[0], a[1], int(a[2]), int(a[3])
    os.makedirs(out, exist_ok=True)
    files = [l.strip() for l in open(lst, encoding="utf8") if l.strip()]
    mine = [f for i, f in enumerate(files) if i % nparts == part]
    log = open(os.path.join(out, f"log-{part}.txt"), "a", encoding="utf8")
    logged_gpu = False
    for i, f in enumerate(mine):
        p = f if os.path.isabs(f) else os.path.join(ROOT, f)
        name = f.replace("\\", "/").replace("/", "__").rsplit(".", 1)[0] + ".png"
        dst = os.path.join(out, name)
        if os.path.exists(dst):
            continue
        t = time.time()
        try:
            clear()
            objs = load(p)
            if not objs:
                msg = f"BO_QUA {f}: không có lưới hiển thị"
                print(f"[{part}] {i+1}/{len(mine)} {msg}", flush=True)
                log.write(msg + "\n"); log.flush()
                continue
            gpu_info = stage(objs)
            if not logged_gpu:
                gmsg = f"GPU {gpu_info}"
                print(f"[{part}] {gmsg}", flush=True)
                log.write(gmsg + "\n"); log.flush()
                logged_gpu = True
            frame_camera(objs)
            bpy.context.scene.render.filepath = dst
            bpy.ops.render.render(write_still=True)
            msg = f"OK {time.time()-t:.1f}s {f}"
        except Exception as e:
            err_s = str(e)
            if _is_cuda_error(err_s):
                msg = f"LOI_CUDA {f}: {err_s}"
                print(f"[{part}] {i+1}/{len(mine)} {msg}", flush=True)
                log.write(msg + "\n"); log.flush()
                log.close()
                sys.exit(2)
            msg = f"LOI {f}: {err_s}"
        print(f"[{part}] {i+1}/{len(mine)} {msg}", flush=True)
        log.write(msg + "\n"); log.flush()
    log.close()


if __name__ == "__main__":
    main()
