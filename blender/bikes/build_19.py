"""Build Bike 19: Xe dap mot banh (Unicycle — frame + wheel0 + crank only, no steer/stand) in Blender 5.3 GPU."""
import argparse
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bpy
from mathutils import Vector
import bike_lib as bl


def build_bike_19(bake_atlas=True, render_dir=None):
    bl.clear_scene()
    anc = bl.load_anchor(19)

    p_yen = bl.g2b(anc["yen"])           # (0, 0, 1.12)
    p_crank = bl.g2b(anc["dui_dia"])     # (0, 0, 0.40)
    p_w0 = bl.g2b(anc["banh"][0]["tam"]) # (0, 0, 0.40)
    r_w = anc["banh"][0]["r"]            # 0.40

    # Materials matching 19-xe-dap-mot-banh.jpg
    m_red = bl.make_material("uni_red", bl.srgb("#d84234"), roughness=0.35, metallic=0.18)
    m_yellow = bl.make_material("uni_yellow", bl.srgb("#f4c436"), roughness=0.42, metallic=0.05)
    m_dark = bl.make_material("dark", bl.srgb("#27292e"), roughness=0.60, metallic=0.20)
    m_tire = bl.make_material("tire", bl.srgb("#25272b"), roughness=0.85, metallic=0.04)
    m_silver = bl.make_material("silver", bl.srgb("#c5cacf"), roughness=0.25, metallic=0.80)

    # ------------------------------------------------------------------ FRAME (Fork + post + saddle)
    obj_frame = bl.create_part_object("frame", [m_red, m_yellow, m_dark, m_silver])
    I_RED, I_YEL, I_DARK, I_SIL = 0, 1, 2, 3
    bm = bmesh.new()

    # Red twin fork blades + flat fork crown above tire (r_w=0.40 -> tire top z=0.80)
    z_crown = 0.845
    bl.add_box(bm, Vector((0, 0, z_crown)), (0.140, 0.034, 0.028), mat_idx=I_RED)
    for sx in (-1, 1):
        bl.add_cylinder(bm, Vector((sx * 0.058, 0, z_crown)), Vector((sx * 0.058, 0, p_w0.z)), 0.015, 0.013, segs=8, mat_idx=I_RED)
        # Bearing housing caps around axle
        bl.add_cylinder(bm, Vector((sx * 0.046, 0, p_w0.z)), Vector((sx * 0.072, 0, p_w0.z)), 0.020, segs=10, mat_idx=I_RED)

    # Red upper seat tube + black quick-release clamp
    bl.add_cylinder(bm, Vector((0, 0, z_crown)), Vector((0, 0, 0.965)), 0.018, segs=10, mat_idx=I_RED)
    bl.add_cylinder(bm, Vector((0, 0, 0.955)), Vector((0, 0, 0.985)), 0.023, segs=10, mat_idx=I_DARK)
    bl.add_cylinder(bm, Vector((0, -0.022, 0.970)), Vector((0, -0.052, 0.962)), 0.004, segs=5, mat_idx=I_DARK)
    bl.finalize_bmesh(bm, obj_frame)

    # ------------------------------------------------------------------ STEER (Seatpost + banana saddle rotates subtly on turns)
    obj_steer = bl.create_part_object("steer", [m_red, m_yellow, m_dark, m_silver])
    bm_s = bmesh.new()
    bl.add_cylinder(bm_s, Vector((0, 0, 0.975)), p_yen + Vector((0, 0, -0.028)), 0.014, segs=8, mat_idx=I_DARK)
    bl.add_saddle(bm_s, p_yen, length=0.32, width=0.150, thick=0.056, mat_top=I_RED, mat_rail=I_DARK, bumper_mat=I_YEL)
    bl.finalize_bmesh(bm_s, obj_steer)

    # ------------------------------------------------------------------ WHEEL0
    obj_w0 = bl.create_part_object("wheel0", [m_tire, m_silver, m_dark])
    bm_w = bmesh.new()
    bl.add_wheel_assembly(
        bm_w, p_w0, r_w,
        tire_thick=0.032, tire_width=0.036, rim_depth=0.018, rim_width=0.024,
        n_spokes=16, hub_w=0.095, hub_r=0.020,
        mat_tire=0, mat_rim=1, mat_spoke=1, mat_hub=2,
        u_segs=30,
    )
    bl.finalize_bmesh(bm_w, obj_w0)

    # ------------------------------------------------------------------ CRANK (Wider unicycle cranks at wheel center, angled 35° matching concept)
    obj_crank = bl.create_part_object("crank", [m_dark, m_red, m_silver])
    bm_c = bmesh.new()
    bl.add_cylinder(bm_c, p_crank + Vector((-0.19, 0, 0)), p_crank + Vector((0.19, 0, 0)), 0.013, segs=8, mat_idx=2)
    ang_c = math.radians(35.0)
    cy_arm, cz_arm = math.cos(ang_c) * 0.17, math.sin(ang_c) * 0.17
    for sx, sdir in ((1, -1.0), (-1, 1.0)):
        arm_x = sx * 0.145
        p0 = p_crank + Vector((arm_x, 0, 0))
        p1 = p_crank + Vector((arm_x, sdir * cy_arm, -sdir * cz_arm))
        bl.add_tube(bm_c, [p0, p1], [0.016, 0.012], segs=6, mat_idx=0)
        p_ped = p_crank + Vector((sx * 0.24, sdir * cy_arm, -sdir * cz_arm))
        bl.add_cylinder(bm_c, p1, p_ped, 0.007, segs=5, mat_idx=2)
        bl.add_box(bm_c, p_ped, (0.095, 0.080, 0.026), mat_idx=1)
    bl.finalize_bmesh(bm_c, obj_crank)

    parts = [obj_frame, obj_steer, obj_w0, obj_crank]

    if bake_atlas:
        atlas_png = os.path.join(bl.REPO_ROOT, "blender", "bikes", "tex_19.png")
        bl.bake_single_atlas(parts, atlas_png, tex_size=1024, mat_name="bike_19_mat")

    if render_dir:
        bl.render_evidence_views(parts, render_dir, 19)

    glb_path = os.path.join(bl.OUT_GLB_DIR, "19.glb")
    bl.export_bike_glb(parts, glb_path)
    return bl.verify_bike(parts, 19, glb_path)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--no-bake", action="store_true")
    p.add_argument("--render-dir", default=None)
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    build_bike_19(bake_atlas=not args.no_bake, render_dir=args.render_dir)
