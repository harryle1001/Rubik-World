"""Build Bike 15: Cruiser bai bien (Beach Cruiser) in Blender 5.3 GPU."""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bpy
from mathutils import Vector
import bike_lib as bl


def build_bike_15(bake_atlas=True, render_dir=None):
    bl.clear_scene()
    anc = bl.load_anchor(15)

    p_yen = bl.g2b(anc["yen"])           # (0, +0.26, 0.86)
    p_lai = bl.g2b(anc["truc_lai"])      # (0, -0.30, 1.11)
    p_grip_l = bl.g2b(anc["tay_nam"][0]) # (+0.3024, -0.1992, 1.1604)
    p_grip_r = bl.g2b(anc["tay_nam"][1]) # (-0.3024, -0.1992, 1.1604)
    p_crank = bl.g2b(anc["dui_dia"])     # (0, -0.02, 0.34)
    p_w0 = bl.g2b(anc["banh"][0]["tam"]) # (0, -0.56, 0.34)
    p_w1 = bl.g2b(anc["banh"][1]["tam"]) # (0, +0.52, 0.34)
    r_w = anc["banh"][0]["r"]            # 0.34
    p_stand = bl.g2b(anc["chan_chong"])  # (0.07, +0.10, 0.30)

    # Materials matching 15-cruiser-bai-bien.jpg
    m_mint = bl.make_material("mint", bl.srgb("#6fc29c"), roughness=0.35, metallic=0.18)
    m_silver = bl.make_material("silver", bl.srgb("#c5cacf"), roughness=0.25, metallic=0.80)
    m_tire = bl.make_material("tire", bl.srgb("#2b2b2f"), roughness=0.85, metallic=0.04)
    m_cream = bl.make_material("whitewall", bl.srgb("#efe8d2"), roughness=0.72, metallic=0.0)
    m_leather = bl.make_material("leather", bl.srgb("#6b442b"), roughness=0.62, metallic=0.0)
    m_brass = bl.make_material("brass", bl.srgb("#cfa13a"), roughness=0.35, metallic=0.80)
    m_yellow = bl.make_material("lamp", bl.srgb("#f2d248"), roughness=0.25, metallic=0.1)
    m_dark = bl.make_material("dark", bl.srgb("#2d2f34"), roughness=0.60, metallic=0.15)

    # ------------------------------------------------------------------ FRAME
    obj_frame = bl.create_part_object("frame", [m_mint, m_silver, m_leather, m_yellow, m_dark])
    I_MINT, I_SIL, I_LEATH, I_YEL, I_DARK = 0, 1, 2, 3, 4
    bm = bmesh.new()

    p_head_bot = Vector((0, -0.44, 0.62))
    p_head_top = Vector((0, -0.39, 0.80))
    p_seat_top = Vector((0, +0.16, 0.70))

    # Headtube + bullet headlight
    bl.add_cylinder(bm, p_head_bot, p_head_top, 0.021, 0.020, segs=10, mat_idx=I_MINT)
    bl.add_cylinder(bm, Vector((0, -0.43, 0.72)), Vector((0, -0.47, 0.73)), 0.006, segs=5, mat_idx=I_SIL)
    bl.add_ellipsoid(bm, Vector((0, -0.495, 0.735)), (0.028, 0.038, 0.028), segs_u=10, segs_v=6, mat_idx=I_YEL)
    bl.add_ellipsoid(bm, Vector((0, -0.526, 0.735)), (0.023, 0.010, 0.023), segs_u=10, segs_v=5, mat_idx=I_SIL)

    # Signature sweeping cantilever twin top tubes + S-curved downtube
    top_arch = bl.eval_catmull([
        Vector((0, -0.395, 0.775)),
        Vector((0, -0.14, 0.785)),
        Vector((0, +0.135, 0.675)),
    ], samples_per_seg=5)
    bl.add_tube(bm, top_arch, 0.017, segs=8, mat_idx=I_MINT)

    # Second cantilever arch connects cleanly from headtube into seat tube at (0, +0.09, 0.56)
    mid_arch = bl.eval_catmull([
        Vector((0, -0.415, 0.71)),
        Vector((0, -0.15, 0.735)),
        Vector((0, +0.09, 0.56)),
    ], samples_per_seg=5)
    bl.add_tube(bm, mid_arch, 0.013, segs=6, mat_idx=I_MINT)

    down_tube = bl.eval_catmull([
        Vector((0, -0.435, 0.645)),
        Vector((0, -0.24, 0.54)),
        Vector((0, -0.12, 0.40)),
        p_crank,
    ], samples_per_seg=4)
    bl.add_tube(bm, down_tube, 0.020, segs=8, mat_idx=I_MINT)

    # Seat tube + bottom bracket + silver seatpost + sprung brown leather saddle
    bl.add_cylinder(bm, p_crank, p_seat_top, 0.018, 0.017, segs=8, mat_idx=I_MINT)
    bl.add_cylinder(bm, p_crank - Vector((0.036, 0, 0)), p_crank + Vector((0.036, 0, 0)), 0.022, segs=10, mat_idx=I_MINT)
    p_sp_top = p_yen + Vector((0, -0.01, -0.035))
    bl.add_cylinder(bm, p_seat_top, p_sp_top, 0.013, segs=8, mat_idx=I_SIL)
    bl.add_saddle(bm, p_yen, length=0.26, width=0.185, thick=0.052, mat_top=I_LEATH, mat_rail=I_SIL, springs=True)

    # Curved front fork + mint front fender
    bl.add_box(bm, p_head_bot - Vector((0, 0.01, 0.01)), (0.078, 0.030, 0.026), mat_idx=I_MINT)
    for sx in (-1, 1):
        fk = bl.eval_catmull([
            Vector((sx * 0.032, p_head_bot.y - 0.01, p_head_bot.z)),
            Vector((sx * 0.042, -0.50, 0.49)),
            Vector((sx * 0.044, p_w0.y, p_w0.z)),
        ], samples_per_seg=3)
        bl.add_tube(bm, fk, [0.012, 0.010, 0.008], segs=6, mat_idx=I_MINT)
    bl.add_fender(bm, p_w0, r_w + 0.014, -125, 32, width=0.050, thick=0.006, segs=11, mat_idx=I_MINT, stays_to=p_w0, stay_mat=I_SIL)

    # Rear curved seatstays & chainstays + mint rear fender
    for sx in (-1, 1):
        ss = bl.eval_catmull([
            Vector((sx * 0.018, +0.13, 0.675)),
            Vector((sx * 0.034, +0.34, 0.54)),
            Vector((sx * 0.044, p_w1.y, p_w1.z)),
        ], samples_per_seg=3)
        bl.add_tube(bm, ss, 0.009, segs=6, mat_idx=I_MINT)
        bl.add_tube(bm, [Vector((sx * 0.025, p_crank.y + 0.03, p_crank.z)), Vector((sx * 0.044, p_w1.y, p_w1.z))], 0.010, segs=6, mat_idx=I_MINT)
    bl.add_fender(bm, p_w1, r_w + 0.014, -125, 35, width=0.050, thick=0.006, segs=11, mat_idx=I_MINT, stays_to=p_w1, stay_mat=I_SIL)

    # Mint green swept chainguard + chain lower run
    bl.add_ellipsoid(bm, Vector((-0.062, p_crank.y, p_crank.z + 0.035)), (0.014, 0.105, 0.068), segs_u=10, segs_v=6, mat_idx=I_MINT)
    bl.add_box(bm, Vector((-0.060, p_crank.y + 0.27, p_crank.z + 0.055)), (0.018, 0.46, 0.048), rot_euler=(-0.06, 0, 0), mat_idx=I_MINT)
    bl.add_chain_loop(bm, p_crank, 0.085, p_w1, rear_r=0.032, x_off=-0.055, mat_idx=I_DARK)

    bl.finalize_bmesh(bm, obj_frame)

    # ------------------------------------------------------------------ STEER
    obj_steer = bl.create_part_object("steer", [m_silver, m_leather, m_brass])
    bm_s = bmesh.new()
    p_stem_bot = Vector((0, -0.39, 0.80))
    p_stem_top = Vector((0, p_lai.y, p_lai.z))
    bl.add_cylinder(bm_s, p_stem_bot, p_stem_top, 0.013, segs=8, mat_idx=0)
    bl.add_cylinder(bm_s, p_stem_top, p_stem_top + Vector((0, 0.05, 0.02)), 0.013, segs=8, mat_idx=0)

    # Swept-back wide beach cruiser handlebars reaching exact tay_nam
    hbar = bl.eval_catmull([
        p_grip_r,
        Vector((-0.24, p_lai.y + 0.04, p_lai.z + 0.045)),
        Vector((-0.11, p_lai.y + 0.02, p_lai.z + 0.035)),
        p_stem_top + Vector((0, 0.04, 0.02)),
        Vector((+0.11, p_lai.y + 0.02, p_lai.z + 0.035)),
        Vector((+0.24, p_lai.y + 0.04, p_lai.z + 0.045)),
        p_grip_l,
    ], samples_per_seg=3)
    bl.add_tube(bm_s, hbar, 0.011, segs=6, mat_idx=0)
    for sx, pg in ((1, p_grip_l), (-1, p_grip_r)):
        g_in = pg - Vector((sx * 0.06, -0.06, 0.005))
        g_out = pg + Vector((sx * 0.02, -0.02, -0.002))
        bl.add_cylinder(bm_s, g_in, g_out, 0.017, segs=8, mat_idx=1)
    bl.add_ellipsoid(bm_s, Vector((-0.20, p_lai.y + 0.03, p_lai.z + 0.068)), (0.022, 0.022, 0.017), segs_u=10, segs_v=6, mat_idx=2)
    bl.finalize_bmesh(bm_s, obj_steer)

    # ------------------------------------------------------------------ WHEELS
    for wi, (wname, wc) in enumerate([("wheel0", p_w0), ("wheel1", p_w1)]):
        obj_w = bl.create_part_object(wname, [m_tire, m_cream, m_silver])
        bm_w = bmesh.new()
        bl.add_wheel_assembly(
            bm_w, wc, r_w,
            tire_thick=0.038, tire_width=0.044, rim_depth=0.018, rim_width=0.028,
            n_spokes=14, hub_w=0.046, hub_r=0.018,
            mat_tire=0, mat_rim=2, mat_spoke=2, mat_hub=2,
            whitewall_mat=1, u_segs=22,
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
        bl.render_evidence_views(parts, render_dir, 15)

    if bake_atlas:
        atlas_png = os.path.join(bl.REPO_ROOT, "blender", "bikes", "tex_15.png")
        bl.bake_single_atlas(parts, atlas_png, tex_size=1024, mat_name="bike_15_mat")

    glb_path = os.path.join(bl.OUT_GLB_DIR, "15.glb")
    bl.export_bike_glb(parts, glb_path)
    return bl.verify_bike(parts, 15, glb_path)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--no-bake", action="store_true")
    p.add_argument("--render-dir", default=None)
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    build_bike_15(bake_atlas=not args.no_bake, render_dir=args.render_dir)
