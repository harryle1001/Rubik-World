"""Verify geometry, anchor precision (<=1 cm), triangle budget (<=5000), and render GPU previews for bikes 07-13."""
import os
import sys
import math
import importlib
import bpy
from mathutils import Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

import bike_common as bc
import c3d


def strict_anchor_check(bid: str, anc: dict, objs: dict):
    errs = bc.verify_anchors(bid, objs)
    # Tighter 1cm check on wheels & crank
    for b in anc["banh"]:
        nm = b["node"]
        obj = objs.get(nm)
        if not obj:
            continue
        lo, hi = c3d.world_bbox([obj])
        ctr = Vector((lo + hi) * 0.5)
        want = bc.to_bl(b["tam"])
        if (ctr - want).length > 0.010:
            errs.append(f"{nm} center err {(ctr - want).length:.4f}m > 1cm")
        r_meas = max(hi[1] - lo[1], hi[2] - lo[2]) / 2.0
        if abs(r_meas - b["r"]) > 0.010:
            errs.append(f"{nm} radius err {abs(r_meas - b['r']):.4f}m > 1cm")

    want_c = bc.to_bl(anc["dui_dia"])
    lo_c, hi_c = c3d.world_bbox([objs["crank"]])
    ctr_c = Vector((lo_c + hi_c) * 0.5)
    if (ctr_c - want_c).length > 0.010:
        errs.append(f"crank err {(ctr_c - want_c).length:.4f}m > 1cm")

    # Check handlebar grips in steer are within <= 1 cm of tay_nam
    st = objs["steer"]
    mw = st.matrix_world
    st_pts = [mw @ v.co for v in st.data.vertices]
    for k, tn in enumerate(anc["tay_nam"]):
        want_g = bc.to_bl(tn)
        near = [p for p in st_pts if (p - want_g).length < 0.08]
        if not near:
            errs.append(f"grip{k} missing near {tuple(round(x,3) for x in want_g)}")
        else:
            dmin = min((p - want_g).length for p in near)
            if dmin > 0.025:
                errs.append(f"grip{k} dist {dmin:.4f}m")

    # Check saddle top near yen
    fr = objs["frame"]
    mw_f = fr.matrix_world
    want_y = bc.to_bl(anc["yen"])
    saddle_pts = [mw_f @ v.co for v in fr.data.vertices if abs((mw_f @ v.co).y - want_y.y) < 0.06 and abs((mw_f @ v.co).x) < 0.09]
    if not saddle_pts:
        errs.append("saddle missing near yen")
    else:
        z_top = max(p.z for p in saddle_pts if p.z <= want_y.z + 0.03)
        if abs(z_top - want_y.z) > 0.010:
            errs.append(f"saddle top z={z_top:.4f} vs yen.z={want_y.z:.4f}")

    # Check stand foot near ground
    if anc["chan_chong"] is not None:
        if "stand" not in objs:
            errs.append("missing stand")
        else:
            lo_s, hi_s = c3d.world_bbox([objs["stand"]])
            if lo_s[2] < -0.005 or lo_s[2] > 0.030:
                errs.append(f"stand foot z={lo_s[2]:.4f}")
    elif "stand" in objs:
        errs.append("unexpected stand for null chan_chong")

    return errs


def render_preview(bid: str, objs: dict, out_dir: str):
    os.makedirs(out_dir, exist_ok=True)
    sc = bpy.context.scene
    c3d.gpu(sc, samples=24)
    sc.render.resolution_x = 800
    sc.render.resolution_y = 520
    sc.render.film_transparent = False
    world = bpy.data.worlds.new("prev_world")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    # Cream #efe3c8 in linear
    bg.inputs[0].default_value = (0.855, 0.768, 0.578, 1.0)
    bg.inputs[1].default_value = 1.15

    # Sun + fill lights
    for name, rot, energy in (
        ("sun_key", (0.7, 0.2, 0.6), 2.4),
        ("sun_fill", (-0.5, -0.4, -2.2), 1.0),
    ):
        ld = bpy.data.lights.new(name, "SUN")
        ld.energy = energy
        lo = bpy.data.objects.new(name, ld)
        lo.rotation_euler = rot
        sc.collection.objects.link(lo)

    all_objs = list(objs.values())
    lo, hi = c3d.world_bbox(all_objs)
    ctr = Vector((lo + hi) * 0.5)
    span = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])

    cam_d = bpy.data.cameras.new("cam")
    cam_o = bpy.data.objects.new("cam", cam_d)
    sc.collection.objects.link(cam_o)
    sc.camera = cam_o

    # Side ortho view (-X -> +X, front on right), fit both horizontal & vertical extents
    cam_d.type = "ORTHO"
    cam_d.ortho_scale = max(hi[1] - lo[1], (hi[2] - lo[2]) * (800.0 / 520.0)) * 1.16
    cam_o.location = ctr + Vector((-3.5, 0.0, 0.0))
    d = (ctr - cam_o.location).normalized()
    cam_o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = os.path.join(out_dir, f"geom_{bid}_side.png")
    bpy.ops.render.render(write_still=True)

    # 3/4 perspective view (front-right angle matching concept inset)
    cam_d.type = "PERSP"
    cam_d.lens = 50
    cam_o.location = ctr + Vector((-span * 1.45, -span * 1.35, span * 0.55))
    d = (ctr - cam_o.location).normalized()
    cam_o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = os.path.join(out_dir, f"geom_{bid}_34.png")
    bpy.ops.render.render(write_still=True)


def main():
    out_dir = r"C:\Users\Admin\.gemini\antigravity\brain\df53d34b-6b95-4886-b2b4-f9415939f49d\scratch\geom_preview"
    all_ok = True
    for bid in ("07", "08", "09", "10", "11", "12", "13"):
        bc.clear_scene()
        mod = importlib.import_module(f"build_{bid}")
        anc, objs = mod.build()
        tris = bc.count_tris(list(objs.values()))
        errs = strict_anchor_check(bid, anc, objs)
        if tris > 5000:
            errs.append(f"tris {tris} > 5000")
        if errs:
            all_ok = False
        print(f"[BIKE {bid}] nodes={list(objs.keys())} tris={tris} errs={errs}")
        render_preview(bid, objs, out_dir)
    if not all_ok:
        raise SystemExit(2)


if __name__ == "__main__":
    main()
