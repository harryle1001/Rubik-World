"""Bike 09: Xe đạp đôi tandem — 2 saddles, stoker handlebar + 2nd crankset in frame, front crank in crank node."""
import os
import sys
import math
from mathutils import Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

import bike_common as bc
import bike_preview_mats as pm

BIKE_ID = "09"


def build():
    anc = bc.load_anchors(BIKE_ID)
    w0 = bc.to_bl(anc["banh"][0]["tam"])   # front (0, -0.70, 0.34)
    w1 = bc.to_bl(anc["banh"][1]["tam"])   # rear  (0, +1.05, 0.34)
    r0 = anc["banh"][0]["r"]               # 0.34
    r1 = anc["banh"][1]["r"]               # 0.34
    crank_c = bc.to_bl(anc["dui_dia"])     # front BB (0, -0.28, 0.34)
    yen = bc.to_bl(anc["yen"])             # front saddle (0, 0.0, 0.86)
    truc = bc.to_bl(anc["truc_lai"])       # (0, -0.55, 1.04)
    grip_l = bc.to_bl(anc["tay_nam"][0])   # (+0.252, -0.55, 1.04)
    grip_r = bc.to_bl(anc["tay_nam"][1])   # (-0.252, -0.55, 1.04)
    stand_a = bc.to_bl(anc["chan_chong"])  # (0.07, -0.16, 0.30)

    objs = {}

    # ── 1. FRAME ──────────────────────────────────────────────────────────
    mb = pm.MatBmesh()
    m_green = mb.mat("tan_green", "#3c7c63", 0.38)
    m_brown = mb.mat("tan_brown", "#7b4a2b", 0.55)
    m_chrome = mb.mat("tan_chrome", "#d0d2d8", 0.22, 0.88)
    m_dark = mb.mat("tan_dark", "#242228", 0.52, 0.2)
    m_gold = mb.mat("tan_gold", "#e3be3f", 0.30, 0.5)
    m_red = mb.mat("tan_red", "#d4382c", 0.40)
    m_chain = mb.mat("tan_chain", "#48454f", 0.4, 0.7)

    # Front & rear seat clusters + rear BB
    st1 = Vector((0.0, 0.06, 0.73))        # front seatpost clamp
    st2 = Vector((0.0, 0.58, 0.73))        # rear seatpost clamp
    bb2 = Vector((0.0, 0.46, 0.34))        # stoker bottom bracket
    yen2 = Vector((0.0, 0.66, 0.86))       # stoker saddle top
    ht_bot = Vector((0.0, -0.585, 0.72))
    ht_top = Vector((0.0, -0.545, 0.89))

    # Main tandem frame tubes (concept 09: double top/bottom + diagonal lateral tube!)
    mb.run(m_green, bc.add_tube, crank_c, st1, 0.021, 0.020, seg=8)
    mb.run(m_green, bc.add_tube, bb2, st2, 0.021, 0.020, seg=8)
    mb.run(m_green, bc.add_tube, crank_c, bb2, 0.023, 0.023, seg=8)         # keel tube
    mb.run(m_green, bc.add_tube, crank_c, ht_bot + Vector((0, 0, 0.02)), 0.023, 0.023, seg=8)
    mb.run(m_green, bc.add_tube, st1, ht_top - Vector((0, 0, 0.02)), 0.021, 0.021, seg=8)
    mb.run(m_green, bc.add_tube, st2, st1, 0.021, 0.021, seg=8)
    mb.run(m_green, bc.add_tube, bb2, ht_top - Vector((0, 0, 0.03)), 0.020, 0.020, seg=8)  # diagonal marathon tube!
    mb.run(m_green, bc.add_tube, ht_bot, ht_top, 0.025, 0.025, seg=10)

    # Front fork + rear stays
    for s in (-1, 1):
        drop = w1 + Vector((s * 0.062, 0.0, 0.0))
        mb.run(m_green, bc.add_tube, bb2 + Vector((s * 0.030, 0.0, 0.0)), drop, 0.014, 0.012, seg=6)
        mb.run(m_green, bc.add_tube, st2 + Vector((s * 0.022, 0.0, -0.02)), drop, 0.013, 0.011, seg=6)
        mb.run(m_green, bc.add_spline_tube, [
            ht_bot + Vector((s * 0.054, 0.0, 0.01)),
            Vector((s * 0.056, -0.64, 0.54)),
            w0 + Vector((s * 0.054, 0.0, 0.0)),
        ], 0.015, steps_per_seg=3, seg=6)
    mb.run(m_green, bc.add_box, ht_bot + Vector((0.0, -0.006, 0.004)), (0.128, 0.032, 0.024))

    # Front & rear seatposts + brown leather saddles
    mb.run(m_chrome, bc.add_tube, st1, yen - Vector((0, 0, 0.025)), 0.014, 0.014, seg=8)
    mb.run(m_brown, pm.add_contoured_saddle, yen, style="cruiser", sprung=True, width=0.16, length=0.25)
    mb.run(m_chrome, bc.add_tube, st2, yen2 - Vector((0, 0, 0.025)), 0.014, 0.014, seg=8)
    mb.run(m_brown, pm.add_contoured_saddle, yen2, style="cruiser", sprung=True, width=0.16, length=0.25)

    # Stoker handlebar (clamped on front seatpost -> swept back for rear rider, inside `frame`!)
    st_stem_a = Vector((0.0, 0.04, 0.77))
    st_stem_b = Vector((0.0, 0.22, 0.87))
    mb.run(m_chrome, bc.add_tube, st_stem_a, st_stem_b, 0.014, 0.014, seg=6)
    for s in (-1, 1):
        gp_s = Vector((s * 0.23, 0.30, 0.90))
        mb.run(m_chrome, bc.add_spline_tube, [st_stem_b, Vector((s * 0.14, 0.25, 0.89)), gp_s], 0.012, steps_per_seg=3, seg=6)
        mb.run(m_brown, pm.add_handlebar_grip, gp_s, Vector((s * 0.65, 0.75, 0.08)).normalized(), length=0.105, r=0.017)

    # Fenders (front + rear green mudguards with silver stays)
    mb.run(m_green, bc.add_fender_arc, w0, r0 + 0.024, 0.068, -0.35, 1.35, seg=10, stays=True, axle=w0, stay_x=0.055)
    mb.run(m_green, bc.add_fender_arc, w1, r1 + 0.024, 0.068, -0.75, 1.85, seg=12, stays=True, axle=w1, stay_x=0.058)

    # Rear luggage rack + taillight
    rack_z = 0.745
    for s in (-1, 1):
        mb.run(m_green, bc.add_tube, Vector((s * 0.082, 0.76, rack_z)), Vector((s * 0.082, 1.28, rack_z)), 0.009, 0.009, seg=4)
        mb.run(m_green, bc.add_tube, Vector((s * 0.082, 0.78, rack_z)), st2 + Vector((s * 0.024, 0.0, -0.02)), 0.007, 0.007, seg=4)
        mb.run(m_green, bc.add_tube, Vector((s * 0.082, 1.24, rack_z)), w1 + Vector((s * 0.058, 0.0, 0.0)), 0.007, 0.007, seg=4)
    for ry in (0.77, 1.02, 1.27):
        mb.run(m_green, bc.add_tube, Vector((-0.082, ry, rack_z)), Vector((0.082, ry, rack_z)), 0.008, 0.008, seg=4)
    mb.run(m_red, bc.add_box, Vector((0.0, 1.36, 0.56)), (0.028, 0.028, 0.045))

    # Yellow bullet headlamp on front headtube
    mb.run(m_gold, pm.add_lamp, Vector((0.0, -0.62, 0.77)), direction=(0.0, -1.0, -0.1), r=0.036, length=0.060, bullet=True)

    # Rear stoker crankset + timing chain + drive chain + rear cassette/derailleur (all in `frame`)
    mb.run(m_chrome, bc.add_crankset, bb2, r_ring=0.092, arm_len=0.165, arm_x=0.075, pedal_w=0.092, angle=0.25)
    mb.run(m_chain, bc.add_chain, crank_c, 0.088, bb2, 0.088, xs=-0.062)  # timing chain
    mb.run(m_chain, bc.add_chain, bb2, 0.088, w1, 0.048, xs=-0.062)       # drive chain
    mb.run(m_chrome, bc.add_disc, w1 + Vector((-0.055, 0.0, 0.0)), 0.055, 0.012, axis="X", seg=10)
    mb.run(m_dark, pm.add_derailleur, w1, xs=-0.068)

    objs["frame"] = mb.to_object("frame")

    # ── 2. STEER ──────────────────────────────────────────────────────────
    mb_s = pm.MatBmesh()
    ms_chrome = mb_s.mat("tan_chrome", "#d0d2d8", 0.22, 0.88)
    ms_brown = mb_s.mat("tan_brown", "#7b4a2b", 0.55)
    ms_gold = mb_s.mat("tan_gold", "#e3be3f", 0.30, 0.5)
    ms_dark = mb_s.mat("tan_dark", "#242228", 0.52, 0.2)

    stem_b = Vector((0.0, ht_top.y + 0.005, ht_top.z + 0.01))
    stem_t = Vector((0.0, truc.y - 0.035, truc.z - 0.01))
    mb_s.run(ms_chrome, bc.add_tube, stem_b, stem_t, 0.015, 0.015, seg=8)
    mb_s.run(ms_chrome, bc.add_tube, stem_t, Vector((0.0, truc.y - 0.055, truc.z)), 0.015, 0.015, seg=6)
    mb_s.run(ms_chrome, bc.add_spline_tube, [
        grip_r,
        Vector((-0.18, truc.y - 0.045, truc.z)),
        Vector((0.0, truc.y - 0.055, truc.z)),
        Vector((0.18, truc.y - 0.045, truc.z)),
        grip_l,
    ], 0.012, steps_per_seg=3, seg=8)
    for s, gp in ((1, grip_l), (-1, grip_r)):
        gdir = Vector((s * 0.72, 0.68, 0.0)).normalized()
        mb_s.run(ms_brown, pm.add_handlebar_grip, gp, gdir, length=0.11, r=0.018)
        mb_s.run(ms_chrome, pm.add_brake_lever, gp - gdir * 0.07 + Vector((0.0, -0.018, -0.015)),
                 Vector((0.0, -1.0, -0.2)), Vector((s * 0.65, -0.4, -0.25)))
    mb_s.run(ms_gold, pm.add_bell, Vector((0.12, truc.y - 0.045, truc.z + 0.025)), r=0.022)
    mb_s.run(ms_dark, bc.add_spline_tube, [
        Vector((0.08, truc.y - 0.06, truc.z - 0.02)),
        Vector((0.05, truc.y - 0.10, ht_top.z + 0.03)),
        ht_bot + Vector((0.04, -0.02, 0.02)),
    ], 0.004, steps_per_seg=3, seg=4)

    objs["steer"] = mb_s.to_object("steer")

    # ── 3. WHEELS ─────────────────────────────────────────────────────────
    for nm, wc, rr in (("wheel0", w0, r0), ("wheel1", w1, r1)):
        mb_w = pm.MatBmesh()
        mw_tire = mb_w.mat("tan_tire", "#2c2a30", 0.85)
        mw_rim = mb_w.mat("tan_chrome", "#d0d2d8", 0.22, 0.88)
        tire_r = 0.032
        R_center = rr - tire_r
        R_rim = R_center - tire_r * 0.68
        hub_w = 0.086
        mb_w.run(mw_tire, bc.add_torus_yz, wc, R_center, tire_r, seg_maj=22, seg_min=6, sx=1.02)
        mb_w.run(mw_rim, bc.add_torus_yz, wc, R_rim, 0.013, seg_maj=22, seg_min=4, sx=1.12)
        mb_w.run(mw_rim, bc.add_disc, wc, 0.024, hub_w, axis="X", seg=8)
        for s in (-1, 1):
            mb_w.run(mw_rim, bc.add_disc, wc + Vector((s * hub_w * 0.44, 0.0, 0.0)), 0.036, 0.008, axis="X", seg=8)
        for i in range(16):
            a = 2.0 * math.pi * i / 16
            side = 1 if (i % 2 == 0) else -1
            a0 = a + side * 0.24
            p0 = wc + Vector((side * hub_w * 0.44, math.sin(a0) * 0.034, math.cos(a0) * 0.034))
            p1 = wc + Vector((0.0, math.sin(a) * R_rim, math.cos(a) * R_rim))
            mb_w.run(mw_rim, bc.add_tube, p0, p1, 0.0038, 0.0038, seg=3, cap=False)
        objs[nm] = mb_w.to_object(nm)

    # ── 4. CRANK (front crankset only per task spec) ──────────────────────
    mb_c = pm.MatBmesh()
    mc_chrome = mb_c.mat("tan_chrome", "#d0d2d8", 0.22, 0.88)
    mc_dark = mb_c.mat("tan_dark", "#242228", 0.52, 0.2)
    mb_c.run(mc_chrome, bc.add_disc, crank_c + Vector((-0.058, 0.0, 0.0)), 0.090, 0.010, axis="X", seg=12)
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

    # ── 5. STAND ──────────────────────────────────────────────────────────
    mb_st = pm.MatBmesh()
    mst_dark = mb_st.mat("tan_dark", "#242228", 0.5, 0.4)
    mb_st.run(mst_dark, bc.add_kickstand, stand_a, foot_y_off=0.08, foot_x_off=0.10)
    objs["stand"] = mb_st.to_object("stand")

    return anc, objs


if __name__ == "__main__":
    bc.clear_scene()
    anc, objs = build()
    errs = bc.verify_anchors(BIKE_ID, objs)
    tris = bc.count_tris(list(objs.values()))
    print(f"Bike {BIKE_ID}: tris={tris}, anchor_errs={errs}")
