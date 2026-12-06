"""Bike 12: Xe đạp nằm (Recumbent) — blue boom frame, front crankset, reclined orange bucket seat, tiller steering."""
import os
import sys
import math
from mathutils import Vector

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if THIS_DIR not in sys.path:
    sys.path.insert(0, THIS_DIR)

import bike_common as bc
import bike_preview_mats as pm

BIKE_ID = "12"


def _add_recumbent_seat(bm, yen_bl):
    """Contoured reclined bucket seat whose cushion top sits near yen_bl (0, 0.20, 0.38)."""
    p = Vector(yen_bl)
    # Profile stations along Y-Z: pan top at yen_bl.z (= 0.38), backrest clears wheel1 (y=0.60, r=0.34)
    stations = [
        (p.y - 0.16, p.z - 0.022, 0.30, 0.036),
        (p.y - 0.05, p.z - 0.030, 0.34, 0.038),
        (p.y + 0.04, p.z - 0.008, 0.34, 0.038),
        (p.y + 0.10, p.z + 0.18,  0.32, 0.038),
        (p.y + 0.17, p.z + 0.36,  0.28, 0.036),
        (p.y + 0.23, p.z + 0.53,  0.21, 0.034),
    ]
    rings = []
    for idx, (yy, zz, w, th) in enumerate(stations):
        hw = w * 0.5
        ht = th * 0.5
        # Direction along spine to tilt thickness normal
        if idx < len(stations) - 1:
            dy = stations[idx + 1][0] - yy
            dz = stations[idx + 1][1] - zz
        else:
            dy = yy - stations[idx - 1][0]
            dz = zz - stations[idx - 1][1]
        tvec = Vector((0.0, dy, dz)).normalized()
        nvec = Vector((0.0, -tvec.z, tvec.y)).normalized()  # upward/forward normal
        c = Vector((0.0, yy, zz))
        # Slightly cupped bucket cross section (sides raised along nvec)
        pts = [
            c + Vector((-hw, 0, 0)) + nvec * (ht * 1.35),
            c + Vector((-hw * 0.5, 0, 0)) + nvec * (ht * 0.9),
            c + Vector((hw * 0.5, 0, 0)) + nvec * (ht * 0.9),
            c + Vector((hw, 0, 0)) + nvec * (ht * 1.35),
            c + Vector((hw * 0.85, 0, 0)) - nvec * ht,
            c - nvec * ht,
            c + Vector((-hw * 0.85, 0, 0)) - nvec * ht,
        ]
        rings.append([bm.verts.new(pt) for pt in pts])
    m = len(rings[0])
    for k in range(len(rings) - 1):
        a, b = rings[k], rings[k + 1]
        for j in range(m):
            jn = (j + 1) % m
            bm.faces.new((a[j], b[j], b[jn], a[jn]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])


def build():
    anc = bc.load_anchors(BIKE_ID)
    w0 = bc.to_bl(anc["banh"][0]["tam"])   # front (0, -0.75, 0.34)
    w1 = bc.to_bl(anc["banh"][1]["tam"])   # rear  (0, +0.60, 0.34)
    r0 = anc["banh"][0]["r"]               # 0.34
    r1 = anc["banh"][1]["r"]               # 0.34
    crank_c = bc.to_bl(anc["dui_dia"])     # (0, -0.85, 0.48)
    yen = bc.to_bl(anc["yen"])             # (0, +0.20, 0.38)
    truc = bc.to_bl(anc["truc_lai"])       # (0, -0.10, 0.68)
    grip_l = bc.to_bl(anc["tay_nam"][0])   # (+0.252, -0.10, 0.68)
    grip_r = bc.to_bl(anc["tay_nam"][1])   # (-0.252, -0.10, 0.68)
    stand_a = bc.to_bl(anc["chan_chong"])  # (0.07, -0.73, 0.44)

    objs = {}

    # ── 1. FRAME ──────────────────────────────────────────────────────────
    mb = pm.MatBmesh()
    m_blue = mb.mat("rec_blue", "#3b6eb5", 0.38)
    m_orange = mb.mat("rec_orange", "#c45e33", 0.50)
    m_dark = mb.mat("rec_dark", "#252429", 0.52, 0.2)
    m_gold = mb.mat("rec_gold", "#c79a44", 0.30, 0.7)
    m_metal = mb.mat("rec_metal", "#b8bac2", 0.28, 0.85)
    m_chain = mb.mat("rec_chain", "#48454f", 0.4, 0.7)

    # Blue monotube main frame routed cleanly UNDER the bucket seat + black front boom out to crank_c
    ht_bot = Vector((0.0, -0.60, 0.40))
    ht_top = Vector((0.0, -0.56, 0.58))
    boom_join = Vector((0.0, -0.64, 0.48))
    seat_under = Vector((0.0, 0.24, 0.30))

    mb.run(m_blue, bc.add_spline_tube, [
        seat_under,
        Vector((0.0, -0.02, 0.36)),
        Vector((0.0, -0.35, 0.42)),
        boom_join,
    ], 0.026, steps_per_seg=3, seg=10)
    mb.run(m_dark, bc.add_tube, boom_join, crank_c, 0.024, 0.023, seg=8)
    mb.run(m_blue, bc.add_tube, ht_bot, ht_top, 0.026, 0.026, seg=10)

    # Under-frame truss + seat mount + rear stays + backrest struts (all below seat pan, zero clipping)
    truss_mid = Vector((0.0, -0.05, 0.27))
    mb.run(m_dark, bc.add_tube, Vector((0.0, -0.54, 0.45)), truss_mid, 0.015, 0.015, seg=6)
    mb.run(m_dark, bc.add_tube, truss_mid, seat_under, 0.016, 0.016, seg=6)
    mb.run(m_dark, bc.add_tube, Vector((0.0, 0.18, 0.33)), seat_under, 0.018, 0.018, seg=6)

    for s in (-1, 1):
        drop = w1 + Vector((s * 0.064, 0.0, 0.0))
        mb.run(m_dark, bc.add_tube, truss_mid + Vector((s * 0.02, 0.0, 0.0)), drop, 0.013, 0.011, seg=6)
        mb.run(m_blue, bc.add_tube, seat_under + Vector((s * 0.026, 0.0, 0.01)), drop, 0.015, 0.012, seg=6)
        # Seat backrest support struts attached cleanly behind seat back (outside wheel1)
        mb.run(m_dark, bc.add_tube, drop + Vector((0, -0.02, 0.02)), Vector((s * 0.065, 0.38, 0.72)), 0.010, 0.010, seg=6)
        # Front rigid fork
        mb.run(m_dark, bc.add_tube, ht_bot + Vector((s * 0.056, 0.0, 0.01)), w0 + Vector((s * 0.056, 0.0, 0.0)), 0.017, 0.014, seg=8)
    mb.run(m_dark, bc.add_box, ht_bot + Vector((0, -0.005, 0.005)), (0.132, 0.032, 0.024))

    # Terracotta/orange contoured bucket recumbent seat
    mb.run(m_orange, _add_recumbent_seat, yen)

    # Gold idler pulley under boom + long recumbent chain (-X right side) + cassette/derailleur
    idler = Vector((-0.060, -0.44, 0.41))
    mb.run(m_gold, bc.add_disc, idler, 0.026, 0.014, axis="X", seg=10)
    mb.run(m_gold, bc.add_disc, Vector((-0.060, -0.05, 0.30)), 0.024, 0.014, axis="X", seg=10)
    # Chain runs: crank_c -> idler -> rear cassette (top) and crank_c -> under pulley -> rear derailleur (bottom)
    mb.run(m_chain, bc.add_tube, crank_c + Vector((-0.060, 0, 0.088)), idler + Vector((0, 0, 0.022)), 0.005, 0.005, seg=4)
    mb.run(m_chain, bc.add_tube, idler + Vector((0, 0, 0.022)), w1 + Vector((-0.060, 0, 0.054)), 0.005, 0.005, seg=4)
    mb.run(m_chain, bc.add_tube, crank_c + Vector((-0.060, 0, -0.088)), Vector((-0.060, -0.05, 0.276)), 0.005, 0.005, seg=4)
    mb.run(m_chain, bc.add_tube, Vector((-0.060, -0.05, 0.276)), w1 + Vector((-0.060, 0, -0.052)), 0.005, 0.005, seg=4)

    for rr, dx in ((0.082, -0.052), (0.060, -0.058), (0.042, -0.064)):
        mb.run(m_metal, bc.add_disc, w1 + Vector((dx, 0.0, 0.0)), rr, 0.006, axis="X", seg=10)
    mb.run(m_dark, pm.add_derailleur, w1, xs=-0.068)

    # Brake cable looping smoothly from tiller down to headtube
    mb.run(m_dark, bc.add_spline_tube, [
        truc + Vector((0.05, -0.03, -0.02)),
        Vector((0.04, -0.32, 0.72)),
        ht_top + Vector((0.03, -0.02, -0.02)),
    ], 0.0045, steps_per_seg=4, seg=4)

    objs["frame"] = mb.to_object("frame")

    # ── 2. STEER (long recumbent tiller sweeping from headtube back to truc_lai) ─
    mb_s = pm.MatBmesh()
    ms_dark = mb_s.mat("rec_dark", "#252429", 0.52, 0.2)
    ms_gold = mb_s.mat("rec_gold", "#c79a44", 0.30, 0.7)
    ms_white = mb_s.mat("rec_white", "#ecebe4", 0.45)

    # Clamp at headtube top sweeping back to truc_lai -> riser bar to exact grip_l/grip_r
    mb_s.run(ms_gold, bc.add_disc, ht_top + Vector((0, 0.005, 0.025)), 0.022, 0.036, axis="Z", seg=8)
    mb_s.run(ms_dark, bc.add_spline_tube, [
        ht_top + Vector((0.0, 0.005, 0.03)),
        Vector((0.0, -0.36, 0.65)),
        Vector((0.0, truc.y - 0.02, truc.z - 0.01)),
    ], 0.014, steps_per_seg=3, seg=8)
    mb_s.run(ms_dark, bc.add_spline_tube, [
        grip_r,
        Vector((-0.14, truc.y - 0.015, truc.z - 0.005)),
        Vector((0.0, truc.y - 0.02, truc.z - 0.01)),
        Vector((0.14, truc.y - 0.015, truc.z - 0.005)),
        grip_l,
    ], 0.012, steps_per_seg=3, seg=8)
    for s, gp in ((1, grip_l), (-1, grip_r)):
        gdir = Vector((s * 0.88, 0.46, 0.0)).normalized()
        mb_s.run(ms_white, pm.add_handlebar_grip, gp, gdir, length=0.105, r=0.018)
        mb_s.run(ms_gold, pm.add_brake_lever, gp - gdir * 0.065 + Vector((0.0, -0.018, -0.012)),
                 Vector((0.0, -1.0, -0.15)), Vector((s * 0.65, -0.4, -0.2)))

    objs["steer"] = mb_s.to_object("steer")

    # ── 3. WHEELS (disc brake rotors on both wheels per concept) ───────────
    for nm, wc, rr in (("wheel0", w0, r0), ("wheel1", w1, r1)):
        mb_w = pm.MatBmesh()
        mw_tire = mb_w.mat("rec_tire", "#29272d", 0.85)
        mw_rim = mb_w.mat("rec_metal", "#b8bac2", 0.28, 0.85)
        tire_r = 0.028
        R_center = rr - tire_r
        R_rim = R_center - tire_r * 0.68
        hub_w = 0.086
        mb_w.run(mw_tire, bc.add_torus_yz, wc, R_center, tire_r, seg_maj=22, seg_min=6, sx=1.0)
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
        mb_w.run(mw_rim, bc.add_disc, wc + Vector((0.050, 0.0, 0.0)), 0.095, 0.006, axis="X", seg=12)
        objs[nm] = mb_w.to_object(nm)

    # ── 4. CRANK (at front boom crank_c) ──────────────────────────────────
    mb_c = pm.MatBmesh()
    mc_dark = mb_c.mat("rec_dark", "#252429", 0.45, 0.4)
    mc_metal = mb_c.mat("rec_metal", "#b8bac2", 0.28, 0.85)
    mb_c.run(mc_dark, bc.add_disc, crank_c + Vector((-0.058, 0.0, 0.0)), 0.090, 0.010, axis="X", seg=12)
    mb_c.run(mc_dark, bc.add_disc, crank_c, 0.025, 0.15, axis="X", seg=8)
    for side, ang in ((1, 0.0), (-1, math.pi)):
        dx = side * 0.075
        p_hub = crank_c + Vector((dx, 0.0, 0.0))
        dy = -math.cos(ang) * 0.165
        dz = math.sin(ang) * 0.165
        p_end = crank_c + Vector((dx, dy, dz))
        mb_c.run(mc_dark, bc.add_tube, p_hub, p_end, 0.015, 0.012, seg=6)
        px = side * (0.075 + 0.092 * 0.68)
        mb_c.run(mc_metal, bc.add_tube, p_end, crank_c + Vector((px, dy, dz)), 0.008, 0.008, seg=4)
        mb_c.run(mc_dark, bc.add_box, crank_c + Vector((px, dy, dz)), (0.092, 0.080, 0.022))
    objs["crank"] = mb_c.to_object("crank")

    # ── 5. STAND ──────────────────────────────────────────────────────────
    mb_st = pm.MatBmesh()
    mst_dark = mb_st.mat("rec_dark", "#252429", 0.5, 0.4)
    mb_st.run(mst_dark, bc.add_kickstand, stand_a, foot_y_off=0.06, foot_x_off=0.10)
    objs["stand"] = mb_st.to_object("stand")

    return anc, objs


if __name__ == "__main__":
    bc.clear_scene()
    anc, objs = build()
    errs = bc.verify_anchors(BIKE_ID, objs)
    tris = bc.count_tris(list(objs.values()))
    print(f"Bike {BIKE_ID}: tris={tris}, anchor_errs={errs}")
