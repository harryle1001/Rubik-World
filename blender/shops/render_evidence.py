"""Render Cycles GPU daytime 3/4 exterior, wide interior, and 3 closeups from shop01.blend & shop02.blend and build so-sanh-0N.jpg."""
import os
import sys
import math

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, r"E:\CLAUDE CODE\concept3d")
import bpy
from mathutils import Vector
import c3d

KET_QUA = r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261207-004903-thi-cong-rubik-3d-blender-tiem-1-2-ngoai-noi-that-t"
CONCEPT_ORIG = r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261205-041354-do-hoa-rubik-3d-concept-5-cua-hang-moi-ngoai-tron"
ANH_DIR = os.path.join(KET_QUA, "anh")


def setup_daytime_lighting():
    sc = bpy.context.scene
    c3d.gpu(sc, samples=48)
    sc.render.film_transparent = False
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium Contrast"
    except Exception:
        pass

    w = bpy.data.worlds.get("day_sky") or bpy.data.worlds.new("day_sky")
    w.use_nodes = True
    N, L = w.node_tree.nodes, w.node_tree.links
    N.clear()
    out = N.new("ShaderNodeOutputWorld")
    bg = N.new("ShaderNodeBackground")
    bg.inputs[0].default_value = (0.78, 0.89, 1.0, 1.0)
    bg.inputs[1].default_value = 1.15
    L.new(bg.outputs[0], out.inputs[0])
    sc.world = w

    # Clean old temp lights
    for o in list(bpy.data.objects):
        if o.type == "LIGHT":
            bpy.data.objects.remove(o, do_unlink=True)

    # Warm daytime sun + soft interior fill light
    sun_d = bpy.data.lights.new("Sun_Day", type="SUN")
    sun_d.energy = 3.2
    sun_d.color = (1.0, 0.95, 0.86)
    sun_d.angle = math.radians(4.0)
    sun = bpy.data.objects.new("Sun_Day", sun_d)
    sc.collection.objects.link(sun)
    sun.location = (6, -8, 12)
    sun.rotation_euler = (math.radians(48), math.radians(18), math.radians(28))

    area_d = bpy.data.lights.new("Interior_Fill", type="AREA")
    area_d.energy = 160.0
    area_d.size = 4.2
    area_d.color = (1.0, 0.96, 0.88)
    area = bpy.data.objects.new("Interior_Fill", area_d)
    sc.collection.objects.link(area)
    area.location = (0.0, 0.5, 3.10)
    area.rotation_euler = (0.0, 0.0, 0.0)


def point_camera(loc, target, lens=28.0, res=(1024, 768), ortho_scale=None):
    sc = bpy.context.scene
    cam_d = bpy.data.cameras.get("ev_cam") or bpy.data.cameras.new("ev_cam")
    cam_d.lens = lens
    cam_d.clip_end = 100.0
    if ortho_scale is not None:
        cam_d.type = "ORTHO"
        cam_d.ortho_scale = ortho_scale
    else:
        cam_d.type = "PERSP"
    cam = bpy.data.objects.get("ev_cam") or bpy.data.objects.new("ev_cam", cam_d)
    if cam.name not in sc.collection.objects:
        sc.collection.objects.link(cam)
    cam.location = Vector(loc)
    direction = Vector(target) - Vector(loc)
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"


def set_mode_visibility(prefix, show_ngoai):
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        is_ngoai = o.name.startswith(f"{prefix}_ngoai")
        hide = (not is_ngoai) if show_ngoai else is_ngoai
        o.hide_render = hide
        o.hide_viewport = hide


def render_shop(shop_num, prefix, closeup_shots):
    blend_path = os.path.join(KET_QUA, "c3d", f"shop{prefix}", f"shop{prefix}.blend")
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    setup_daytime_lighting()
    os.makedirs(ANH_DIR, exist_ok=True)
    sc = bpy.context.scene

    # Ground plane around lot for natural outdoor daytime lighting & shadow
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -0.01))
    gnd = bpy.context.active_object
    gnd.name = "_ev_ground"
    gmat = bpy.data.materials.new("_ev_gmat")
    gmat.use_nodes = True
    gmat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.76, 0.72, 0.62, 1.0)
    gnd.data.materials.append(gmat)

    # 1. Exterior 3/4 daytime
    set_mode_visibility(prefix, show_ngoai=True)
    gnd.hide_render = False
    point_camera((8.4, -12.8, 6.4), (0.0, 0.2, 3.8), lens=32.0, res=(1024, 768))
    ext_png = os.path.join(ANH_DIR, f"{prefix}-cycles-ngoai.png")
    sc.render.filepath = ext_png
    bpy.ops.render.render(write_still=True)

    # 2. Interior wide view (from front doorway looking into the room, slightly elevated)
    set_mode_visibility(prefix, show_ngoai=False)
    gnd.hide_render = True
    point_camera((0.0, -2.75, 2.35), (0.0, 1.45, 0.95), lens=20.0, res=(1024, 768))
    int_png = os.path.join(ANH_DIR, f"{prefix}-cycles-trong.png")
    sc.render.filepath = int_png
    bpy.ops.render.render(write_still=True)

    # 3. Three closeups inside interior
    close_pngs = []
    for idx, (label, loc, tgt, lens) in enumerate(closeup_shots, 1):
        point_camera(loc, tgt, lens=lens, res=(720, 540))
        cp = os.path.join(ANH_DIR, f"{prefix}-closeup-{idx}.png")
        sc.render.filepath = cp
        bpy.ops.render.render(write_still=True)
        close_pngs.append((label, cp))

    return ext_png, int_png, close_pngs


def compose_comparison(prefix, title, orig_ngoai, orig_trong, ext_png, int_png, close_pngs, out_jpg):
    from PIL import Image, ImageDraw
    W, H = 1920, 1340
    canvas = Image.new("RGB", (W, H), (244, 236, 214))
    draw = ImageDraw.Draw(canvas)
    draw.text((28, 16), title, fill=(45, 32, 36))

    # Top row: Concept Exterior | Cycles Exterior 3/4 | Concept Interior | Cycles Interior Wide
    # Better: 2 rows + bottom closeup strip so each comparison pair is side by side!
    panels = [
        ("Concept Ngoai That (Flow)", orig_ngoai, (24, 52, 460, 440)),
        ("Blender 5.3 Cycles Exterior 3/4", ext_png, (496, 52, 956, 440)),
        ("Concept Noi That (Flow)", orig_trong, (976, 52, 1436, 440)),
        ("Blender 5.3 Cycles Interior Wide", int_png, (1448, 52, 1900, 440)),
    ]
    # Actually 2 big columns (Exterior left vs right, Interior below), closeups at bottom!
    top_pairs = [
        ("Original Concept Exterior", orig_ngoai, (28, 48, 468, 430)),
        ("Cycles GPU Exterior 3/4", ext_png, (484, 48, 944, 430)),
        ("Original Concept Interior", orig_trong, (976, 48, 1416, 430)),
        ("Cycles GPU Interior Wide", int_png, (1432, 48, 1892, 430)),
    ]
    for cap, path, (x0, y0, x1, y1) in top_pairs:
        draw.text((x0, y0 - 20), cap, fill=(60, 45, 45))
        im = Image.open(path).convert("RGB")
        im.thumbnail((x1 - x0, y1 - y0), Image.LANCZOS)
        canvas.paste(im, (x0 + ((x1 - x0) - im.width) // 2, y0 + ((y1 - y0) - im.height) // 2))

    # Middle row: Flow 3-view Shell sheet & plan
    flow_sh = os.path.join(KET_QUA, "flow", f"shop{prefix}", "shell_sheet.png")
    flow_pl = os.path.join(KET_QUA, "flow", f"shop{prefix}", "plan.png")
    for cap, path, (x0, y0, x1, y1) in [
        ("Flow 3-View Shell Orthographic", flow_sh, (28, 465, 1180, 825)),
        ("Flow Top-Down Layout Plan", flow_pl, (1210, 465, 1892, 825)),
    ]:
        draw.text((x0, y0 - 20), cap, fill=(60, 45, 45))
        im = Image.open(path).convert("RGB")
        im.thumbnail((x1 - x0, y1 - y0), Image.LANCZOS)
        canvas.paste(im, (x0 + ((x1 - x0) - im.width) // 2, y0 + ((y1 - y0) - im.height) // 2))

    # Bottom row: 3 closeups
    cw = 600
    for idx, (cap, path) in enumerate(close_pngs):
        x0 = 28 + idx * 628
        y0 = 865
        draw.text((x0, y0 - 20), f"Closeup {idx + 1}: {cap}", fill=(60, 45, 45))
        im = Image.open(path).convert("RGB")
        im.thumbnail((cw, 440), Image.LANCZOS)
        canvas.paste(im, (x0 + (cw - im.width) // 2, y0 + (440 - im.height) // 2))

    canvas.save(out_jpg, quality=92)
    print("Saved comparison:", out_jpg, flush=True)


def main():
    s1_close = [
        ("Counter & Shopkeeper & Wall Hats", (-0.1, -0.95, 1.45), (-2.15, 0.70, 0.90), 28.0),
        ("Cap Shelf & Bow Rack", (0.0, 0.40, 1.45), (0.0, 2.85, 0.85), 24.0),
        ("Bracelet Table & Sunglasses & Umbrellas", (0.15, -1.65, 1.45), (1.90, -0.35, 0.80), 26.0),
    ]
    e1, i1, c1 = render_shop(1, "01", s1_close)
    compose_comparison(
        "01", "TIEM 1: NO & NON — Concept vs Blender 5.3 Cycles GPU",
        os.path.join(CONCEPT_ORIG, "01-no-va-non-ngoai.png"),
        os.path.join(CONCEPT_ORIG, "01-no-va-non-trong.png"),
        e1, i1, c1,
        os.path.join(ANH_DIR, "so-sanh-01.jpg"),
    )

    s2_close = [
        ("Counter & Mechanic & Tool Board", (-0.25, -0.55, 1.45), (1.95, 1.45, 0.95), 26.0),
        ("Bike Rack & Wall Wheels & Helmets", (0.55, 0.15, 1.50), (-0.85, 3.15, 0.90), 24.0),
        ("Repair Bench & Orange Stand & Pumps", (0.35, -2.05, 1.40), (-1.45, -0.35, 0.75), 24.0),
    ]
    e2, i2, c2 = render_shop(2, "02", s2_close)
    compose_comparison(
        "02", "TIEM 2: BANH XE VANG — Concept vs Blender 5.3 Cycles GPU",
        os.path.join(CONCEPT_ORIG, "02-banh-xe-vang-ngoai.png"),
        os.path.join(CONCEPT_ORIG, "02-banh-xe-vang-trong.png"),
        e2, i2, c2,
        os.path.join(ANH_DIR, "so-sanh-02.jpg"),
    )


if __name__ == "__main__":
    main()
