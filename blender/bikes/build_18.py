"""Build Bike 18: Velomobile (3-wheel aerodynamic teardrop shell, no stand) in Blender 5.3 GPU."""
import argparse
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bpy
from mathutils import Vector
import bike_lib as bl


def _build_velomobile_shell(bm, mat_yel, mat_red, mat_dark, mat_glass, mat_light, mat_amber):
    """Sculpt streamlined teardrop velomobile shell matching 18-velomobile.jpg and 18-ref.obj bounds."""
    # Longitudinal stations: (y, half_width, z_bottom, z_top, cockpit_dip)
    # Front nose is -Y (-1.29), tail is +Y (+1.20). Front wheels at x=±0.42, y=-0.75, r=0.34.
    # Rear wheel at x=0, y=+0.60, r=0.34.
    stations = [
        (-1.29, 0.06, 0.37, 0.45, 0.0),   # rounded nose tip
        (-1.22, 0.22, 0.26, 0.56, 0.0),   # nose cone
        (-1.04, 0.40, 0.17, 0.67, 0.0),   # ahead of front wheels
        (-0.75, 0.34, 0.16, 0.72, 0.0),   # narrowed waist between front wheel wells
        (-0.48, 0.48, 0.15, 0.73, 0.0),   # behind front wheel wells
        (-0.28, 0.50, 0.15, 0.71, 0.20),  # cockpit front rim
        (-0.04, 0.48, 0.15, 0.69, 0.30),  # cockpit mid
        (+0.18, 0.46, 0.16, 0.74, 0.24),  # cockpit rear rim
        (+0.30, 0.44, 0.17, 0.94, 0.0),   # headrest fairing peak!
        (+0.58, 0.38, 0.20, 0.89, 0.0),   # upper body over rear wheel
        (+0.88, 0.28, 0.25, 0.77, 0.0),   # tapering tail
        (+1.12, 0.14, 0.32, 0.63, 0.0),   # tail near end
        (+1.22, 0.03, 0.42, 0.52, 0.0),   # streamlined tail edge
    ]

    # 16 cross-section angles so a crisp horizontal belt band (k=3 & k=12) carries the red stripe!
    n_c = 16
    rings = []
    for y, hw, zb, zt, dip in stations:
        zm = 0.5 * (zb + zt)
        hh = 0.5 * (zt - zb)
        ring = []
        for k in range(n_c):
            ang = 2.0 * math.pi * k / n_c
            sx = math.sin(ang)
            cz = math.cos(ang)
            x = sx * hw
            z = zm + cz * hh
            if cz < 0:
                z = zm + (cz * 0.88 - 0.10 * (1.0 - sx * sx)) * hh
                z = max(zb, z)
            if dip > 0 and cz > 0.35 and abs(sx) < 0.72:
                w = max(0.0, (cz - 0.35) / 0.65) * max(0.0, 1.0 - (abs(sx) / 0.72) ** 2)
                z -= dip * w
            if y > 0.25 and y < 0.95 and cz < -0.45 and abs(sx) < 0.35:
                z = max(z, 0.52)
            ring.append(bm.verts.new(Vector((x, y, z))))
        rings.append(ring)

    # Skin lofted rings with red racing stripe along upper-flank belt (k=3 on +X side, k=12 on -X side)
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(n_c):
            kn = (k + 1) % n_c
            f = bm.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
            f.smooth = True
            ang_mid = 2.0 * math.pi * ((k + 0.5) % n_c) / n_c
            cz = math.cos(ang_mid)
            if stations[i][4] > 0.15 and stations[i + 1][4] > 0.15 and cz > 0.45:
                f.material_index = mat_dark
            elif i == 0:
                f.material_index = mat_red
            elif k in (3, 12) or (i == 1 and cz > -0.25 and cz < 0.55):
                f.material_index = mat_red
            elif i == len(rings) - 2 and abs(math.sin(ang_mid)) < 0.40:
                f.material_index = mat_red
            else:
                f.material_index = mat_yel

    f_nose = bm.faces.new(list(reversed(rings[0])))
    f_nose.material_index = mat_red
    f_tail = bm.faces.new(rings[-1])
    f_tail.material_index = mat_red

    # Curved tinted windshield visor seated directly on front cockpit rim (y=-0.28..0.32, z=0.63..0.82)
    visor_pts_bot = [
        Vector((-0.24, -0.20, 0.63)),
        Vector((-0.14, -0.27, 0.65)),
        Vector((0.0, -0.29, 0.66)),
        Vector((+0.14, -0.27, 0.65)),
        Vector((+0.24, -0.20, 0.63)),
    ]
    visor_pts_top = [
        Vector((-0.20, -0.18, 0.72)),
        Vector((-0.12, -0.23, 0.80)),
        Vector((0.0, -0.25, 0.83)),
        Vector((+0.12, -0.23, 0.80)),
        Vector((+0.20, -0.18, 0.72)),
    ]
    for i in range(len(visor_pts_bot) - 1):
        v0 = bm.verts.new(visor_pts_bot[i])
        v1 = bm.verts.new(visor_pts_bot[i + 1])
        v2 = bm.verts.new(visor_pts_top[i + 1])
        v3 = bm.verts.new(visor_pts_top[i])
        fv = bm.faces.new((v0, v1, v2, v3))
        fv.material_index = mat_glass
        fv.smooth = True

    # Side rearview mirrors anchored cleanly on cockpit rim
    for sx in (-1, 1):
        bl.add_cylinder(bm, Vector((sx * 0.30, -0.20, 0.65)), Vector((sx * 0.34, -0.20, 0.71)), 0.008, segs=5, mat_idx=mat_yel)
        bl.add_ellipsoid(bm, Vector((sx * 0.35, -0.20, 0.73)), (0.030, 0.042, 0.022), segs_u=8, segs_v=6, mat_idx=mat_yel)
    # Headrest cushion & seat pad
    bl.add_box(bm, Vector((0, +0.23, 0.80)), (0.16, 0.07, 0.16), rot_euler=(-0.15, 0, 0), mat_idx=mat_dark)
    bl.add_box(bm, Vector((0, +0.20, 0.38)), (0.28, 0.26, 0.06), mat_idx=mat_dark)

    # Front nose central round headlight + twin amber turn signals
    bl.add_ellipsoid(bm, Vector((0, -1.29, 0.41)), (0.044, 0.022, 0.044), segs_u=10, segs_v=6, mat_idx=mat_light)
    for sx in (-1, 1):
        bl.add_ellipsoid(bm, Vector((sx * 0.15, -1.21, 0.44)), (0.022, 0.018, 0.018), segs_u=8, segs_v=5, mat_idx=mat_amber)


def build_bike_18(bake_atlas=True, render_dir=None):
    bl.clear_scene()
    anc = bl.load_anchor(18)

    p_lai = bl.g2b(anc["truc_lai"])      # (0, -0.10, 0.68)
    p_grip_l = bl.g2b(anc["tay_nam"][0]) # (+0.252, -0.10, 0.68)
    p_grip_r = bl.g2b(anc["tay_nam"][1]) # (-0.252, -0.10, 0.68)
    p_crank = bl.g2b(anc["dui_dia"])     # (0, -0.85, 0.48)
    p_w0 = bl.g2b(anc["banh"][0]["tam"]) # (-0.42, -0.75, 0.34)
    p_w1 = bl.g2b(anc["banh"][1]["tam"]) # (+0.42, -0.75, 0.34)
    p_w2 = bl.g2b(anc["banh"][2]["tam"]) # (0, +0.60, 0.34)
    r_w = anc["banh"][0]["r"]            # 0.34

    # Materials matching 18-velomobile.jpg
    m_yel = bl.make_material("velo_yellow", bl.srgb("#f4c42a"), roughness=0.22, metallic=0.15)
    m_red = bl.make_material("velo_red", bl.srgb("#d83c2c"), roughness=0.28, metallic=0.15)
    m_dark = bl.make_material("dark", bl.srgb("#25272b"), roughness=0.65, metallic=0.15)
    m_glass = bl.make_material("visor", bl.srgb("#7c8796"), roughness=0.15, metallic=0.35)
    m_light = bl.make_material("headlight", bl.srgb("#f8f3dc"), roughness=0.15, metallic=0.10)
    m_amber = bl.make_material("amber", bl.srgb("#eb9426"), roughness=0.25, metallic=0.10)
    m_tire = bl.make_material("tire", bl.srgb("#25272b"), roughness=0.85, metallic=0.04)
    m_silver = bl.make_material("silver", bl.srgb("#bfc5ca"), roughness=0.28, metallic=0.78)

    # ------------------------------------------------------------------ FRAME (Shell)
    obj_frame = bl.create_part_object("frame", [m_yel, m_red, m_dark, m_glass, m_light, m_amber])
    bm = bmesh.new()
    _build_velomobile_shell(bm, 0, 1, 2, 3, 4, 5)
    bl.finalize_bmesh(bm, obj_frame)

    # ------------------------------------------------------------------ STEER (Cockpit controls)
    obj_steer = bl.create_part_object("steer", [m_dark, m_silver])
    bm_s = bmesh.new()
    bl.add_cylinder(bm_s, p_lai - Vector((0, 0, 0.14)), p_lai, 0.014, segs=8, mat_idx=1)
    bl.add_tube(bm_s, [p_grip_r, p_lai, p_grip_l], 0.011, segs=6, mat_idx=1)
    for sx, pg in ((1, p_grip_l), (-1, p_grip_r)):
        bl.add_cylinder(bm_s, pg - Vector((sx * 0.06, 0, 0)), pg + Vector((sx * 0.02, 0, 0)), 0.015, segs=6, mat_idx=0)
    bl.finalize_bmesh(bm_s, obj_steer)

    # ------------------------------------------------------------------ WHEELS (3 wheels)
    for wi, (wname, wc) in enumerate([("wheel0", p_w0), ("wheel1", p_w1), ("wheel2", p_w2)]):
        obj_w = bl.create_part_object(wname, [m_tire, m_silver, m_dark])
        bm_w = bmesh.new()
        bl.add_wheel_assembly(
            bm_w, wc, r_w,
            tire_thick=0.026, tire_width=0.028, rim_depth=0.018, rim_width=0.020,
            n_spokes=12, hub_w=0.042, hub_r=0.022,
            mat_tire=0, mat_rim=1, mat_spoke=1, mat_hub=2,
            mat_disc=(1 if wi < 2 else None),
            u_segs=20,
        )
        bl.finalize_bmesh(bm_w, obj_w)

    # ------------------------------------------------------------------ CRANK (Recumbent pedals inside nose)
    obj_crank = bl.create_part_object("crank", [m_silver, m_dark])
    bm_c = bmesh.new()
    bl.add_crank_assembly(bm_c, p_crank, arm_len=0.17, pedal_x=0.15, ring_r=0.080, mat_ring=0, mat_arm=0, mat_pedal=1, spider_arms=5)
    bl.finalize_bmesh(bm_c, obj_crank)

    parts = [obj_frame, obj_steer, bpy.data.objects["wheel0"], bpy.data.objects["wheel1"], bpy.data.objects["wheel2"], obj_crank]

    if render_dir:
        bl.render_evidence_views(parts, render_dir, 18)

    if bake_atlas:
        atlas_png = os.path.join(bl.REPO_ROOT, "blender", "bikes", "tex_18.png")
        bl.bake_single_atlas(parts, atlas_png, tex_size=1024, mat_name="bike_18_mat")

    glb_path = os.path.join(bl.OUT_GLB_DIR, "18.glb")
    bl.export_bike_glb(parts, glb_path)
    return bl.verify_bike(parts, 18, glb_path)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--no-bake", action="store_true")
    p.add_argument("--render-dir", default=None)
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    build_bike_18(bake_atlas=not args.no_bake, render_dir=args.render_dir)
