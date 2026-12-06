"""Render bằng chứng Cycles GPU (1 card, qua hàng gpu-chay) cho 1 tiệm đã dựng (.blend từ build_0N.py).

  node "E:/CLAUDE CODE/scripts/gpu-chay.mjs" --card 1080 --vram 3 --ten tiem03 -- \
    "E:/Apps/Blender-5.3/blender.exe" -b <03.blend> --python blender/shops/render_shop.py -- \
    --out <thư mục> [--views ngoai,trong,can] [--res 1600] [--samples 96] [--hide-trong tuong_truoc,tran,tuong_phai]
Ra: <out>/r-<id>-ngoai.png, r-<id>-trong.png, r-<id>-can-<tên>.png
"""
import sys, os, math, json
sys.path.insert(0, r"E:\CLAUDE CODE\concept3d")
import bpy
from mathutils import Vector
import c3d

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d
OUT = opt("--out")
VIEWS = opt("--views", "ngoai,trong,can").split(",")
RES = int(opt("--res", "1600"))
SAMPLES = int(opt("--samples", "96"))
HIDE_IN = opt("--hide-trong", "tuong_truoc,tran,tuong_phai").split(",")
CAM_IN = [float(v) for v in opt("--cam-trong", "7.2,-9.0,8.2").split(",")]
os.makedirs(OUT, exist_ok=True)

sc = bpy.context.scene
dev = c3d.gpu(sc, samples=SAMPLES)
print("GPU", dev)
sc.render.resolution_x = RES
sc.render.resolution_y = int(RES * 0.75)
sc.render.film_transparent = False
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast" if "AgX - Medium High Contrast" in [
    i.identifier for i in sc.view_settings.bl_rna.properties["look"].enum_items] else "None"
sc.cycles.max_bounces = 6

colls = {c.name.split("_")[0]: c for c in bpy.data.collections}
shop = [c.name.split("_")[1] for c in bpy.data.collections][0]

# --- thế giới: trời sáng ấm + mặt trời
w = bpy.data.worlds.new("trời")
sc.world = w
w.use_nodes = True
bg = w.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.93, 0.89, 0.80, 1)
bg.inputs[1].default_value = 0.9
sun_d = bpy.data.lights.new("nắng", "SUN")
sun_d.energy = 3.2
sun_d.angle = 0.12
sun_d.color = (1.0, 0.96, 0.88)
sun = bpy.data.objects.new("nắng", sun_d)
sun.rotation_euler = (math.radians(50), math.radians(-12), math.radians(32))
sc.collection.objects.link(sun)

# --- nền lát (phố) cho cảnh ngoài
me = bpy.data.meshes.new("nền")
me.from_pydata([(-14, -16, -0.02), (14, -16, -0.02), (14, 12, -0.02), (-14, 12, -0.02)], [], [(0, 1, 2, 3)])
mat = bpy.data.materials.new("nền")
mat.use_nodes = True
mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.62, 0.6, 0.57, 1)
mat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.9
me.materials.append(mat)
ground = bpy.data.objects.new("nền", me)
sc.collection.objects.link(ground)

cam_d = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_d)
sc.collection.objects.link(cam)
sc.camera = cam


def look(pos, tgt, lens=40):
    cam.location = pos
    d = Vector(tgt) - Vector(pos)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam_d.lens = lens


def show(ngoai=True, trong=True, hide=()):
    for c in bpy.data.collections:
        if c.name.startswith("ngoai_"):
            c.hide_render = not ngoai
        if c.name.startswith("trong_"):
            c.hide_render = not trong
            for o in c.objects:
                o.hide_render = o.get("nhom") in hide


def render(name):
    sc.render.filepath = os.path.join(OUT, name)
    bpy.ops.render.render(write_still=True)
    print("RENDERED", sc.render.filepath)


if "ngoai" in VIEWS:
    show(ngoai=True, trong=False)
    ground.hide_render = False
    look((10.5, -17.5, 6.2), (0.2, -2.6, 4.0), lens=38)
    render(f"r-{shop}-ngoai.png")
    look((-3.0, -11.5, 1.9), (0.0, -4.6, 1.3), lens=30)      # tầm mắt người chơi trên vỉa hè
    render(f"r-{shop}-ngoai-mat.png")

if "trong" in VIEWS:
    show(ngoai=False, trong=True, hide=HIDE_IN)
    ground.hide_render = True
    look(tuple(CAM_IN), (0.0, 0.6, 0.6), lens=30)
    render(f"r-{shop}-trong.png")

if "can" in VIEWS:
    show(ngoai=False, trong=True, hide=HIDE_IN)
    ground.hide_render = True
    marks = json.loads(sc.get("can_canh", "{}"))
    for i, (k, p) in enumerate(sorted(marks.items())):
        p = Vector(p)
        # đặt máy từ phía lối đi (giữa phòng, hơi cao) nhìn vào món đồ
        d = Vector((0.0, -1.0, 0.0)) if abs(p.x) < 1.2 else Vector((-math.copysign(1, p.x), -0.55, 0)).normalized()
        pos = p + d * 2.1 + Vector((0, 0, 0.75))
        look(tuple(pos), tuple(p), lens=32)
        render(f"r-{shop}-{k.replace('_', '-')}.png")
print("RENDER_DONE")
