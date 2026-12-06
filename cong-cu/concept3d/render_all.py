"""Render đẹp hàng loạt mô hình game trên GPU (Cycles) — mỗi tiến trình 1 card.

blender -b --factory-startup --python render_all.py -- <danh-sach.txt> <thu-muc-ra> <phan> <so-phan>
  danh-sach.txt: mỗi dòng 1 đường dẫn .glb/.gltf/.fbx/.blend (tương đối gốc E:/CLAUDE CODE hoặc tuyệt đối)
  phan / so-phan: tiến trình này lấy các dòng i % so-phan == phan
  Card: biến C3D_GPU=4060|1080|all (xem c3d.gpu).
Ảnh ra: <thu-muc-ra>/<đường dẫn thay / bằng __>.png, khổ φ 1100×680, góc 3/4, nắng + trời.
"""
import sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import c3d

ROOT = "E:/CLAUDE CODE"
PHI = 1.61803
W, H = 1100, 680  # ≈ φ


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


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
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    for o in bpy.context.scene.objects:
        if o.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(o)
    return meshes


def bounds(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
    for o in objs:
        for c in o.evaluated_get(dg).bound_box:
            p = o.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, p)); hi = Vector(map(max, hi, p))
    return lo, hi


def stage(objs):
    sc = bpy.context.scene
    c3d.gpu(sc, samples=96)
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.film_transparent = False
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = -0.4
    lo, hi = bounds(objs)
    ctr, size = (lo + hi) / 2, max((hi - lo).length, 1e-3)
    # sàn bóng mờ + trời
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    sky = w.node_tree.nodes.new("ShaderNodeTexSky")
    try:
        sky.sky_type = "MULTIPLE_SCATTERING"
    except Exception:
        pass
    sky.sun_elevation = math.radians(38.2); sky.sun_rotation = math.radians(61.8)
    w.node_tree.links.new(sky.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 0.22
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(52), 0, math.radians(38)))
    sun = bpy.context.active_object; sun.data.energy = 1.6; sun.data.angle = math.radians(4)
    bpy.ops.mesh.primitive_plane_add(size=size * 20, location=(ctr.x, ctr.y, lo.z))
    fl = bpy.context.active_object
    m = bpy.data.materials.new("san"); m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.36, 0.33, 0.30, 1)
    m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.6
    fl.data.materials.append(m)
    # camera 3/4, chủ thể trên đường vàng
    bpy.ops.object.camera_add()
    cam = bpy.context.active_object; sc.camera = cam
    cam.data.lens = 50
    d = Vector((1.0, -PHI, 0.75)).normalized()
    cam.location = ctr + d * size * 1.9
    cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.sensor_fit = "HORIZONTAL"
    cam.data.lens *= 0.86  # chừa lề


def frame_camera(objs):
    """Đặt camera ôm vật (không cần cửa sổ 3D)."""
    sc = bpy.context.scene
    cam = sc.camera
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in objs:
        for c in o.evaluated_get(dg).bound_box:
            pts.append(o.matrix_world @ Vector(c))
    co = [x for p in pts for x in p]
    loc, scale = cam.camera_fit_coords(dg, co)
    cam.location = loc
    bpy.context.view_layer.update()
    # lùi ra cho có lề (φ)
    fwd = cam.matrix_world.to_quaternion() @ Vector((0, 0, -1))
    lo, hi = bounds(objs)
    cam.location -= fwd * (hi - lo).length * 0.24


def main():
    a = sys.argv[sys.argv.index("--") + 1:]
    lst, out, part, nparts = a[0], a[1], int(a[2]), int(a[3])
    os.makedirs(out, exist_ok=True)
    files = [l.strip() for l in open(lst, encoding="utf8") if l.strip()]
    mine = [f for i, f in enumerate(files) if i % nparts == part]
    log = open(os.path.join(out, f"log-{part}.txt"), "a", encoding="utf8")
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
                raise RuntimeError("không có lưới")
            stage(objs)
            frame_camera(objs)
            bpy.context.scene.render.filepath = dst
            bpy.ops.render.render(write_still=True)
            msg = f"OK {time.time()-t:.1f}s {f}"
        except Exception as e:
            msg = f"LOI {f}: {e}"
        print(f"[{part}] {i+1}/{len(mine)} {msg}", flush=True)
        log.write(msg + "\n"); log.flush()


main()
