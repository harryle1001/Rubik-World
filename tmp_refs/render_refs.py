import sys, os, math
sys.path.insert(0, r"E:\CLAUDE CODE\concept3d")
import bpy
import c3d
import numpy as np
from mathutils import Vector

REPO = r"E:\CLAUDE CODE\Rubik-World-do-tru"
OUT = os.path.join(REPO, "tmp_refs")
os.makedirs(OUT, exist_ok=True)

MODELS = [
    ("school_chair", os.path.join(REPO, r"client\assets\models\kit\school_chair.glb")),
    ("school_desk", os.path.join(REPO, r"client\assets\models\kit\school_desk.glb")),
    ("vehicle_bicycle", os.path.join(REPO, r"client\assets\models\kit\vehicle_bicycle.glb")),
]

def render_three_quarter(objs, path, res=768, samples=32):
    sc = bpy.context.scene
    c3d.gpu(sc, samples)
    c3d._flat_world(sc, color=(0.98, 0.95, 0.83), strength=1.0)
    sc.render.film_transparent = False
    sc.render.resolution_x = sc.render.resolution_y = res
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    lo, hi = c3d.world_bbox(objs)
    c, ext = (lo + hi) / 2, hi - lo
    dist = float(ext.max() * 2.5 + 1.0)
    dir_v = Vector((0.65, -0.75, 0.45)).normalized()
    cam_d = bpy.data.cameras.get("c3d_cam34") or bpy.data.cameras.new("c3d_cam34")
    cam_d.type = "PERSP"
    cam_d.lens = 50
    cam = bpy.data.objects.get("c3d_cam34") or bpy.data.objects.new("c3d_cam34", cam_d)
    if cam.name not in sc.collection.objects:
        sc.collection.objects.link(cam)
    cam.location = Vector(c) + dir_v * dist
    direction = Vector(c) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    sc.camera = cam
    # Add sun light for 3/4 shading so shape is clearly readable
    light_d = bpy.data.lights.get("ref_sun") or bpy.data.lights.new("ref_sun", "SUN")
    light_d.energy = 2.5
    light = bpy.data.objects.get("ref_sun") or bpy.data.objects.new("ref_sun", light_d)
    if light.name not in sc.collection.objects:
        sc.collection.objects.link(light)
    light.rotation_euler = (math.radians(50), math.radians(15), math.radians(35))
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)

def composite_on_cream(png_path):
    a = c3d.load_rgba(png_path)
    bg = np.array([0xfb, 0xf1, 0xd3], np.float32) / 255.0
    rgb = a[..., :3] * a[..., 3:4] + bg * (1.0 - a[..., 3:4])
    c3d.save_rgba(rgb, png_path)

for name, glb in MODELS:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=glb)
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    # Give clean light gray material with subtle ambient occlusion / shading
    mat = bpy.data.materials.new("ref_gray")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.72, 0.72, 0.75, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.7
    for o in objs:
        o.data.materials.clear()
        o.data.materials.append(mat)
    for v in ("front", "right", "top"):
        p = os.path.join(OUT, f"{name}_{v}.png")
        c3d.render_view(objs, v, p, res=768, samples=32)
        composite_on_cream(p)
    render_three_quarter(objs, os.path.join(OUT, f"{name}_34.png"), res=768, samples=32)
    print(f"DONE {name}: tris={sum(len(o.data.polygons) for o in objs)}")
