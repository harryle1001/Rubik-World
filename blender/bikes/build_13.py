"""Bike 13: Xe fat bike — burnt-orange frame, wide rigid black fork, crown yellow headlight, fat knobby tires."""
import os
import sys
import math
from mathutils import Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

import bike_common as bc
import bike_preview_mats as pm

BIKE_ID = "13"


def build():
    anc = bc.load_anchors(BIKE_ID)
    w0 = bc.to_bl(anc["banh"][0]["tam"])   # front (0, -0.56, 0.36)
    w1 = bc.to_bl(anc["banh"][1]["tam"])   # rear  (0, +0.52, 0.36)
    r0 = anc["banh"][0]["r"]               # 0.36
    r1 = anc["banh"][1]["r"]               # 0.36
    crank_c = bc.to_bl(anc["dui_dia"])     # (0, -0.02, 0.36)
    yen = bc.to_bl(anc["yen"])             # (0, +0.26, 0.86)
    truc = bc.to_bl(anc["truc_lai"])       # (0, -0.40, 1.04)
    grip_l = bc.to_bl(anc["tay_nam"][0])   # (+0.252, -0.40, 1.04)
    grip_r = bc.to_bl(anc["tay_nam"][1])   # (-0.252, -0.40, 1.04)
    stand_a = bc.to_bl(anc["chan_chong"])  # (0.07, +0.10, 0.32)

    objs = {}

    # ── 1. FRAME ──────────────────────────────────────────────────────────
    mb = pm.MatBmesh()
    m_rust = mb.mat("fat_rust", "#b85535", 0.38)
    m_dark = mb.mat("fat_dark", "#252429", 0.52, 0.2)
    m_metal = mb.mat("fat_metal", "#b8bac2", 0.28, 0.85)
    m_gold = mb.mat("fat_gold", "#e0be42", 0.32, 0.4)
    m_chain = mb.mat("fat_chain", "#48454f", 0.4, 0.7)

    st_top = Vector((0.0, 0.18, 0.67))
    ht_bot = Vector((0.0, -0.422, 0.78))
    ht_top = Vector((0.0, -0.376, 0.91))

    # Burnt-orange fat-bike diamond frame
    mb.run(m_rust, bc.add_tube, crank_c, st_top, 0.023, 0.022, seg=8)
    mb.run(m_rust, bc.add_tube, crank_c, ht_bot + Vector((0, 0, 0.02)), 0.026, 0.026, seg=8)
    mb.run(m_rust, bc.add_tube, st_top - Vector((0, 0, 0.02)), ht_top - Vector((0, 0, 0.025)), 0.023, 0.024, seg=8)
    mb.run(m_rust, bc.add_tube, ht_bot, ht_top, 0.026, 0.026, seg=10)

    # Wide rear stays (±0.095 X to clear fat rear tire) & wide rigid black fat fork
    for s in (-1, 1):
        drop = w1 + Vector((s * 0.095, 0.0, 0.0))
        mb.run(m_rust, bc.add_tube, crank_c + Vector((s * 0.040, 0.02, 0.0)), drop, 0.015, 0.013, seg=6)
        mb.run(m_rust, bc.add_tube, st_top + Vector((s * 0.028, 0.01, -0.02)), drop, 0.014, 0.012, seg=6)
        mb.run(m_dark, bc.add_tube, ht_bot + Vector((s * 0.095, 0.0, 0.01)), w0 + Vector((s * 0.095, 0.0, 0.0)), 0.020, 0.016, seg=8)
    mb.run(m_dark, bc.add_box, ht_bot + Vector((0.0, -0.006, 0.005)), (0.21, 0.036, 0.028))

    # Small round yellow-lensed headlamp mounted on front fork crown (matches concept 13)
    mb.run(m_dark, bc.add_tube, Vector((0.0, -0.44, 0.78)), Vector((0.0, -0.50, 0.76)), 0.026, 0.030, seg=10)
    mb.run(m_gold, bc.add_disc, Vector((0.0, -0.504, 0.758)), 0.028, 0.012, axis="Y", seg=10)

    # Seatpost + dark sport saddle (top at yen.z = 0.86; stop seatpost cleanly under saddle shell)
    mb.run(m_dark, bc.add_tube, st_top, yen - Vector((0, 0, 0.030)), 0.015, 0.015, seg=8)
    mb.run(m_dark, bc.add_tube, st_top - Vector((0, 0, 0.008)), st_top + Vector((0, 0, 0.012)), 0.024, 0.024, seg=8)
    mb.run(m_dark, pm.add_contoured_saddle, yen, style="sport", width=0.135, length=0.25)

    # Rear cassette + derailleur (-X) + disc calipers (+X) + chain
    for rr, dx in ((0.088, -0.072), (0.066, -0.078), (0.046, -0.084)):
        mb.run(m_metal, bc.add_disc, w1 + Vector((dx, 0.0, 0.0)), rr, 0.006, axis="X", seg=10)
    mb.run(m_dark, pm.add_derailleur, w1, xs=-0.088)
    for wc in (w0, w1):
        mb.run(m_dark, bc.add_box, wc + Vector((0.078, 0.065, 0.070)), (0.030, 0.042, 0.046), euler=(0.4, 0.0, 0.0))
    mb.run(m_chain, bc.add_chain, crank_c, 0.084, w1, 0.056, xs=-0.078)

    # Brake cable from cockpit down along headtube
    mb.run(m_dark, bc.add_spline_tube, [
        truc + Vector((0.05, -0.04, -0.02)),
        ht_top + Vector((0.05, -0.08, -0.02)),
        ht_bot + Vector((0.08, -0.02, 0.0)),
    ], 0.0045, steps_per_seg=3, seg=4)

    objs["frame"] = mb.to_object("frame")

    # ── 2. STEER ──────────────────────────────────────────────────────────
    mb_s = pm.MatBmesh()
    ms_dark = mb_s.mat("fat_dark", "#252429", 0.52, 0.2)
    ms_gold = mb_s.mat("fat_gold", "#e0be42", 0.32, 0.4)
    ms_metal = mb_s.mat("fat_metal", "#b8bac2", 0.28, 0.85)

    stem_b = Vector((0.0, ht_top.y + 0.004, ht_top.z + 0.012))
    stem_t = Vector((0.0, truc.y - 0.01, truc.z - 0.015))
    mb_s.run(ms_dark, bc.add_tube, stem_b, Vector((0.0, truc.y + 0.005, truc.z - 0.02)), 0.017, 0.017, seg=8)
    mb_s.run(ms_dark, bc.add_tube, Vector((0.0, truc.y + 0.005, truc.z - 0.02)), stem_t, 0.018, 0.018, seg=8)
    mb_s.run(ms_dark, bc.add_spline_tube, [
        grip_r,
        Vector((-0.12, truc.y - 0.01, truc.z - 0.005)),
        stem_t,
        Vector((0.12, truc.y - 0.01, truc.z - 0.005)),
        grip_l,
    ], 0.013, steps_per_seg=3, seg=8)
    for s, gp in ((1, grip_l), (-1, grip_r)):
        gdir = Vector((s, 0.10, 0.0)).normalized()
        mb_s.run(ms_dark, pm.add_handlebar_grip, gp, gdir, length=0.11, r=0.019)
        mb_s.run(ms_metal, pm.add_brake_lever, gp - gdir * 0.07 + Vector((0.0, -0.016, -0.014)),
                 Vector((0.0, -1.0, -0.25)), Vector((s * 0.7, -0.35, -0.2)))
    mb_s.run(ms_gold, pm.add_bell, Vector((0.11, truc.y - 0.015, truc.z + 0.026)), r=0.022)
    objs["steer"] = mb_s.to_object("steer")

    # ── 3. WHEELS (proportionate fat tires: tire_r=0.068, knobby=22, rim cutouts) ─
    for nm, wc, rr in (("wheel0", w0, r0), ("wheel1", w1, r1)):
        mb_w = pm.MatBmesh()
        mw_tire = mb_w.mat("fat_tire", "#29272d", 0.86)
        mw_rim = mb_w.mat("fat_dark", "#252429", 0.45, 0.3)
        mw_metal = mb_w.mat("fat_metal", "#b8bac2", 0.28, 0.85)

        tire_r = 0.056
        R_center = rr - tire_r
        R_rim = R_center - tire_r * 0.56
        hub_w = 0.135

        mb_w.run(mw_tire, bc.add_torus_yz, wc, R_center, tire_r, seg_maj=22, seg_min=6, sx=1.35)
        # Low-profile wide fat-tire tread blocks within outer radius rr + 0.001
        for i in range(22):
            a = 2.0 * math.pi * i / 22
            sa, ca = math.sin(a), math.cos(a)
            pos = wc + Vector((0.0, sa * (rr - 0.008), ca * (rr - 0.008)))
            mb_w.run(mw_tire, bc.add_box, pos, (tire_r * 1.25, 0.018, 0.010), euler=(-a, 0.0, 0.0))
        mb_w.run(mw_rim, bc.add_torus_yz, wc, R_rim, 0.018, seg_maj=22, seg_min=4, sx=1.85)
        mb_w.run(mw_metal, bc.add_disc, wc, 0.028, hub_w, axis="X", seg=8)
        for s in (-1, 1):
            mb_w.run(mw_metal, bc.add_disc, wc + Vector((s * hub_w * 0.44, 0.0, 0.0)), 0.040, 0.008, axis="X", seg=8)
        for i in range(16):
            a = 2.0 * math.pi * i / 16
            side = 1 if (i % 2 == 0) else -1
            a0 = a + side * 0.24
            p0 = wc + Vector((side * hub_w * 0.44, math.sin(a0) * 0.036, math.cos(a0) * 0.036))
            p1 = wc + Vector((0.0, math.sin(a) * R_rim, math.cos(a) * R_rim))
            mb_w.run(mw_metal, bc.add_tube, p0, p1, 0.004, 0.004, seg=3, cap=False)
        mb_w.run(mw_metal, bc.add_disc, wc + Vector((0.072, 0.0, 0.0)), 0.105, 0.006, axis="X", seg=12)
        objs[nm] = mb_w.to_object(nm)

    # ── 4. CRANK ──────────────────────────────────────────────────────────
    mb_c = pm.MatBmesh()
    mc_dark = mb_c.mat("fat_dark", "#252429", 0.45, 0.4)
    mc_metal = mb_c.mat("fat_metal", "#b8bac2", 0.28, 0.85)
    mb_c.run(mc_dark, bc.add_disc, crank_c + Vector((-0.074, 0.0, 0.0)), 0.086, 0.010, axis="X", seg=12)
    mb_c.run(mc_dark, bc.add_disc, crank_c, 0.026, 0.175, axis="X", seg=8)
    for side, ang in ((1, 0.0), (-1, math.pi)):
        dx = side * 0.090
        p_hub = crank_c + Vector((dx, 0.0, 0.0))
        dy = -math.cos(ang) * 0.165
        dz = math.sin(ang) * 0.165
        p_end = crank_c + Vector((dx, dy, dz))
        mb_c.run(mc_dark, bc.add_tube, p_hub, p_end, 0.016, 0.013, seg=6)
        px = side * (0.090 + 0.092 * 0.68)
        mb_c.run(mc_metal, bc.add_tube, p_end, crank_c + Vector((px, dy, dz)), 0.008, 0.008, seg=4)
        mb_c.run(mc_dark, bc.add_box, crank_c + Vector((px, dy, dz)), (0.092, 0.080, 0.022))
    objs["crank"] = mb_c.to_object("crank")

    # ── 5. STAND ──────────────────────────────────────────────────────────
    mb_st = pm.MatBmesh()
    mst_dark = mb_st.mat("fat_dark", "#252429", 0.5, 0.4)
    mb_st.run(mst_dark, bc.add_kickstand, stand_a, foot_y_off=0.08, foot_x_off=0.11)
    objs["stand"] = mb_st.to_object("stand")

    return anc, objs


if __name__ == "__main__":
    bc.clear_scene()
    anc, objs = build()
    errs = bc.verify_anchors(BIKE_ID, objs)
    tris = bc.count_tris(list(objs.values()))
    print(f"Bike {BIKE_ID}: tris={tris}, anchor_errs={errs}")
