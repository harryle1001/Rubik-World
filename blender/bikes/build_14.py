"""Build Bike 14: Xe dap gap (Brompton-style folding bike) in Blender 5.3 GPU."""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bpy
from mathutils import Vector
import bike_lib as bl


def build_bike_14(bake_atlas=True, render_dir=None):
    bl.clear_scene()
    anc = bl.load_anchor(14)

    p_yen = bl.g2b(anc["yen"])          # (0, +0.25, 0.92)
    p_lai = bl.g2b(anc["truc_lai"])     # (0, -0.35, 1.11)
    p_grip_l = bl.g2b(anc["tay_nam"][0])  # (+0.252, -0.35, 1.11)
    p_grip_r = bl.g2b(anc["tay_nam"][1])  # (-0.252, -0.35, 1.11)
    p_crank = bl.g2b(anc["dui_dia"])    # (0, -0.02, 0.22)
    p_w0 = bl.g2b(anc["banh"][0]["tam"])  # (0, -0.56, 0.22)
    p_w1 = bl.g2b(anc["banh"][1]["tam"])  # (0, +0.52, 0.22)
    r_w = anc["banh"][0]["r"]             # 0.22
    p_stand = bl.g2b(anc["chan_chong"])   # (0.07, +0.10, 0.18)

    # Materials matching 14-xe-dap-gap.jpg concept
    m_green = bl.make_material("green", bl.srgb("#2e735a"), roughness=0.38, metallic=0.25)
    m_silver = bl.make_material("silver", bl.srgb("#bfc5ca"), roughness=0.30, metallic=0.75)
    m_brass = bl.make_material("brass", bl.srgb("#c79d3a"), roughness=0.35, metallic=0.80)
    m_tire = bl.make_material("tire", bl.srgb("#25272b"), roughness=0.82, metallic=0.05)
    m_leather = bl.make_material("leather", bl.srgb("#63412c"), roughness=0.65, metallic=0.0)
    m_yellow = bl.make_material("lamp", bl.srgb("#eed246"), roughness=0.25, metallic=0.1)
    m_dark = bl.make_material("dark", bl.srgb("#2a2d33"), roughness=0.55, metallic=0.2)

    # ------------------------------------------------------------------ FRAME
    obj_frame = bl.create_part_object("frame", [m_green, m_silver, m_brass, m_tire, m_leather, m_yellow, m_dark])
    I_GREEN, I_SIL, I_BRASS, I_TIRE, I_LEATH, I_YEL, I_DARK = 0, 1, 2, 3, 4, 5, 6
    bm = bmesh.new()

    # Curved main folding beam from headtube to seat tube
    p_head_bot = Vector((0, -0.455, 0.435))
    p_head_top = Vector((0, -0.425, 0.585))
    p_seat_bot = Vector((0, -0.02, 0.22))
    p_seat_junc = Vector((0, +0.06, 0.47))
    p_seat_top = Vector((0, +0.088, 0.555))

    main_beam = bl.eval_catmull([
        Vector((0, -0.435, 0.485)),
        Vector((0, -0.32, 0.545)),
        Vector((0, -0.14, 0.555)),
        p_seat_junc,
    ], samples_per_seg=4)
    bl.add_tube(bm, main_beam, 0.021, segs=8, mat_idx=I_GREEN)
    # Gusset brace under beam
    bl.add_cylinder(bm, Vector((0, -0.435, 0.455)), Vector((0, -0.27, 0.538)), 0.012, 0.011, segs=6, mat_idx=I_GREEN)
    # Brass main folding hinge clamp
    bl.add_box(bm, Vector((0, -0.29, 0.545)), (0.048, 0.044, 0.046), mat_idx=I_BRASS)
    bl.add_cylinder(bm, Vector((-0.028, -0.29, 0.555)), Vector((0.028, -0.29, 0.555)), 0.010, segs=8, mat_idx=I_BRASS)

    # Headtube + lower handlepost stem
    bl.add_cylinder(bm, p_head_bot, p_head_top, 0.021, 0.020, segs=10, mat_idx=I_GREEN)
    bl.add_cylinder(bm, p_head_top, Vector((0, -0.385, 0.855)), 0.017, 0.015, segs=8, mat_idx=I_GREEN)
    # Handlepost folding hinge collar + brass clamp
    bl.add_cylinder(bm, Vector((0, -0.415, 0.625)), Vector((0, -0.408, 0.660)), 0.023, segs=10, mat_idx=I_GREEN)
    bl.add_box(bm, Vector((0, -0.432, 0.642)), (0.028, 0.022, 0.032), mat_idx=I_BRASS)

    # Front luggage block + fork-mounted headlight
    bl.add_box(bm, Vector((0, -0.475, 0.535)), (0.046, 0.044, 0.058), mat_idx=I_DARK)
    bl.add_cylinder(bm, Vector((0, -0.455, 0.45)), Vector((0, -0.505, 0.455)), 0.005, segs=5, mat_idx=I_SIL)
    bl.add_lamp(bm, Vector((0, -0.515, 0.460)), radius=0.024, length=0.046, mat_body=I_DARK, mat_lens=I_YEL)

    # Front fork blades hugging wheel0
    p_crown = Vector((0, -0.462, 0.432))
    bl.add_box(bm, p_crown, (0.072, 0.030, 0.026), mat_idx=I_GREEN)
    for sx in (-1, 1):
        fork_pts = bl.eval_catmull([
            Vector((sx * 0.028, p_crown.y, p_crown.z)),
            Vector((sx * 0.038, -0.505, 0.34)),
            Vector((sx * 0.042, p_w0.y, p_w0.z)),
        ], samples_per_seg=3)
        bl.add_tube(bm, fork_pts, [0.012, 0.010, 0.008], segs=6, mat_idx=I_GREEN)

    # Front fender + mudflap (from back-bottom -132 deg over top 0 deg to front +24 deg)
    bl.add_fender(bm, p_w0, r_w + 0.014, -132, 24, width=0.042, thick=0.005, segs=10, mat_idx=I_SIL, stays_to=p_w0, stay_mat=I_SIL)
    bl.add_box(bm, Vector((0, p_w0.y + 0.176, 0.062)), (0.044, 0.010, 0.075), rot_euler=(-0.35, 0, 0), mat_idx=I_DARK)

    # Seat tube + bottom bracket shell + tall silver seatpost + saddle
    bl.add_cylinder(bm, p_seat_bot, p_seat_top, 0.019, 0.018, segs=8, mat_idx=I_GREEN)
    bl.add_cylinder(bm, p_crank - Vector((0.036, 0, 0)), p_crank + Vector((0.036, 0, 0)), 0.022, segs=10, mat_idx=I_GREEN)
    bl.add_cylinder(bm, p_seat_top - Vector((0, 0, 0.01)), p_seat_top + Vector((0, 0, 0.02)), 0.022, segs=8, mat_idx=I_DARK)
    # Seatpost aimed so top lands cleanly under p_yen
    p_sp_top = p_yen + Vector((0, -0.01, -0.028))
    bl.add_cylinder(bm, p_seat_top, p_sp_top, 0.014, 0.013, segs=8, mat_idx=I_SIL)
    bl.add_saddle(bm, p_yen, length=0.23, width=0.135, thick=0.042, mat_top=I_LEATH, mat_rail=I_SIL)

    # Rear swingarm triangle + folding hinge discs
    p_piv = Vector((0, +0.10, 0.425))
    for sx in (-1, 1):
        bl.add_cylinder(bm, Vector((sx * 0.022, p_piv.y, p_piv.z)), Vector((sx * 0.034, p_piv.y, p_piv.z)), 0.024, segs=10, mat_idx=I_DARK)
        # Chainstay
        bl.add_tube(bm, [Vector((sx * 0.026, p_crank.y + 0.03, p_crank.z + 0.01)), Vector((sx * 0.044, p_w1.y, p_w1.z))], [0.010, 0.008], segs=6, mat_idx=I_GREEN)
        # Seatstay
        bl.add_tube(bm, [Vector((sx * 0.024, p_piv.y, p_piv.z)), Vector((sx * 0.044, p_w1.y, p_w1.z))], [0.009, 0.007], segs=6, mat_idx=I_GREEN)

    # Rear fender + silver rear luggage rack with twin easy-wheels
    bl.add_fender(bm, p_w1, r_w + 0.014, -125, 25, width=0.042, thick=0.005, segs=10, mat_idx=I_SIL, stays_to=p_w1, stay_mat=I_SIL)
    for sx in (-1, 1):
        rx = sx * 0.062
        bl.add_tube(bm, [
            Vector((sx * 0.028, p_piv.y, p_piv.z)),
            Vector((rx, p_w1.y - 0.14, 0.465)),
            Vector((rx, p_w1.y + 0.22, 0.420)),
            Vector((sx * 0.044, p_w1.y, p_w1.z)),
        ], 0.0055, segs=5, mat_idx=I_SIL)
        # Rear easy-wheel caster
        cw_c = Vector((rx + sx * 0.006, p_w1.y + 0.22, 0.420))
        bl.add_cylinder(bm, cw_c - Vector((0.008, 0, 0)), cw_c + Vector((0.008, 0, 0)), 0.028, segs=10, mat_idx=I_DARK)
        bl.add_cylinder(bm, cw_c - Vector((0.010, 0, 0)), cw_c + Vector((0.010, 0, 0)), 0.013, segs=8, mat_idx=I_SIL)
    for ry, rz in ((p_w1.y - 0.10, 0.462), (p_w1.y + 0.06, 0.440), (p_w1.y + 0.21, 0.420)):
        bl.add_cylinder(bm, Vector((-0.062, ry, rz)), Vector((0.062, ry, rz)), 0.005, segs=5, mat_idx=I_SIL)

    # Chain loop + rear chain tensioner + brake cable loops
    bl.add_chain_loop(bm, p_crank, 0.088, p_w1, rear_r=0.032, x_off=-0.052, mat_idx=I_DARK)
    bl.add_box(bm, Vector((-0.050, p_w1.y + 0.02, p_w1.z - 0.045)), (0.018, 0.055, 0.070), rot_euler=(0.3, 0, 0), mat_idx=I_DARK)
    # Cable loop from stem down under main tube
    cable = bl.eval_catmull([
        Vector((0.02, -0.37, 0.86)),
        Vector((0.03, -0.35, 0.50)),
        Vector((0.02, -0.15, 0.34)),
        Vector((0.02, 0.0, 0.28)),
    ], samples_per_seg=4)
    bl.add_tube(bm, cable, 0.0032, segs=4, mat_idx=I_DARK, cap_ends=False)

    bl.finalize_bmesh(bm, obj_frame)

    # ------------------------------------------------------------------ STEER
    obj_steer = bl.create_part_object("steer", [m_green, m_silver, m_brass, m_dark])
    bm_s = bmesh.new()
    p_s_bot = Vector((0, p_lai.y - 0.035, 0.855))
    p_s_top = Vector((0, p_lai.y - 0.015, 0.995))
    bl.add_cylinder(bm_s, p_s_bot, p_s_top, 0.015, 0.014, segs=8, mat_idx=0)
    bl.add_cylinder(bm_s, p_s_top - Vector((0, 0, 0.01)), p_s_top + Vector((0, 0, 0.022)), 0.018, segs=8, mat_idx=1)

    # Classic Brompton M-type riser handlebar reaching exact tay_nam
    hbar = bl.eval_catmull([
        p_grip_r,
        Vector((-0.145, p_lai.y - 0.010, p_lai.z - 0.015)),
        Vector((-0.055, p_lai.y - 0.015, 1.005)),
        Vector((0.0, p_lai.y - 0.015, 1.000)),
        Vector((+0.055, p_lai.y - 0.015, 1.005)),
        Vector((+0.145, p_lai.y - 0.010, p_lai.z - 0.015)),
        p_grip_l,
    ], samples_per_seg=3)
    bl.add_tube(bm_s, hbar, 0.011, segs=6, mat_idx=1)
    # Grips + brake levers + brass bell on right (-X)
    for sx, pg in ((1, p_grip_l), (-1, p_grip_r)):
        g_in = pg - Vector((sx * 0.095, 0, 0))
        g_out = pg + Vector((sx * 0.022, 0, 0))
        bl.add_cylinder(bm_s, g_in, g_out, 0.016, 0.016, segs=8, mat_idx=3)
        bl.add_box(bm_s, g_in - Vector((sx * 0.018, 0.025, -0.015)), (0.050, 0.014, 0.010), rot_euler=(0, 0, sx * 0.35), mat_idx=1)
    bl.add_ellipsoid(bm_s, Vector((-0.155, p_lai.y - 0.012, p_lai.z + 0.022)), (0.020, 0.020, 0.016), segs_u=10, segs_v=6, mat_idx=2)
    bl.finalize_bmesh(bm_s, obj_steer)

    # ------------------------------------------------------------------ WHEELS
    for wi, (wname, wc) in enumerate([("wheel0", p_w0), ("wheel1", p_w1)]):
        obj_w = bl.create_part_object(wname, [m_tire, m_silver, m_dark])
        bm_w = bmesh.new()
        bl.add_wheel_assembly(
            bm_w, wc, r_w,
            tire_thick=0.028, tire_width=0.032, rim_depth=0.016, rim_width=0.020,
            n_spokes=14, hub_w=0.044, hub_r=0.017,
            mat_tire=0, mat_rim=1, mat_spoke=1, mat_hub=1,
            mat_cassette=(2 if wi == 1 else None),
            u_segs=22,
        )
        bl.finalize_bmesh(bm_w, obj_w)

    # ------------------------------------------------------------------ CRANK
    obj_crank = bl.create_part_object("crank", [m_silver, m_dark])
    bm_c = bmesh.new()
    bl.add_crank_assembly(bm_c, p_crank, arm_len=0.17, pedal_x=0.15, ring_r=0.090, mat_ring=0, mat_arm=0, mat_pedal=1, spider_arms=5)
    bl.finalize_bmesh(bm_c, obj_crank)

    # ------------------------------------------------------------------ STAND
    obj_stand = bl.create_part_object("stand", [m_silver, m_dark])
    bm_st = bmesh.new()
    bl.add_stand_assembly(bm_st, p_stand, mat_metal=0, mat_foot=1)
    bl.finalize_bmesh(bm_st, obj_stand)

    parts = [obj_frame, obj_steer, bpy.data.objects["wheel0"], bpy.data.objects["wheel1"], obj_crank, obj_stand]

    if render_dir:
        bl.render_evidence_views(parts, render_dir, 14)

    if bake_atlas:
        atlas_png = os.path.join(bl.REPO_ROOT, "blender", "bikes", "tex_14.png")
        bl.bake_single_atlas(parts, atlas_png, tex_size=1024, mat_name="bike_14_mat")

    glb_path = os.path.join(bl.OUT_GLB_DIR, "14.glb")
    bl.export_bike_glb(parts, glb_path)
    stats = bl.verify_bike(parts, 14, glb_path)
    return stats


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--no-bake", action="store_true")
    p.add_argument("--render-dir", default=None)
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    build_bike_14(bake_atlas=not args.no_bake, render_dir=args.render_dir)
