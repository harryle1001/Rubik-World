"""Bike 10: Xe penny-farthing — huge 24-spoke front wheel + curved S-backbone + direct-drive crank."""
import os
import sys
import math
from mathutils import Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

import bike_common as bc
import bike_preview_mats as pm

BIKE_ID = "10"


def build():
    anc = bc.load_anchors(BIKE_ID)
    w0 = bc.to_bl(anc["banh"][0]["tam"])   # huge front (0, -0.25, 0.78)
    w1 = bc.to_bl(anc["banh"][1]["tam"])   # small rear (0, +0.75, 0.20)
    r0 = anc["banh"][0]["r"]               # 0.78
    r1 = anc["banh"][1]["r"]               # 0.20
    crank_c = bc.to_bl(anc["dui_dia"])     # (0, -0.25, 0.78) == w0
    yen = bc.to_bl(anc["yen"])             # (0, -0.12, 1.66)
    truc = bc.to_bl(anc["truc_lai"])       # (0, -0.35, 1.84)
    grip_l = bc.to_bl(anc["tay_nam"][0])   # (+0.252, -0.35, 1.84)
    grip_r = bc.to_bl(anc["tay_nam"][1])   # (-0.252, -0.35, 1.84)
    stand_a = bc.to_bl(anc["chan_chong"])  # (0.07, -0.13, 0.74)

    objs = {}

    # ── 1. FRAME ──────────────────────────────────────────────────────────
    mb = pm.MatBmesh()
    m_dark = mb.mat("pf_dark", "#2a2730", 0.40, 0.35)
    m_brass = mb.mat("pf_brass", "#c79a44", 0.26, 0.85)
    m_brown = mb.mat("pf_brown", "#7b4b2a", 0.55)
    m_chrome = mb.mat("pf_chrome", "#c8cad0", 0.25, 0.85)

    # Tall front fork from crown above huge front wheel (z = 1.63) down to w0 (z = 0.78)
    crown = Vector((0.0, -0.265, 1.62))
    head_top = Vector((0.0, -0.285, 1.73))
    mb.run(m_dark, bc.add_tube, crown, head_top, 0.022, 0.020, seg=8)
    for s in (-1, 1):
        mb.run(m_dark, bc.add_tube, crown + Vector((s * 0.056, 0.0, 0.0)), w0 + Vector((s * 0.056, 0.0, 0.0)), 0.017, 0.013, seg=8)
    mb.run(m_dark, bc.add_box, crown, (0.132, 0.036, 0.028))

    # Spoon mudguard / brake shoe over top of huge wheel
    mb.run(m_chrome, bc.add_fender_arc, w0, r0 + 0.022, 0.042, -0.26, 0.22, seg=6, stays=False)

    # Curved S-arc vintage backbone sweeping from head_top -> under saddle -> down to rear axle w1
    spine_pts = [
        crown + Vector((0.0, 0.01, 0.03)),
        Vector((0.0, -0.16, 1.59)),
        Vector((0.0, 0.08, 1.54)),
        Vector((0.0, 0.34, 1.38)),
        Vector((0.0, 0.52, 1.05)),
        Vector((0.0, 0.61, 0.65)),
        Vector((0.0, 0.68, 0.36)),
        w1 + Vector((0.0, -0.02, 0.02)),
    ]
    mb.run(m_dark, bc.add_spline_tube, spine_pts, 0.020, steps_per_seg=4, seg=8)
    # Brass pinstripe parallel along spine
    mb.run(m_brass, bc.add_spline_tube, [p + Vector((0.0, 0.0, 0.014)) for p in spine_pts[:-1]], 0.006, steps_per_seg=4, seg=4)
    # Small mounting bracket from +X fork leg to kickstand anchor
    mb.run(m_dark, bc.add_tube, Vector((0.056, -0.25, 0.78)), stand_a, 0.011, 0.011, seg=6)

    # Rear fork around small wheel w1 + mounting step peg
    for s in (-1, 1):
        mb.run(m_dark, bc.add_tube, Vector((s * 0.022, 0.68, 0.36)), w1 + Vector((s * 0.048, 0.0, 0.0)), 0.012, 0.010, seg=6)
    mb.run(m_chrome, bc.add_tube, Vector((0.0, 0.64, 0.50)), Vector((0.0, 0.72, 0.50)), 0.010, 0.010, seg=6)
    mb.run(m_chrome, bc.add_box, Vector((0.0, 0.72, 0.50)), (0.046, 0.024, 0.012))

    # Leaf spring + vintage brown leather saddle (top at yen.z = 1.66)
    mb.run(m_chrome, bc.add_spline_tube, [
        Vector((0.0, -0.22, 1.61)),
        Vector((0.0, -0.10, 1.62)),
        Vector((0.0, 0.04, 1.55)),
    ], 0.009, steps_per_seg=3, seg=6)
    mb.run(m_brown, pm.add_contoured_saddle, yen, style="cruiser", sprung=False, width=0.165, length=0.25)

    # Brass bell behind head tube on backbone
    mb.run(m_brass, pm.add_bell, Vector((0.0, -0.20, 1.635)), r=0.024)

    objs["frame"] = mb.to_object("frame")

    # ── 2. STEER ──────────────────────────────────────────────────────────
    mb_s = pm.MatBmesh()
    ms_dark = mb_s.mat("pf_dark", "#2a2730", 0.40, 0.35)
    ms_brown = mb_s.mat("pf_brown", "#7b4b2a", 0.55)
    ms_chrome = mb_s.mat("pf_chrome", "#c8cad0", 0.25, 0.85)

    mb_s.run(ms_dark, bc.add_tube, head_top, Vector((0.0, truc.y + 0.02, truc.z - 0.01)), 0.016, 0.015, seg=8)
    mb_s.run(ms_dark, bc.add_tube, Vector((0.0, truc.y + 0.02, truc.z - 0.01)), Vector((0.0, truc.y - 0.03, truc.z)), 0.015, 0.015, seg=6)
    # Vintage moustache handlebar sweeping gently back to exact grip_l / grip_r
    mb_s.run(ms_chrome, bc.add_spline_tube, [
        grip_r,
        Vector((-0.15, truc.y - 0.02, truc.z + 0.01)),
        Vector((0.0, truc.y - 0.03, truc.z)),
        Vector((0.15, truc.y - 0.02, truc.z + 0.01)),
        grip_l,
    ], 0.011, steps_per_seg=3, seg=8)
    for s, gp in ((1, grip_l), (-1, grip_r)):
        gdir = Vector((s * 0.82, 0.56, 0.0)).normalized()
        mb_s.run(ms_brown, pm.add_handlebar_grip, gp, gdir, length=0.105, r=0.017)
        mb_s.run(ms_chrome, pm.add_brake_lever, gp - gdir * 0.065 + Vector((0.0, -0.016, -0.014)),
                 Vector((0.0, -1.0, -0.2)), Vector((s * 0.65, -0.35, -0.25)))

    objs["steer"] = mb_s.to_object("steer")

    # ── 3. WHEELS (huge 24-spoke front + small 12-spoke rear) ─────────────
    for nm, wc, rr, tire_r, n_sp, seg_m in (
        ("wheel0", w0, r0, 0.028, 24, 32),
        ("wheel1", w1, r1, 0.022, 12, 18),
    ):
        mb_w = pm.MatBmesh()
        mw_tire = mb_w.mat("pf_tire", "#29272d", 0.85)
        mw_rim = mb_w.mat("pf_dark", "#2a2730", 0.40, 0.35)
        mw_spoke = mb_w.mat("pf_chrome", "#c8cad0", 0.25, 0.85)

        R_center = rr - tire_r
        R_rim = R_center - tire_r * 0.65
        hub_w = 0.088

        mb_w.run(mw_tire, bc.add_torus_yz, wc, R_center, tire_r, seg_maj=seg_m, seg_min=6, sx=1.0)
        mb_w.run(mw_rim, bc.add_torus_yz, wc, R_rim, 0.012, seg_maj=seg_m, seg_min=4, sx=1.1)
        mb_w.run(mw_spoke, bc.add_disc, wc, 0.026, hub_w, axis="X", seg=8)
        for s in (-1, 1):
            mb_w.run(mw_spoke, bc.add_disc, wc + Vector((s * hub_w * 0.44, 0.0, 0.0)), 0.042, 0.008, axis="X", seg=8)
        for i in range(n_sp):
            a = 2.0 * math.pi * i / n_sp
            side = 1 if (i % 2 == 0) else -1
            a0 = a + side * 0.16
            p0 = wc + Vector((side * hub_w * 0.44, math.sin(a0) * 0.038, math.cos(a0) * 0.038))
            p1 = wc + Vector((0.0, math.sin(a) * R_rim, math.cos(a) * R_rim))
            mb_w.run(mw_spoke, bc.add_tube, p0, p1, 0.0046, 0.0046, seg=4, cap=False)

        objs[nm] = mb_w.to_object(nm)

    # ── 4. CRANK (direct-drive on front axle, arms outside fork blades) ───
    mb_c = pm.MatBmesh()
    mc_chrome = mb_c.mat("pf_chrome", "#c8cad0", 0.25, 0.85)
    mc_dark = mb_c.mat("pf_dark", "#2a2730", 0.45, 0.35)
    mb_c.run(mc_chrome, bc.add_disc, crank_c, 0.028, 0.16, axis="X", seg=8)
    for side, ang in ((1, 0.0), (-1, math.pi)):
        dx = side * 0.082
        p_hub = crank_c + Vector((dx, 0.0, 0.0))
        dy = -math.cos(ang) * 0.165
        dz = math.sin(ang) * 0.165
        p_end = crank_c + Vector((dx, dy, dz))
        mb_c.run(mc_chrome, bc.add_tube, p_hub, p_end, 0.015, 0.012, seg=6)
        px = side * (0.082 + 0.092 * 0.68)
        mb_c.run(mc_chrome, bc.add_tube, p_end, crank_c + Vector((px, dy, dz)), 0.008, 0.008, seg=4)
        mb_c.run(mc_dark, bc.add_box, crank_c + Vector((px, dy, dz)), (0.092, 0.080, 0.024))
    objs["crank"] = mb_c.to_object("crank")

    # ── 5. STAND ──────────────────────────────────────────────────────────
    mb_st = pm.MatBmesh()
    mst_dark = mb_st.mat("pf_dark", "#2a2730", 0.45, 0.35)
    mb_st.run(mst_dark, bc.add_kickstand, stand_a, foot_y_off=0.08, foot_x_off=0.14)
    objs["stand"] = mb_st.to_object("stand")

    return anc, objs


if __name__ == "__main__":
    bc.clear_scene()
    anc, objs = build()
    errs = bc.verify_anchors(BIKE_ID, objs)
    tris = bc.count_tris(list(objs.values()))
    print(f"Bike {BIKE_ID}: tris={tris}, anchor_errs={errs}")
