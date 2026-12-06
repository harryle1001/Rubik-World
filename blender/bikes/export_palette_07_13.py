"""Bản vỏ tạm (chưa có ảnh Flow 3 góc): dựng xe 07-13, gom mọi vật liệu màu phẳng vào 1 atlas bảng màu
(màu + ảnh metallicRoughness), 1 vật liệu/xe, xuất GLB Draco và render Cycles GPU (ngang + 3/4) để so concept.
Khi có ảnh Flow → chạy pipeline_07_13.py (chiếu + nướng concept) ghi đè GLB.

Chạy (qua hàng GPU):
  node "E:/CLAUDE CODE/scripts/gpu-chay.mjs" --card 1080 --vram 2 --ten xe0713 -- \
    E:/Apps/Blender-5.3/blender.exe -b --factory-startup --python blender/bikes/export_palette_07_13.py -- --out <thư-mục-ảnh> [--only 07,08]
"""
import os
import sys
import json
import math
import importlib
import bpy
from mathutils import Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

import bike_common as bc  # noqa: E402
import c3d  # noqa: E402
from verify_07_13 import strict_anchor_check  # noqa: E402

CELL = 8          # px mỗi ô màu
GRID = 16         # 16×16 ô → ảnh 128 px (màu phẳng, không cần to hơn)


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    kv, i = {}, 0
    while i < len(argv):
        if argv[i].startswith("--") and i + 1 < len(argv):
            kv[argv[i][2:]] = argv[i + 1]; i += 2
        else:
            i += 1
    return kv


def mat_props(m):
    b = m.node_tree.nodes.get("Principled BSDF") if m and m.use_nodes else None
    if not b:
        return (0.8, 0.8, 0.8), 0.6, 0.0
    c = tuple(b.inputs["Base Color"].default_value)[:3]
    return c, float(b.inputs["Roughness"].default_value), float(b.inputs["Metallic"].default_value)


def lin2srgb(c):
    return c * 12.92 if c <= 0.0031308 else 1.055 * (c ** (1 / 2.4)) - 0.055


def palette_atlas(bid, parts):
    """Gom vật liệu → 2 ảnh (màu sRGB + metallicRoughness tuyến tính), UV mỗi mặt về giữa ô màu của nó."""
    names = []
    for o in parts:
        for m in o.data.materials:
            if m and m.name not in names:
                names.append(m.name)
    if len(names) > GRID * GRID:
        raise RuntimeError(f"{bid}: {len(names)} vật liệu > {GRID * GRID}")
    size = CELL * GRID
    col = [0.0] * (size * size * 4)
    mr = [0.0] * (size * size * 4)
    cell_uv = {}
    for k, nm in enumerate(names):
        c, rough, metal = mat_props(bpy.data.materials[nm])
        cx, cy = k % GRID, k // GRID
        cell_uv[nm] = ((cx + 0.5) / GRID, (cy + 0.5) / GRID)
        for y in range(cy * CELL, cy * CELL + CELL):
            for x in range(cx * CELL, cx * CELL + CELL):
                i = (y * size + x) * 4
                # ảnh màu lưu non-color → ghi thẳng giá trị sRGB như file PNG
                col[i:i + 4] = [lin2srgb(c[0]), lin2srgb(c[1]), lin2srgb(c[2]), 1.0]
                mr[i:i + 4] = [1.0, rough, metal, 1.0]
    img = bpy.data.images.new(f"bike{bid}_col", size, size, alpha=False)
    img.colorspace_settings.name = "sRGB"
    img.pixels = col
    img_mr = bpy.data.images.new(f"bike{bid}_mr", size, size, alpha=False)
    img_mr.colorspace_settings.name = "Non-Color"
    img_mr.pixels = mr
    for im in (img, img_mr):
        im.filepath_raw = os.path.join(bpy.app.tempdir, im.name + ".png")
        im.file_format = "PNG"
        im.save()
        im.pack()

    mat = bpy.data.materials.new(f"bike{bid}")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    t_col = nt.nodes.new("ShaderNodeTexImage"); t_col.image = img; t_col.interpolation = "Closest"
    t_mr = nt.nodes.new("ShaderNodeTexImage"); t_mr.image = img_mr; t_mr.interpolation = "Closest"
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(t_col.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(t_mr.outputs["Color"], sep.inputs[0])
    nt.links.new(sep.outputs[1], bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs[2], bsdf.inputs["Metallic"])

    for o in parts:
        me = o.data
        slot_names = [m.name if m else None for m in me.materials]
        uv = me.uv_layers.new(name="UVMap")
        me.uv_layers.active = uv
        for p in me.polygons:
            nm = slot_names[p.material_index] if p.material_index < len(slot_names) else None
            u, v = cell_uv.get(nm, (0.5 / GRID, 0.5 / GRID))
            for li in p.loop_indices:
                uv.data[li].uv = (u, v)
        for other in [l.name for l in me.uv_layers if l.name != "UVMap"]:
            me.uv_layers.remove(me.uv_layers[other])
        me.materials.clear()
        me.materials.append(mat)
    return len(names)


def export_glb(parts, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_yup=True,
        export_image_format="AUTO", export_apply=True,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14, export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
    )
    return round(os.path.getsize(path) / 1024, 1)


def render_views(bid, parts, out_dir):
    sc = bpy.context.scene
    gpu = c3d.gpu(sc, samples=96)
    sc.render.resolution_x, sc.render.resolution_y = 1000, 650
    sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.855, 0.768, 0.578, 1); bg.inputs[1].default_value = 1.0
    for nm, rot, e in (("key", (0.75, 0.15, 0.7), 3.2), ("fill", (-0.6, -0.35, -2.3), 1.1)):
        ld = bpy.data.lights.new(nm, "SUN"); ld.energy = e; ld.angle = 0.12
        lo = bpy.data.objects.new(nm, ld); lo.rotation_euler = rot; sc.collection.objects.link(lo)
    # nền đất nhận bóng
    bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, 0))
    gnd = bpy.context.active_object
    gm = bpy.data.materials.new("gnd"); gm.use_nodes = True
    gm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.80, 0.70, 0.50, 1)
    gnd.data.materials.append(gm)
    lo, hi = c3d.world_bbox(parts)
    ctr = Vector((lo + hi) * 0.5)
    span = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])
    cd = bpy.data.cameras.new("cam"); co = bpy.data.objects.new("cam", cd); sc.collection.objects.link(co); sc.camera = co
    outs = []
    # ngang, bên phải xe (bên xích, x âm), đầu xe bên phải ảnh như concept
    cd.type = "ORTHO"; cd.ortho_scale = max(hi[1] - lo[1], (hi[2] - lo[2]) * 1000 / 650) * 1.14
    co.location = ctr + Vector((-4.0, 0, 0)); co.rotation_euler = (ctr - co.location).to_track_quat("-Z", "Y").to_euler()
    f = os.path.join(out_dir, f"render-{bid}-ngang.png"); sc.render.filepath = f; bpy.ops.render.render(write_still=True); outs.append(f)
    cd.type = "PERSP"; cd.lens = 50
    co.location = ctr + Vector((-span * 1.45, -span * 1.35, span * 0.6)); co.rotation_euler = (ctr - co.location).to_track_quat("-Z", "Y").to_euler()
    f = os.path.join(out_dir, f"render-{bid}-34.png"); sc.render.filepath = f; bpy.ops.render.render(write_still=True); outs.append(f)
    return gpu, outs


def main():
    kv = parse_args()
    out_dir = kv.get("out") or os.path.join(bc.REPO_ROOT, "docs", "shots", "bike-skin")
    os.makedirs(out_dir, exist_ok=True)
    ids = [s for s in kv.get("only", "07,08,09,10,11,12,13").split(",") if s]
    rows = []
    for bid in ids:
        bc.clear_scene()
        mod = importlib.import_module(f"build_{bid}")
        anc, objs = mod.build()
        parts = list(objs.values())
        tris = bc.count_tris(parts)
        errs = strict_anchor_check(bid, anc, objs)
        nmat = palette_atlas(bid, parts)
        kb = export_glb(parts, os.path.join(bc.OUT_GLB_DIR, f"{bid}.glb"))
        gpu, shots = render_views(bid, parts, out_dir)
        row = {"id": bid, "nodes": list(objs.keys()), "tris": tris, "kb": kb, "mats": nmat, "errs": errs, "gpu": gpu}
        print("[XE]", json.dumps(row, ensure_ascii=False))
        rows.append(row)
    with open(os.path.join(out_dir, "export-07-13.json"), "w", encoding="utf8") as f:
        json.dump(rows, f, ensure_ascii=False, indent=1)
    if any(r["errs"] or r["tris"] > 5000 or r["kb"] > 300 for r in rows):
        raise SystemExit(2)


if __name__ == "__main__":
    main()
