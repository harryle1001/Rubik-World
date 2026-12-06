"""Bike 08: Xe BMX — detailed Blender 5.3 procedural geometry matching concept 08-bmx.jpg."""
import os
import sys
import math
from mathutils import Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

import bike_common as bc
import bike_preview_mats as pm

BIKE_ID = "08"


def build():
    anc = bc.load_anchors(BIKE_ID)
    w0 = bc.to_bl(anc["banh"][0]["tam"])   # front (0, -0.56, 0.27)
    w1 = bc.to_bl(anc["banh"][1]["tam"])   # rear  (0, +0.52, 0.27)
    r0 = anc["banh"][0]["r"]               # 0.27
    r1 = anc["banh"][1]["r"]               # 0.27
    crank_c = bc.to_bl(anc["dui_dia"])     # (0, -0.02, 0.27)
    yen = bc.to_bl(anc["yen"])             # (0, +0.30, 0.70)
    truc = bc.to_bl(anc["truc_lai"])       # (0, -0.33, 1.08)
    grip_l = bc.to_bl(anc["tay_nam"][0])   # (+0.2856, -0.33, 1.08)
    grip_r = bc.to_bl(anc["tay_nam"][1])   # (-0.2856, -0.33, 1.08)
    stand_a = bc.to_bl(anc["chan_chong"])  # (0.07, +0.10, 0.23)

    objs = {}

    # ── 1. FRAME ──────────────────────────────────────────────────────────
    mb = pm.MatBmesh()
    m_red = mb.mat("bmx_red", "#c9382c", 0.36)
    m_dark = mb.mat("bmx_dark", "#242228", 0.52, 0.2)
    m_chrome = mb.mat("bmx_chrome", "#d8dae0", 0.20, 0.90)
    m_chain = mb.mat("bmx_chain", "#48454f", 0.4, 0.7)

    # Compact BMX frame: low seat cluster (~0.56) + headtube angled toward wheel0
    st_top = Vector((0.0, 0.24, 0.56))
    ht_bot = Vector((0.0, -0.375, 0.62))
    ht_top = Vector((0.0, -0.335, 0.76))

    mb.run(m_red, bc.add_tube, crank_c, st_top, 0.021, 0.020, seg=8)
    mb.run(m_red, bc.add_tube, crank_c, ht_bot + Vector((0, 0, 0.02)), 0.024, 0.024, seg=8)
    mb.run(m_red, bc.add_tube, st_top - Vector((0, 0, 0.02)), ht_top - Vector((0, 0, 0.025)), 0.021, 0.021, seg=8)
    mb.run(m_red, bc.add_tube, ht_bot, ht_top, 0.025, 0.025, seg=10)
    mb.run(m_dark, bc.add_tube, ht_top, ht_top + Vector((0, 0.005, 0.02)), 0.022, 0.022, seg=8)

    # Rear stays + U-brake caliper on seatstays
    for s in (-1, 1):
        drop = w1 + Vector((s * 0.062, 0.0, 0.0))
        mb.run(m_red, bc.add_tube, crank_c + Vector((s * 0.028, 0.01, 0.0)), drop, 0.015, 0.013, seg=6)
        mb.run(m_red, bc.add_tube, st_top + Vector((s * 0.022, 0.01, -0.02)), drop, 0.014, 0.012, seg=6)
        # Front BMX rigid fork
        mb.run(m_red, bc.add_tube, ht_bot + Vector((s * 0.056, 0.0, 0.01)), w0 + Vector((s * 0.056, 0.0, 0.0)), 0.017, 0.014, seg=8)
    mb.run(m_red, bc.add_box, ht_bot + Vector((0.0, -0.008, 0.005)), (0.132, 0.032, 0.026))
    # Rear U-brake
    mb.run(m_dark, bc.add_box, Vector((0.0, 0.36, 0.44)), (0.095, 0.032, 0.036), euler=(-0.6, 0, 0))

    # Seatpost + two-tone black/red BMX saddle (top at yen.z = 0.70)
    mb.run(m_dark, bc.add_tube, st_top, yen - Vector((0, 0, 0.030)), 0.015, 0.015, seg=8)
    mb.run(m_dark, pm.add_contoured_saddle, yen, style="bmx", width=0.140, length=0.23)
    # Red rear trim under saddle tail (like concept 08)
    mb.run(m_red, bc.add_box, yen + Vector((0.0, 0.085, -0.022)), (0.11, 0.055, 0.016), euler=(-0.15, 0, 0))

    # Rear freewheel + chain (-X right side)
    mb.run(m_dark, bc.add_disc, w1 + Vector((-0.054, 0.0, 0.0)), 0.042, 0.012, axis="X", seg=10)
    mb.run(m_chain, bc.add_chain, crank_c, 0.072, w1, 0.040, xs=-0.060)

    objs["frame"] = mb.to_object("frame")

    # ── 2. STEER ──────────────────────────────────────────────────────────
    mb_s = pm.MatBmesh()
    ms_dark = mb_s.mat("bmx_dark", "#242228", 0.52, 0.2)
    ms_chrome = mb_s.mat("bmx_chrome", "#d8dae0", 0.20, 0.90)
    ms_red = mb_s.mat("bmx_red", "#c9382c", 0.36)

    # Quill/steerer extension aligned with headtube up to BMX top-load stem, then tall 2-piece U-bar with crossbar!
    stem_base = Vector((0.0, ht_top.y + 0.002, ht_top.z + 0.015))
    stem_clamp = Vector((0.0, truc.y - 0.01, 0.84))
    mb_s.run(ms_dark, bc.add_tube, stem_base, stem_clamp, 0.016, 0.016, seg=8)
    mb_s.run(ms_dark, bc.add_box, stem_clamp + Vector((0, -0.012, 0.008)), (0.044, 0.048, 0.032))

    # Classic tall BMX U-bar rising from stem_clamp to grip_l / grip_r
    elbow_l = Vector((0.155, truc.y - 0.015, 0.87))
    elbow_r = Vector((-0.155, truc.y - 0.015, 0.87))
    knee_l = Vector((0.195, truc.y - 0.005, truc.z - 0.015))
    knee_r = Vector((-0.195, truc.y - 0.005, truc.z - 0.015))
    mb_s.run(ms_chrome, bc.add_spline_tube, [
        grip_r, knee_r, elbow_r, stem_clamp + Vector((0, -0.015, 0.01)), elbow_l, knee_l, grip_l
    ], 0.012, steps_per_seg=3, seg=8)
    # Crossbar
    mb_s.run(ms_chrome, bc.add_tube,
             Vector((-0.178, truc.y - 0.008, truc.z - 0.055)),
             Vector((0.178, truc.y - 0.008, truc.z - 0.055)), 0.010, 0.010, seg=6)
    # Red textured BMX grips centered at tay_nam
    for s, gp in ((1, grip_l), (-1, grip_r)):
        mb_s.run(ms_red, pm.add_handlebar_grip, gp, Vector((s, 0.04, 0.0)), length=0.115, r=0.019)

    objs["steer"] = mb_s.to_object("steer")

    # ── 3. WHEELS (5-spoke mag wheels + pegs!) ────────────────────────────
    for nm, wc, rr in (("wheel0", w0, r0), ("wheel1", w1, r1)):
        mb_w = pm.MatBmesh()
        mw_tire = mb_w.mat("bmx_tire", "#222126", 0.85)
        mw_mag = mb_w.mat("bmx_mag", "#e6e4de", 0.35, 0.15)
        mw_dark = mb_w.mat("bmx_dark", "#242228", 0.45, 0.3)

        tire_r = 0.036
        R_center = rr - tire_r
        R_rim = R_center - tire_r * 0.65
        hub_w = 0.088

        mb_w.run(mw_tire, bc.add_torus_yz, wc, R_center, tire_r, seg_maj=22, seg_min=6, sx=1.08)
        mb_w.run(mw_mag, bc.add_torus_yz, wc, R_rim, 0.017, seg_maj=22, seg_min=4, sx=1.18)
        mb_w.run(mw_dark, bc.add_disc, wc, 0.028, hub_w, axis="X", seg=8)
        for s in (-1, 1):
            mb_w.run(mw_mag, bc.add_disc, wc + Vector((s * hub_w * 0.44, 0.0, 0.0)), 0.042, 0.010, axis="X", seg=8)
        # 5-spoke mag star: clean white wide blades with subtle dark inner spoke rib (no z-fighting)
        for i in range(5):
            a = 2.0 * math.pi * i / 5 + 0.2
            sa, ca = math.sin(a), math.cos(a)
            p_in = wc + Vector((0.0, sa * 0.032, ca * 0.032))
            p_out = wc + Vector((0.0, sa * R_rim, ca * R_rim))
            mb_w.run(mw_mag, bc.add_tube, p_in, p_out, 0.018, 0.013, seg=4, cap=False)
            for s in (-1, 1):
                rib_off = Vector((s * 0.014, 0.0, 0.0))
                mb_w.run(mw_dark, bc.add_tube, p_in + rib_off + Vector((0.0, sa * 0.014, ca * 0.014)),
                         p_out + rib_off - Vector((0.0, sa * 0.014, ca * 0.014)), 0.005, 0.004, seg=4, cap=False)
        # Stunt axle pegs on both sides of front and rear axles
        for s in (-1, 1):
            mb_w.run(mw_dark, bc.add_disc, wc + Vector((s * 0.105, 0.0, 0.0)), 0.022, 0.10, axis="X", seg=8)

        objs[nm] = mb_w.to_object(nm)

    # ── 4. CRANK ──────────────────────────────────────────────────────────
    mb_c = pm.MatBmesh()
    mc_dark = mb_c.mat("bmx_dark", "#242228", 0.45, 0.4)
    mc_chrome = mb_c.mat("bmx_chrome", "#d8dae0", 0.20, 0.90)
    mb_c.run(mc_dark, bc.add_disc, crank_c + Vector((-0.056, 0.0, 0.0)), 0.074, 0.012, axis="X", seg=12)
    mb_c.run(mc_dark, bc.add_disc, crank_c, 0.028, 0.15, axis="X", seg=8)
    for side, ang in ((1, 0.0), (-1, math.pi)):
        dx = side * 0.075
        p_hub = crank_c + Vector((dx, 0.0, 0.0))
        dy = -math.cos(ang) * 0.165
        dz = math.sin(ang) * 0.165
        p_end = crank_c + Vector((dx, dy, dz))
        mb_c.run(mc_chrome, bc.add_tube, p_hub, p_end, 0.016, 0.013, seg=6)
        px = side * (0.075 + 0.095 * 0.68)
        mb_c.run(mc_chrome, bc.add_tube, p_end, crank_c + Vector((px, dy, dz)), 0.008, 0.008, seg=4)
        mb_c.run(mc_dark, bc.add_box, crank_c + Vector((px, dy, dz)), (0.095, 0.082, 0.024))
    objs["crank"] = mb_c.to_object("crank")

    # ── 5. STAND ──────────────────────────────────────────────────────────
    mb_st = pm.MatBmesh()
    mst_dark = mb_st.mat("bmx_dark", "#242228", 0.5, 0.4)
    mb_st.run(mst_dark, bc.add_kickstand, stand_a, foot_y_off=0.08, foot_x_off=0.10)
    objs["stand"] = mb_st.to_object("stand")

    return anc, objs


if __name__ == "__main__":
    bc.clear_scene()
    anc, objs = build()
    errs = bc.verify_anchors(BIKE_ID, objs)
    tris = bc.count_tris(list(objs.values()))
    print(f"Bike {BIKE_ID}: tris={tris}, anchor_errs={errs}")
