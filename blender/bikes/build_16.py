"""Build Bike 16: Xe Fixie (Track bike with deep-V pink rims and bullhorn bars) in Blender 5.3 GPU."""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bpy
from mathutils import Vector
import bike_lib as bl


def build_bike_16(bake_atlas=True, render_dir=None):
    bl.clear_scene()
    anc = bl.load_anchor(16)

    p_yen = bl.g2b(anc["yen"])           # (0, +0.26, 0.92)
    p_lai = bl.g2b(anc["truc_lai"])      # (0, -0.43, 0.96)
    p_grip_l = bl.g2b(anc["tay_nam"][0]) # (+0.252, -0.43, 0.96)
    p_grip_r = bl.g2b(anc["tay_nam"][1]) # (-0.252, -0.43, 0.96)
    p_crank = bl.g2b(anc["dui_dia"])     # (0, -0.02, 0.34)
    p_w0 = bl.g2b(anc["banh"][0]["tam"]) # (0, -0.56, 0.34)
    p_w1 = bl.g2b(anc["banh"][1]["tam"]) # (0, +0.52, 0.34)
    r_w = anc["banh"][0]["r"]            # 0.34
    p_stand = bl.g2b(anc["chan_chong"])  # (0.07, +0.10, 0.30)

    # Materials matching 16-fixie.jpg
    m_white = bl.make_material("pearl_white", bl.srgb("#ecebe4"), roughness=0.28, metallic=0.10)
    m_pink = bl.make_material("pink", bl.srgb("#eb6f93"), roughness=0.36, metallic=0.20)
    m_tire = bl.make_material("tire", bl.srgb("#25272b"), roughness=0.82, metallic=0.05)
    m_dark = bl.make_material("dark", bl.srgb("#282a30"), roughness=0.52, metallic=0.25)
    m_silver = bl.make_material("silver", bl.srgb("#c4c9ce"), roughness=0.26, metallic=0.80)

    # ------------------------------------------------------------------ FRAME
    obj_frame = bl.create_part_object("frame", [m_white, m_dark, m_silver])
    I_WHT, I_DARK, I_SIL = 0, 1, 2
    bm = bmesh.new()

    p_head_bot = Vector((0, -0.45, 0.675))
    p_head_top = Vector((0, -0.41, 0.855))
    p_seat_top = Vector((0, +0.155, 0.815))

    # Sleek track diamond frame
    bl.add_cylinder(bm, p_head_bot, p_head_top, 0.019, 0.019, segs=10, mat_idx=I_WHT)
    bl.add_cylinder(bm, Vector((0, -0.415, 0.825)), Vector((0, +0.15, 0.805)), 0.016, 0.016, segs=8, mat_idx=I_WHT)
    bl.add_cylinder(bm, Vector((0, -0.44, 0.70)), p_crank, 0.019, 0.019, segs=8, mat_idx=I_WHT)
    bl.add_cylinder(bm, p_crank, p_seat_top, 0.017, 0.017, segs=8, mat_idx=I_WHT)
    bl.add_cylinder(bm, p_crank - Vector((0.036, 0, 0)), p_crank + Vector((0.036, 0, 0)), 0.021, segs=10, mat_idx=I_WHT)

    # Black seatpost collar + seatpost + slim black racing saddle
    bl.add_cylinder(bm, p_seat_top - Vector((0, 0, 0.01)), p_seat_top + Vector((0, 0, 0.02)), 0.021, segs=8, mat_idx=I_DARK)
    bl.add_cylinder(bm, p_seat_top, p_yen + Vector((0, -0.01, -0.025)), 0.013, segs=8, mat_idx=I_DARK)
    bl.add_saddle(bm, p_yen, length=0.26, width=0.125, thick=0.034, mat_top=I_DARK, mat_rail=I_SIL)

    # Straight track front fork + front caliper brake
    bl.add_box(bm, p_head_bot - Vector((0, 0.005, 0.008)), (0.072, 0.028, 0.024), mat_idx=I_WHT)
    bl.add_box(bm, p_head_bot - Vector((0, 0.035, 0.012)), (0.056, 0.022, 0.032), mat_idx=I_DARK)
    for sx in (-1, 1):
        bl.add_tube(bm, [Vector((sx * 0.028, p_head_bot.y, p_head_bot.z)), Vector((sx * 0.042, p_w0.y, p_w0.z))], [0.012, 0.008], segs=6, mat_idx=I_WHT)

    # Rear track triangle
    for sx in (-1, 1):
        bl.add_tube(bm, [Vector((sx * 0.016, +0.145, 0.795)), Vector((sx * 0.044, p_w1.y, p_w1.z))], [0.009, 0.007], segs=6, mat_idx=I_WHT)
        bl.add_tube(bm, [Vector((sx * 0.024, p_crank.y + 0.03, p_crank.z)), Vector((sx * 0.044, p_w1.y, p_w1.z))], [0.011, 0.008], segs=6, mat_idx=I_WHT)

    bl.add_chain_loop(bm, p_crank, 0.088, p_w1, rear_r=0.030, x_off=-0.055, mat_idx=I_DARK)
    bl.finalize_bmesh(bm, obj_frame)

    # ------------------------------------------------------------------ STEER
    obj_steer = bl.create_part_object("steer", [m_dark, m_pink, m_silver])
    bm_s = bmesh.new()
    # Ahead stem from steerer to swept-back bullhorn grip center (y=-0.34, z=0.98)
    bl.add_cylinder(bm_s, Vector((0, -0.41, 0.855)), Vector((0, p_lai.y, p_lai.z)), 0.014, segs=8, mat_idx=0)
    bl.add_cylinder(bm_s, Vector((0, p_lai.y, p_lai.z - 0.015)), Vector((0, p_lai.y - 0.03, p_lai.z)), 0.015, segs=8, mat_idx=0)

    # Pink bullhorn handlebars meeting tay_nam at y=-0.34, then curving forward
    for sx, pg in ((1, p_grip_l), (-1, p_grip_r)):
        inner_bar = bl.eval_catmull([
            Vector((0, p_lai.y - 0.02, p_lai.z)),
            Vector((sx * 0.14, p_lai.y - 0.01, p_lai.z)),
            pg,
        ], samples_per_seg=3)
        bl.add_tube(bm_s, inner_bar, 0.012, segs=6, mat_idx=0)
        horn = bl.eval_catmull([
            pg,
            Vector((pg.x, pg.y - 0.07, pg.z + 0.015)),
            Vector((pg.x * 0.98, pg.y - 0.12, pg.z + 0.045)),
        ], samples_per_seg=3)
        bl.add_tube(bm_s, horn, 0.015, segs=8, mat_idx=1)
    # Single track brake lever on right horn
    bl.add_box(bm_s, Vector((-0.14, p_lai.y - 0.04, p_lai.z - 0.015)), (0.045, 0.016, 0.010), rot_euler=(0, 0, -0.35), mat_idx=2)
    bl.finalize_bmesh(bm_s, obj_steer)

    # ------------------------------------------------------------------ WHEELS (r_w - 0.004 so tire bottom >= +0.003m above ground)
    for wi, (wname, wc) in enumerate([("wheel0", p_w0), ("wheel1", p_w1)]):
        obj_w = bl.create_part_object(wname, [m_tire, m_pink, m_silver])
        bm_w = bmesh.new()
        bl.add_wheel_assembly(
            bm_w, wc, r_w - 0.004,
            tire_thick=0.022, tire_width=0.024, rim_depth=0.046, rim_width=0.020,
            n_spokes=14, hub_w=0.042, hub_r=0.018,
            mat_tire=0, mat_rim=1, mat_spoke=2, mat_hub=1,
            mat_cassette=(2 if wi == 1 else None),
            u_segs=28,
        )
        bl.finalize_bmesh(bm_w, obj_w)

    # ------------------------------------------------------------------ CRANK
    obj_crank = bl.create_part_object("crank", [m_silver, m_dark])
    bm_c = bmesh.new()
    bl.add_crank_assembly(bm_c, p_crank, arm_len=0.17, pedal_x=0.15, ring_r=0.092, mat_ring=0, mat_arm=0, mat_pedal=1, spider_arms=5)
    bl.finalize_bmesh(bm_c, obj_crank)

    # ------------------------------------------------------------------ STAND
    obj_stand = bl.create_part_object("stand", [m_dark, m_tire])
    bm_st = bmesh.new()
    bl.add_stand_assembly(bm_st, p_stand, mat_metal=0, mat_foot=1)
    bl.finalize_bmesh(bm_st, obj_stand)

    parts = [obj_frame, obj_steer, bpy.data.objects["wheel0"], bpy.data.objects["wheel1"], obj_crank, obj_stand]

    if bake_atlas:
        atlas_png = os.path.join(bl.REPO_ROOT, "blender", "bikes", "tex_16.png")
        bl.bake_single_atlas(parts, atlas_png, tex_size=1024, mat_name="bike_16_mat")

    if render_dir:
        bl.render_evidence_views(parts, render_dir, 16)

    glb_path = os.path.join(bl.OUT_GLB_DIR, "16.glb")
    bl.export_bike_glb(parts, glb_path)
    return bl.verify_bike(parts, 16, glb_path)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--no-bake", action="store_true")
    p.add_argument("--render-dir", default=None)
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    build_bike_16(bake_atlas=not args.no_bake, render_dir=args.render_dir)
