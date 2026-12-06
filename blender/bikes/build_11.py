"""Bike 11: Xe kéo rickshaw — 3 wheels, ornate passenger cabin, 5-rib accordion canopy, NO stand."""
import os
import sys
import math
from mathutils import Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

import bike_common as bc
import bike_preview_mats as pm

BIKE_ID = "11"


def _add_canopy(mb, m_red, m_green, m_yellow, m_wood, ribs_yz, half_w=0.45):
    """Build smooth curved accordion canopy shell + inner green lining + scalloped valence + 5 radiating ribs."""
    # Canopy outer surface panels & inner green lining between consecutive ribs
    for i in range(len(ribs_yz) - 1):
        y0, z0 = ribs_yz[i]
        y1, z1 = ribs_yz[i + 1]
        # 5-point arch across X from -half_w to +half_w
        pts0 = [
            Vector((-half_w, y0, z0)),
            Vector((-half_w * 0.62, y0, z0 + 0.085)),
            Vector((0.0, y0, z0 + 0.115)),
            Vector((half_w * 0.62, y0, z0 + 0.085)),
            Vector((half_w, y0, z0)),
        ]
        pts1 = [
            Vector((-half_w, y1, z1)),
            Vector((-half_w * 0.62, y1, z1 + 0.085)),
            Vector((0.0, y1, z1 + 0.115)),
            Vector((half_w * 0.62, y1, z1 + 0.085)),
            Vector((half_w, y1, z1)),
        ]
        n0 = len(mb.bm.faces)
        v0 = [mb.bm.verts.new(p) for p in pts0]
        v1 = [mb.bm.verts.new(p) for p in pts1]
        for k in range(len(pts0) - 1):
            mb.bm.faces.new((v0[k], v0[k + 1], v1[k + 1], v1[k]))
        mb.paint_new(n0, m_red)

        # Inner lining offset slightly inward
        n1 = len(mb.bm.faces)
        vi0 = [mb.bm.verts.new(p + Vector((0, 0, -0.016))) for p in pts0]
        vi1 = [mb.bm.verts.new(p + Vector((0, 0, -0.016))) for p in pts1]
        for k in range(len(pts0) - 1):
            mb.bm.faces.new((vi0[k], vi1[k], vi1[k + 1], vi0[k + 1]))
        mb.paint_new(n1, m_green)

        # Decorative yellow/gold side valence trim hanging down from side arch edge
        for s in (-1, 1):
            p_a = Vector((s * half_w, y0, z0))
            p_b = Vector((s * half_w, y1, z1))
            mid = (p_a + p_b) * 0.5 - Vector((0, 0, 0.07))
            dy = y1 - y0
            dz = z1 - z0
            L = math.hypot(dy, dz)
            ang = math.atan2(dz, dy)
            mb.run(m_yellow, bc.add_box, mid, (0.018, L + 0.02, 0.14), euler=(ang, 0.0, 0.0))

    # Front curved valence band matching the exact 5-point arch of the leading rib
    yf, zf = ribs_yz[0]
    arch_top = [
        Vector((-half_w, yf - 0.008, zf)),
        Vector((-half_w * 0.62, yf - 0.008, zf + 0.085)),
        Vector((0.0, yf - 0.008, zf + 0.115)),
        Vector((half_w * 0.62, yf - 0.008, zf + 0.085)),
        Vector((half_w, yf - 0.008, zf)),
    ]
    n_val = len(mb.bm.faces)
    vt = [mb.bm.verts.new(p) for p in arch_top]
    vb = [mb.bm.verts.new(p - Vector((0, 0, 0.11))) for p in arch_top]
    for k in range(len(arch_top) - 1):
        mb.bm.faces.new((vb[k], vb[k + 1], vt[k + 1], vt[k]))
    mb.paint_new(n_val, m_yellow)

    # 5 radiating wooden ribs per side from pivot mount (x=±0.38, y=0.86, z=0.88) to canopy edges
    for y_r, z_r in ribs_yz:
        for s in (-1, 1):
            mb.run(m_wood, bc.add_tube,
                   Vector((s * 0.38, 0.86, 0.88)),
                   Vector((s * (half_w - 0.01), y_r, z_r)), 0.011, 0.010, seg=5)
    # Front and rear arch hoops
    for y_r, z_r in (ribs_yz[0], ribs_yz[-1]):
        mb.run(m_wood, bc.add_spline_tube, [
            Vector((-half_w, y_r, z_r)),
            Vector((-half_w * 0.62, y_r, z_r + 0.085)),
            Vector((0.0, y_r, z_r + 0.115)),
            Vector((half_w * 0.62, y_r, z_r + 0.085)),
            Vector((half_w, y_r, z_r)),
        ], 0.010, steps_per_seg=2, seg=5)


def build():
    anc = bc.load_anchors(BIKE_ID)
    w0 = bc.to_bl(anc["banh"][0]["tam"])   # front      (0, -0.65, 0.34)
    w1 = bc.to_bl(anc["banh"][1]["tam"])   # rear -X    (-0.50, +0.95, 0.34)
    w2 = bc.to_bl(anc["banh"][2]["tam"])   # rear +X    (+0.50, +0.95, 0.34)
    r0 = anc["banh"][0]["r"]               # 0.34
    r1 = anc["banh"][1]["r"]
    r2 = anc["banh"][2]["r"]
    crank_c = bc.to_bl(anc["dui_dia"])     # (0, -0.30, 0.34)
    yen = bc.to_bl(anc["yen"])             # (0, -0.05, 0.95)
    truc = bc.to_bl(anc["truc_lai"])       # (0, -0.50, 1.12)
    grip_l = bc.to_bl(anc["tay_nam"][0])   # (+0.252, -0.50, 1.12)
    grip_r = bc.to_bl(anc["tay_nam"][1])   # (-0.252, -0.50, 1.12)

    objs = {}

    # ── 1. FRAME (front cycle frame + rear rickshaw cabin + canopy + chain) ─
    mb = pm.MatBmesh()
    m_green = mb.mat("rk_green", "#2a573d", 0.42)
    m_brown = mb.mat("rk_brown", "#8a5a32", 0.55)
    m_wood = mb.mat("rk_wood", "#996c3d", 0.55)
    m_red = mb.mat("rk_red", "#c8382c", 0.45)
    m_yellow = mb.mat("rk_yellow", "#ebb52d", 0.42)
    m_orange = mb.mat("rk_orange", "#de7b2b", 0.45)
    m_cream = mb.mat("rk_cream", "#ebe3cf", 0.55)
    m_dark = mb.mat("rk_dark", "#252429", 0.52, 0.2)
    m_chrome = mb.mat("rk_chrome", "#c8cad0", 0.25, 0.85)
    m_chain = mb.mat("rk_chain", "#48454f", 0.4, 0.7)

    # Front bicycle diamond + fork
    st_top = Vector((0.0, -0.02, 0.82))
    ht_bot = Vector((0.0, -0.555, 0.73))
    ht_top = Vector((0.0, -0.515, 0.92))
    mb.run(m_green, bc.add_tube, crank_c, st_top, 0.021, 0.020, seg=8)
    mb.run(m_green, bc.add_tube, crank_c, ht_bot + Vector((0, 0, 0.02)), 0.023, 0.023, seg=8)
    mb.run(m_green, bc.add_tube, st_top - Vector((0, 0, 0.02)), ht_top - Vector((0, 0, 0.025)), 0.020, 0.020, seg=8)
    mb.run(m_green, bc.add_tube, ht_bot, ht_top, 0.025, 0.025, seg=10)
    for s in (-1, 1):
        mb.run(m_green, bc.add_spline_tube, [
            ht_bot + Vector((s * 0.052, 0.0, 0.01)),
            Vector((s * 0.054, -0.60, 0.54)),
            w0 + Vector((s * 0.052, 0.0, 0.0)),
        ], 0.015, steps_per_seg=3, seg=6)
    mb.run(m_green, bc.add_box, ht_bot + Vector((0, -0.005, 0.005)), (0.124, 0.032, 0.024))

    # Front brown fender + round headlamp with yellow lens + rider sprung saddle (top at yen.z = 0.95)
    mb.run(m_brown, bc.add_fender_arc, w0, r0 + 0.022, 0.068, -0.35, 1.45, seg=10, stays=True, axle=w0, stay_x=0.054)
    mb.run(m_dark, pm.add_lamp, Vector((0.0, -0.59, 0.88)), direction=(0.0, -1.0, -0.08), r=0.038, length=0.055)
    mb.run(m_yellow, bc.add_disc, Vector((0.0, -0.618, 0.876)), 0.034, 0.010, axis="Y", seg=10)
    mb.run(m_chrome, bc.add_tube, st_top, yen - Vector((0, 0, 0.030)), 0.014, 0.014, seg=8)
    mb.run(m_dark, pm.add_contoured_saddle, yen, style="cruiser", sprung=True, width=0.165, length=0.25)

    # Frame struts connecting bicycle to rear axle & passenger cabin
    rear_ax_c = Vector((0.0, w1.y, w1.z))
    mb.run(m_brown, bc.add_tube, Vector((-0.44, w1.y, w1.z)), Vector((0.44, w1.y, w1.z)), 0.016, 0.016, seg=8)
    for s in (-1, 1):
        mb.run(m_brown, bc.add_tube, crank_c + Vector((s * 0.03, 0.0, 0.0)), Vector((s * 0.34, 0.42, 0.44)), 0.016, 0.015, seg=6)
        mb.run(m_brown, bc.add_tube, st_top + Vector((s * 0.02, 0.0, -0.02)), Vector((s * 0.36, 0.46, 0.54)), 0.014, 0.014, seg=6)
        mb.run(m_brown, bc.add_tube, crank_c + Vector((s * 0.03, 0.0, 0.0)), Vector((s * 0.38, w1.y, w1.z)), 0.015, 0.014, seg=6)
        # Rear mudguards over wheel1 (-0.50) and wheel2 (+0.50)
        wc_s = w1 if s < 0 else w2
        mb.run(m_brown, bc.add_fender_arc, wc_s, r1 + 0.024, 0.072, -1.10, 1.35, seg=10, stays=True, axle=wc_s, stay_x=0.056)

    # Ornate passenger cabin (clean aligned footboard + apron + side panels + backrest + red cushions)
    mb.run(m_cream, bc.add_box, Vector((0.0, 0.56, 0.45)), (0.74, 0.42, 0.035))
    mb.run(m_orange, bc.add_box, Vector((0.0, 0.34, 0.50)), (0.74, 0.04, 0.12), euler=(-0.32, 0.0, 0.0))
    # Cabin seat base + backrest box
    mb.run(m_orange, bc.add_box, Vector((0.0, 0.96, 0.58)), (0.78, 0.44, 0.14))
    mb.run(m_green, bc.add_box, Vector((0.0, 1.19, 0.86)), (0.78, 0.06, 0.48), euler=(-0.12, 0.0, 0.0))
    # Red cushioned seat + backrest
    mb.run(m_red, bc.add_box, Vector((0.0, 0.94, 0.67)), (0.70, 0.40, 0.09))
    mb.run(m_red, bc.add_box, Vector((0.0, 1.15, 0.88)), (0.70, 0.07, 0.40), euler=(-0.12, 0.0, 0.0))
    # Decorated side walls + lower side aprons + wooden armrests
    for s in (-1, 1):
        mb.run(m_green, bc.add_box, Vector((s * 0.38, 0.94, 0.73)), (0.042, 0.46, 0.30))
        mb.run(m_orange, bc.add_box, Vector((s * 0.38, 0.54, 0.52)), (0.040, 0.36, 0.13), euler=(0.20, 0.0, 0.0))
        mb.run(m_wood, bc.add_box, Vector((s * 0.38, 0.92, 0.89)), (0.054, 0.46, 0.038))

    # Folding 5-rib accordion canopy (y=0.45 forward to y=1.30 rear, z=1.50..1.72)
    ribs_yz = [(0.45, 1.54), (0.64, 1.66), (0.86, 1.71), (1.09, 1.66), (1.30, 1.52)]
    _add_canopy(mb, m_red, m_green, m_yellow, m_wood, ribs_yz, half_w=0.45)

    # Rear axle sprocket + drive chain (-X right side)
    mb.run(m_chrome, bc.add_disc, rear_ax_c + Vector((-0.060, 0.0, 0.0)), 0.048, 0.012, axis="X", seg=10)
    mb.run(m_chain, bc.add_chain, crank_c, 0.090, rear_ax_c, 0.046, xs=-0.060)

    objs["frame"] = mb.to_object("frame")

    # ── 2. STEER ──────────────────────────────────────────────────────────
    mb_s = pm.MatBmesh()
    ms_chrome = mb_s.mat("rk_chrome", "#c8cad0", 0.25, 0.85)
    ms_dark = mb_s.mat("rk_dark", "#252429", 0.52, 0.2)
    ms_gold = mb_s.mat("rk_gold", "#e3be3f", 0.28, 0.6)

    stem_b = Vector((0.0, ht_top.y + 0.005, ht_top.z + 0.01))
    stem_t = Vector((0.0, truc.y - 0.035, truc.z - 0.01))
    mb_s.run(ms_chrome, bc.add_tube, stem_b, stem_t, 0.015, 0.015, seg=8)
    mb_s.run(ms_chrome, bc.add_tube, stem_t, Vector((0.0, truc.y - 0.055, truc.z)), 0.015, 0.015, seg=6)
    mb_s.run(ms_chrome, bc.add_spline_tube, [
        grip_r,
        Vector((-0.17, truc.y - 0.045, truc.z)),
        Vector((0.0, truc.y - 0.055, truc.z)),
        Vector((0.17, truc.y - 0.045, truc.z)),
        grip_l,
    ], 0.012, steps_per_seg=3, seg=8)
    for s, gp in ((1, grip_l), (-1, grip_r)):
        gdir = Vector((s * 0.72, 0.68, 0.0)).normalized()
        mb_s.run(ms_dark, pm.add_handlebar_grip, gp, gdir, length=0.105, r=0.018)
        mb_s.run(ms_chrome, pm.add_brake_lever, gp - gdir * 0.065 + Vector((0.0, -0.018, -0.014)),
                 Vector((0.0, -1.0, -0.2)), Vector((s * 0.65, -0.4, -0.2)))
    mb_s.run(ms_gold, pm.add_bell, Vector((0.12, truc.y - 0.045, truc.z + 0.025)), r=0.024)
    objs["steer"] = mb_s.to_object("steer")

    # ── 3. WHEELS (3 spoked wheels: wheel0 front, wheel1/wheel2 rear) ─────
    for nm, wc, rr in (("wheel0", w0, r0), ("wheel1", w1, r1), ("wheel2", w2, r2)):
        mb_w = pm.MatBmesh()
        mw_tire = mb_w.mat("rk_tire", "#29272d", 0.85)
        mw_rim = mb_w.mat("rk_chrome", "#c8cad0", 0.25, 0.85)
        tire_r = 0.032
        R_center = rr - tire_r
        R_rim = R_center - tire_r * 0.68
        hub_w = 0.086
        mb_w.run(mw_tire, bc.add_torus_yz, wc, R_center, tire_r, seg_maj=20, seg_min=6, sx=1.02)
        mb_w.run(mw_rim, bc.add_torus_yz, wc, R_rim, 0.013, seg_maj=20, seg_min=4, sx=1.12)
        mb_w.run(mw_rim, bc.add_disc, wc, 0.024, hub_w, axis="X", seg=8)
        for s in (-1, 1):
            mb_w.run(mw_rim, bc.add_disc, wc + Vector((s * hub_w * 0.44, 0.0, 0.0)), 0.036, 0.008, axis="X", seg=8)
        for i in range(14):
            a = 2.0 * math.pi * i / 14
            side = 1 if (i % 2 == 0) else -1
            a0 = a + side * 0.24
            p0 = wc + Vector((side * hub_w * 0.44, math.sin(a0) * 0.034, math.cos(a0) * 0.034))
            p1 = wc + Vector((0.0, math.sin(a) * R_rim, math.cos(a) * R_rim))
            mb_w.run(mw_rim, bc.add_tube, p0, p1, 0.0038, 0.0038, seg=3, cap=False)
        objs[nm] = mb_w.to_object(nm)

    # ── 4. CRANK ──────────────────────────────────────────────────────────
    mb_c = pm.MatBmesh()
    mc_chrome = mb_c.mat("rk_chrome", "#c8cad0", 0.25, 0.85)
    mc_dark = mb_c.mat("rk_dark", "#252429", 0.52, 0.2)
    mb_c.run(mc_chrome, bc.add_disc, crank_c + Vector((-0.058, 0.0, 0.0)), 0.092, 0.010, axis="X", seg=12)
    mb_c.run(mc_chrome, bc.add_disc, crank_c, 0.025, 0.15, axis="X", seg=8)
    for side, ang in ((1, 0.0), (-1, math.pi)):
        dx = side * 0.075
        p_hub = crank_c + Vector((dx, 0.0, 0.0))
        dy = -math.cos(ang) * 0.165
        dz = math.sin(ang) * 0.165
        p_end = crank_c + Vector((dx, dy, dz))
        mb_c.run(mc_chrome, bc.add_tube, p_hub, p_end, 0.015, 0.012, seg=6)
        px = side * (0.075 + 0.092 * 0.68)
        mb_c.run(mc_chrome, bc.add_tube, p_end, crank_c + Vector((px, dy, dz)), 0.008, 0.008, seg=4)
        mb_c.run(mc_dark, bc.add_box, crank_c + Vector((px, dy, dz)), (0.092, 0.080, 0.022))
    objs["crank"] = mb_c.to_object("crank")

    # NO stand node for rickshaw (chan_chong: null)
    return anc, objs


if __name__ == "__main__":
    bc.clear_scene()
    anc, objs = build()
    errs = bc.verify_anchors(BIKE_ID, objs)
    tris = bc.count_tris(list(objs.values()))
    print(f"Bike {BIKE_ID}: tris={tris}, anchor_errs={errs}")
