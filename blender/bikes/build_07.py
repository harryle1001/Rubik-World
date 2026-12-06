"""Bike 07: Xe leo núi (Mountain Bike) — detailed Blender 5.3 procedural geometry matching concept 07-xe-leo-nui.jpg."""
import os
import sys
import math
from mathutils import Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

import bike_common as bc
import bike_preview_mats as pm

BIKE_ID = "07"


def build():
    anc = bc.load_anchors(BIKE_ID)
    w0 = bc.to_bl(anc["banh"][0]["tam"])   # front (0, -0.56, 0.34)
    w1 = bc.to_bl(anc["banh"][1]["tam"])   # rear  (0, +0.52, 0.34)
    r0 = anc["banh"][0]["r"]
    r1 = anc["banh"][1]["r"]
    crank_c = bc.to_bl(anc["dui_dia"])     # (0, -0.02, 0.34)
    yen = bc.to_bl(anc["yen"])             # (0, +0.26, 0.86)
    truc = bc.to_bl(anc["truc_lai"])       # (0, -0.40, 1.04)
    grip_l = bc.to_bl(anc["tay_nam"][0])   # (+0.3108, -0.379, 1.0568)
    grip_r = bc.to_bl(anc["tay_nam"][1])   # (-0.3108, -0.379, 1.0568)
    stand_a = bc.to_bl(anc["chan_chong"])  # (0.07, +0.10, 0.30)

    objs = {}

    # ── 1. FRAME ──────────────────────────────────────────────────────────
    mb = pm.MatBmesh()
    m_green = mb.mat("mtb_green", "#2f7c4f", 0.38)
    m_gold = mb.mat("mtb_gold", "#c79a3b", 0.28, 0.7)
    m_dark = mb.mat("mtb_dark", "#24242a", 0.55, 0.2)
    m_metal = mb.mat("mtb_metal", "#b8bac2", 0.28, 0.85)
    m_orange = mb.mat("mtb_orange", "#eb6b22", 0.42)
    m_chain = mb.mat("mtb_chain", "#48454f", 0.4, 0.7)

    # Seat cluster, head tube (tilted ~70 deg along fork rake)
    st_top = Vector((0.0, 0.18, 0.65))
    ht_bot = Vector((0.0, -0.422, 0.78))
    ht_top = Vector((0.0, -0.376, 0.91))
    # Fork crown & lower-leg transition along the same steering axis -> front axle
    fork_dir = (w0 - ht_bot).normalized()
    crown_c = ht_bot - fork_dir * 0.02
    stanchion_end = crown_c + fork_dir * 0.22

    # Main diamond tubes + gold underside stripe on downtube
    mb.run(m_green, bc.add_tube, crank_c, st_top, 0.022, 0.021, seg=8)
    mb.run(m_green, bc.add_tube, crank_c, ht_bot + Vector((0, 0, 0.02)), 0.026, 0.025, seg=8)
    mb.run(m_gold, bc.add_tube, crank_c + Vector((0, -0.012, -0.018)), ht_bot + Vector((0, -0.012, 0.002)), 0.011, 0.011, seg=5)
    mb.run(m_green, bc.add_tube, st_top - Vector((0, 0, 0.02)), ht_top - Vector((0, 0, 0.025)), 0.022, 0.024, seg=8)
    # Head tube + headset cups
    mb.run(m_green, bc.add_tube, ht_bot, ht_top, 0.026, 0.026, seg=10)
    mb.run(m_dark, bc.add_tube, ht_top, ht_top + Vector((0, 0.006, 0.02)), 0.023, 0.023, seg=8)

    # Rear stays (chainstays + seatstays)
    for s in (-1, 1):
        drop = w1 + Vector((s * 0.068, 0.0, 0.0))
        mb.run(m_green, bc.add_tube, crank_c + Vector((s * 0.032, 0.015, 0.0)), drop, 0.015, 0.012, seg=6)
        mb.run(m_green, bc.add_tube, st_top + Vector((s * 0.024, 0.01, -0.02)), drop, 0.013, 0.011, seg=6)

    # Seatpost + sport MTB saddle (top at yen.z; stop seatpost cleanly under saddle shell)
    mb.run(m_dark, bc.add_tube, st_top, yen - Vector((0, 0, 0.030)), 0.015, 0.015, seg=8)
    mb.run(m_dark, bc.add_tube, st_top - Vector((0, 0, 0.008)), st_top + Vector((0, 0, 0.012)), 0.022, 0.022, seg=8)
    mb.run(m_dark, pm.add_contoured_saddle, yen, style="sport", width=0.132, length=0.25)

    # Suspension fork: crown, gold stanchions, lower legs, arch brace
    mb.run(m_dark, bc.add_box, crown_c, (0.165, 0.036, 0.028), euler=(0.30, 0.0, 0.0))
    arch_c = stanchion_end + Vector((0.0, -0.012, 0.018))
    mb.run(m_dark, bc.add_spline_tube, [
        arch_c + Vector((-0.072, 0.0, -0.015)),
        arch_c + Vector((0.0, -0.016, 0.022)),
        arch_c + Vector((0.072, 0.0, -0.015)),
    ], 0.011, steps_per_seg=3, seg=6)
    for s in (-1, 1):
        off = Vector((s * 0.072, 0.0, 0.0))
        mb.run(m_gold, bc.add_tube, crown_c + off, stanchion_end + off, 0.016, 0.016, seg=8)
        mb.run(m_dark, bc.add_tube, stanchion_end + off - fork_dir * 0.015, w0 + off, 0.022, 0.019, seg=8)

    # Orange disc brake calipers (+X left side)
    for wc in (w0, w1):
        mb.run(m_orange, bc.add_box, wc + Vector((0.056, 0.068, 0.072)), (0.030, 0.044, 0.048), euler=(0.4, 0.0, 0.0))

    # Rear cassette + derailleur (-X right side) + chain
    for rr, dx in ((0.088, -0.052), (0.066, -0.058), (0.046, -0.064)):
        mb.run(m_metal, bc.add_disc, w1 + Vector((dx, 0.0, 0.0)), rr, 0.006, axis="X", seg=10)
    mb.run(m_dark, pm.add_derailleur, w1, xs=-0.068)
    mb.run(m_chain, bc.add_chain, crank_c, 0.085, w1, 0.058, xs=-0.062)

    # Front brake cable curving smoothly from cockpit to fork arch
    mb.run(m_dark, bc.add_spline_tube, [
        truc + Vector((0.04, -0.04, -0.02)),
        ht_top + Vector((0.045, -0.065, 0.02)),
        ht_bot + Vector((0.055, -0.045, -0.04)),
        stanchion_end + Vector((0.068, -0.025, 0.01)),
    ], 0.0042, steps_per_seg=4, seg=4)

    objs["frame"] = mb.to_object("frame")

    # ── 2. STEER ──────────────────────────────────────────────────────────
    mb_s = pm.MatBmesh()
    ms_dark = mb_s.mat("mtb_dark", "#24242a", 0.55, 0.2)
    ms_orange = mb_s.mat("mtb_orange", "#eb6b22", 0.42)
    ms_metal = mb_s.mat("mtb_metal", "#b8bac2", 0.28, 0.85)

    # Stem connecting ht_top clamp up to truc + wide riser bar to exact grip_l/grip_r
    stem_base = Vector((0.0, ht_top.y + 0.008, ht_top.z + 0.015))
    stem_front = Vector((0.0, truc.y - 0.015, truc.z - 0.015))
    mb_s.run(ms_dark, bc.add_tube, stem_base, Vector((0.0, stem_base.y + 0.01, truc.z - 0.03)), 0.017, 0.017, seg=8)
    mb_s.run(ms_dark, bc.add_tube, Vector((0.0, stem_base.y + 0.01, truc.z - 0.03)), stem_front, 0.018, 0.019, seg=8)

    bar_mid_l = Vector((0.12, stem_front.y + 0.006, truc.z - 0.004))
    bar_mid_r = Vector((-0.12, stem_front.y + 0.006, truc.z - 0.004))
    mb_s.run(ms_dark, bc.add_spline_tube, [grip_r, bar_mid_r, stem_front, bar_mid_l, grip_l], 0.013, steps_per_seg=3, seg=8)

    for s, gp in ((1, grip_l), (-1, grip_r)):
        gdir = Vector((s, 0.10, 0.04)).normalized()
        mb_s.run(ms_orange, pm.add_handlebar_grip, gp, gdir, length=0.115, r=0.019)
        mb_s.run(ms_metal, pm.add_brake_lever, gp - gdir * 0.075 + Vector((0.0, -0.015, -0.014)),
                 Vector((0.0, -1.0, -0.25)), Vector((s * 0.7, -0.35, -0.2)))

    objs["steer"] = mb_s.to_object("steer")

    # ── 3. WHEELS ─────────────────────────────────────────────────────────
    for nm, wc, rr, has_cas in (("wheel0", w0, r0, False), ("wheel1", w1, r1, False)):
        mb_w = pm.MatBmesh()
        mw_tire = mb_w.mat("mtb_tire", "#222126", 0.85)
        mw_rim = mb_w.mat("mtb_rim", "#2d2d34", 0.45, 0.3)
        mw_metal = mb_w.mat("mtb_metal", "#b8bac2", 0.28, 0.85)

        tire_r = 0.036
        R_center = rr - tire_r
        R_rim = R_center - tire_r * 0.68
        hub_w = 0.088

        mb_w.run(mw_tire, bc.add_torus_yz, wc, R_center, tire_r, seg_maj=22, seg_min=6, sx=1.08)
        # Low-profile knobby lugs hugging outer tire radius (within rr + 0.001)
        for i in range(22):
            a = 2.0 * math.pi * i / 22
            sa, ca = math.sin(a), math.cos(a)
            pos = wc + Vector((0.0, sa * (rr - 0.007), ca * (rr - 0.007)))
            mb_w.run(mw_tire, bc.add_box, pos, (tire_r * 1.15, 0.016, 0.010), euler=(-a, 0.0, 0.0))
        mb_w.run(mw_rim, bc.add_torus_yz, wc, R_rim, 0.015, seg_maj=22, seg_min=4, sx=1.15)
        mb_w.run(mw_metal, bc.add_disc, wc, 0.025, hub_w, axis="X", seg=8)
        for s in (-1, 1):
            mb_w.run(mw_metal, bc.add_disc, wc + Vector((s * hub_w * 0.44, 0.0, 0.0)), 0.038, 0.008, axis="X", seg=8)
        for i in range(16):
            a = 2.0 * math.pi * i / 16
            side = 1 if (i % 2 == 0) else -1
            a0 = a + side * 0.24
            p0 = wc + Vector((side * hub_w * 0.44, math.sin(a0) * 0.035, math.cos(a0) * 0.035))
            p1 = wc + Vector((0.0, math.sin(a) * R_rim, math.cos(a) * R_rim))
            mb_w.run(mw_metal, bc.add_tube, p0, p1, 0.004, 0.004, seg=3, cap=False)
        # Disc brake rotor (+X left side)
        mb_w.run(mw_metal, bc.add_disc, wc + Vector((0.050, 0.0, 0.0)), 0.105, 0.006, axis="X", seg=12)

        objs[nm] = mb_w.to_object(nm)

    # ── 4. CRANK ──────────────────────────────────────────────────────────
    mb_c = pm.MatBmesh()
    mc_dark = mb_c.mat("mtb_dark", "#24242a", 0.45, 0.4)
    mc_metal = mb_c.mat("mtb_metal", "#b8bac2", 0.3, 0.85)
    mb_c.run(mc_metal, bc.add_disc, crank_c + Vector((-0.058, 0.0, 0.0)), 0.088, 0.010, axis="X", seg=12)
    mb_c.run(mc_dark, bc.add_disc, crank_c, 0.026, 0.15, axis="X", seg=8)
    for side, ang in ((1, 0.0), (-1, math.pi)):
        dx = side * 0.075
        p_hub = crank_c + Vector((dx, 0.0, 0.0))
        dy = -math.cos(ang) * 0.165
        dz = math.sin(ang) * 0.165
        p_end = crank_c + Vector((dx, dy, dz))
        mb_c.run(mc_dark, bc.add_tube, p_hub, p_end, 0.016, 0.013, seg=6)
        px = side * (0.075 + 0.095 * 0.68)
        mb_c.run(mc_metal, bc.add_tube, p_end, crank_c + Vector((px, dy, dz)), 0.008, 0.008, seg=4)
        mb_c.run(mc_dark, bc.add_box, crank_c + Vector((px, dy, dz)), (0.095, 0.082, 0.022))
    objs["crank"] = mb_c.to_object("crank")

    # ── 5. STAND ──────────────────────────────────────────────────────────
    mb_st = pm.MatBmesh()
    mst_dark = mb_st.mat("mtb_dark", "#24242a", 0.5, 0.4)
    mb_st.run(mst_dark, bc.add_kickstand, stand_a, foot_y_off=0.08, foot_x_off=0.10)
    objs["stand"] = mb_st.to_object("stand")

    return anc, objs


if __name__ == "__main__":
    bc.clear_scene()
    anc, objs = build()
    errs = bc.verify_anchors(BIKE_ID, objs)
    tris = bc.count_tris(list(objs.values()))
    print(f"Bike {BIKE_ID}: tris={tris}, anchor_errs={errs}")
