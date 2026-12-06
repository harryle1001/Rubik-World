"""Build Bike 17: Xe dap tre (Bamboo bicycle with twine-wrapped lugs) in Blender 5.3 GPU."""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bpy
from mathutils import Vector
import bike_lib as bl


def _add_bamboo_tube(bm, p0, p1, r, n_nodes=2, mat_bamboo=0, mat_wrap=1, wrap_ends=True):
    """Build bamboo culm tube with raised node rings and optional twine-wrapped lug sleeves at ends."""
    a, b = Vector(p0), Vector(p1)
    pts = []
    rads = []
    steps = max(6, n_nodes * 4)
    for i in range(steps + 1):
        t = i / steps
        pts.append(a.lerp(b, t))
        # Subtle bulge near bamboo node positions
        bulge = 0.0
        for k in range(1, n_nodes + 1):
            nt = k / (n_nodes + 1)
            if abs(t - nt) < 0.045:
                bulge = 0.004
        rads.append(r + bulge)
    bl.add_tube(bm, pts, rads, segs=8, mat_idx=mat_bamboo)
    if wrap_ends:
        bl.add_cylinder(bm, a, a.lerp(b, 0.15), r * 1.24, r * 1.15, segs=8, mat_idx=mat_wrap)
        bl.add_cylinder(bm, b.lerp(a, 0.15), b, r * 1.15, r * 1.24, segs=8, mat_idx=mat_wrap)


def build_bike_17(bake_atlas=True, render_dir=None):
    bl.clear_scene()
    anc = bl.load_anchor(17)

    p_yen = bl.g2b(anc["yen"])           # (0, +0.26, 0.86)
    p_lai = bl.g2b(anc["truc_lai"])      # (0, -0.40, 1.04)
    p_grip_l = bl.g2b(anc["tay_nam"][0]) # (+0.252, -0.40, 1.04)
    p_grip_r = bl.g2b(anc["tay_nam"][1]) # (-0.252, -0.40, 1.04)
    p_crank = bl.g2b(anc["dui_dia"])     # (0, -0.02, 0.34)
    p_w0 = bl.g2b(anc["banh"][0]["tam"]) # (0, -0.56, 0.34)
    p_w1 = bl.g2b(anc["banh"][1]["tam"]) # (0, +0.52, 0.34)
    r_w = anc["banh"][0]["r"]            # 0.34
    p_stand = bl.g2b(anc["chan_chong"])  # (0.07, +0.10, 0.30)

    # Materials matching 17-xe-dap-tre.jpg with procedural bamboo grain & woven twine wrap shaders
    m_bamboo = bl.make_material("bamboo", bl.srgb("#c99d57"), roughness=0.52, metallic=0.0)
    nt_b = m_bamboo.node_tree
    bsdf_b = nt_b.nodes["Principled BSDF"]
    tc_b = nt_b.nodes.new("ShaderNodeTexCoord")
    noise_b = nt_b.nodes.new("ShaderNodeTexNoise")
    noise_b.inputs["Scale"].default_value = 32.0
    noise_b.inputs["Detail"].default_value = 4.0
    ramp_b = nt_b.nodes.new("ShaderNodeValToRGB")
    ramp_b.color_ramp.elements[0].position = 0.25
    ramp_b.color_ramp.elements[0].color = (*bl.srgb("#ab7c3a"), 1.0)
    ramp_b.color_ramp.elements[1].position = 0.78
    ramp_b.color_ramp.elements[1].color = (*bl.srgb("#dfb772"), 1.0)
    nt_b.links.new(tc_b.outputs["Object"], noise_b.inputs["Vector"])
    nt_b.links.new(noise_b.outputs["Fac"], ramp_b.inputs["Fac"])
    nt_b.links.new(ramp_b.outputs["Color"], bsdf_b.inputs["Base Color"])

    m_twine = bl.make_material("twine", bl.srgb("#decfa8"), roughness=0.85, metallic=0.0)
    nt_t = m_twine.node_tree
    bsdf_t = nt_t.nodes["Principled BSDF"]
    tc_t = nt_t.nodes.new("ShaderNodeTexCoord")
    wave_t = nt_t.nodes.new("ShaderNodeTexWave")
    wave_t.wave_type = "BANDS"
    wave_t.bands_direction = "DIAGONAL"
    wave_t.inputs["Scale"].default_value = 28.0
    wave_t.inputs["Distortion"].default_value = 2.5
    ramp_t = nt_t.nodes.new("ShaderNodeValToRGB")
    ramp_t.color_ramp.elements[0].position = 0.2
    ramp_t.color_ramp.elements[0].color = (*bl.srgb("#bfa97a"), 1.0)
    ramp_t.color_ramp.elements[1].position = 0.8
    ramp_t.color_ramp.elements[1].color = (*bl.srgb("#e6d9b5"), 1.0)
    nt_t.links.new(tc_t.outputs["Object"], wave_t.inputs["Vector"])
    nt_t.links.new(wave_t.outputs["Fac"], ramp_t.inputs["Fac"])
    nt_t.links.new(ramp_t.outputs["Color"], bsdf_t.inputs["Base Color"])
    m_dark = bl.make_material("dark", bl.srgb("#2a2d33"), roughness=0.55, metallic=0.25)
    m_tire = bl.make_material("tire", bl.srgb("#282a2e"), roughness=0.85, metallic=0.04)
    m_silver = bl.make_material("silver", bl.srgb("#c2c7cc"), roughness=0.28, metallic=0.78)
    m_leather = bl.make_material("leather", bl.srgb("#63412c"), roughness=0.65, metallic=0.0)
    m_cork = bl.make_material("cork", bl.srgb("#c89f68"), roughness=0.78, metallic=0.0)
    m_yellow = bl.make_material("lamp", bl.srgb("#ecd046"), roughness=0.25, metallic=0.1)
    m_brass = bl.make_material("brass", bl.srgb("#cfa13a"), roughness=0.35, metallic=0.80)

    # ------------------------------------------------------------------ FRAME
    obj_frame = bl.create_part_object("frame", [m_bamboo, m_twine, m_dark, m_silver, m_leather, m_yellow])
    I_BAM, I_TWN, I_DARK, I_SIL, I_LEATH, I_YEL = 0, 1, 2, 3, 4, 5
    bm = bmesh.new()

    p_head_bot = Vector((0, -0.45, 0.655))
    p_head_top = Vector((0, -0.41, 0.825))
    p_seat_top = Vector((0, +0.165, 0.745))

    # Headtube (twine-wrapped bamboo lug)
    bl.add_cylinder(bm, p_head_bot, p_head_top, 0.023, 0.023, segs=10, mat_idx=I_TWN)
    # Main bamboo triangle tubes with nodes & wrapped lugs
    _add_bamboo_tube(bm, Vector((0, -0.415, 0.80)), Vector((0, +0.16, 0.725)), 0.020, n_nodes=2, mat_bamboo=I_BAM, mat_wrap=I_TWN)
    _add_bamboo_tube(bm, Vector((0, -0.44, 0.675)), p_crank, 0.022, n_nodes=2, mat_bamboo=I_BAM, mat_wrap=I_TWN)
    _add_bamboo_tube(bm, p_crank, p_seat_top, 0.020, n_nodes=2, mat_bamboo=I_BAM, mat_wrap=I_TWN)
    # Bottom bracket twine-wrapped shell
    bl.add_cylinder(bm, p_crank - Vector((0.036, 0, 0)), p_crank + Vector((0.036, 0, 0)), 0.024, segs=10, mat_idx=I_TWN)

    # Silver seatpost + brown leather saddle
    bl.add_cylinder(bm, p_seat_top, p_yen + Vector((0, -0.01, -0.028)), 0.013, segs=8, mat_idx=I_SIL)
    bl.add_saddle(bm, p_yen, length=0.25, width=0.145, thick=0.044, mat_top=I_LEATH, mat_rail=I_SIL)

    # Dark steel front fork + vintage yellow headlight + bamboo fenders
    bl.add_box(bm, p_head_bot - Vector((0, 0.008, 0.01)), (0.074, 0.030, 0.024), mat_idx=I_DARK)
    bl.add_cylinder(bm, Vector((0, -0.43, 0.77)), Vector((0, -0.485, 0.785)), 0.006, segs=5, mat_idx=I_SIL)
    bl.add_lamp(bm, Vector((0, -0.515, 0.79)), radius=0.034, length=0.064, mat_body=I_YEL, mat_lens=I_SIL)
    for sx in (-1, 1):
        fk = bl.eval_catmull([
            Vector((sx * 0.030, p_head_bot.y - 0.01, p_head_bot.z)),
            Vector((sx * 0.040, -0.50, 0.49)),
            Vector((sx * 0.042, p_w0.y, p_w0.z)),
        ], samples_per_seg=3)
        bl.add_tube(bm, fk, [0.012, 0.010, 0.008], segs=6, mat_idx=I_DARK)
    bl.add_fender(bm, p_w0, r_w + 0.010, -125, 25, width=0.044, thick=0.005, segs=10, mat_idx=I_BAM, stays_to=p_w0, stay_mat=I_DARK)

    # Bamboo rear stays with twine wraps + bamboo rear fender
    for sx in (-1, 1):
        _add_bamboo_tube(bm, Vector((sx * 0.018, +0.15, 0.71)), Vector((sx * 0.044, p_w1.y, p_w1.z)), 0.010, n_nodes=1, mat_bamboo=I_BAM, mat_wrap=I_TWN)
        _add_bamboo_tube(bm, Vector((sx * 0.025, p_crank.y + 0.03, p_crank.z)), Vector((sx * 0.044, p_w1.y, p_w1.z)), 0.011, n_nodes=1, mat_bamboo=I_BAM, mat_wrap=I_TWN)
    bl.add_fender(bm, p_w1, r_w + 0.010, -125, 30, width=0.044, thick=0.005, segs=10, mat_idx=I_BAM, stays_to=p_w1, stay_mat=I_DARK)

    # Chain + rear derailleur cage
    bl.add_chain_loop(bm, p_crank, 0.084, p_w1, rear_r=0.036, x_off=-0.055, mat_idx=I_DARK)
    bl.add_box(bm, Vector((-0.054, p_w1.y + 0.01, p_w1.z - 0.052)), (0.016, 0.044, 0.068), rot_euler=(0.25, 0, 0), mat_idx=I_DARK)
    bl.finalize_bmesh(bm, obj_frame)

    # ------------------------------------------------------------------ STEER
    obj_steer = bl.create_part_object("steer", [m_silver, m_cork, m_brass])
    bm_s = bmesh.new()
    bl.add_cylinder(bm_s, Vector((0, -0.41, 0.825)), Vector((0, -0.395, 0.99)), 0.013, segs=8, mat_idx=0)
    bl.add_cylinder(bm_s, Vector((0, -0.395, 0.99)), Vector((0, p_lai.y, p_lai.z - 0.01)), 0.013, segs=8, mat_idx=0)

    hbar = bl.eval_catmull([
        p_grip_r,
        Vector((-0.18, p_lai.y - 0.02, p_lai.z + 0.015)),
        Vector((-0.06, p_lai.y, p_lai.z - 0.008)),
        Vector((0, p_lai.y, p_lai.z - 0.01)),
        Vector((+0.06, p_lai.y, p_lai.z - 0.008)),
        Vector((+0.18, p_lai.y - 0.02, p_lai.z + 0.015)),
        p_grip_l,
    ], samples_per_seg=3)
    bl.add_tube(bm_s, hbar, 0.011, segs=6, mat_idx=0)
    for sx, pg in ((1, p_grip_l), (-1, p_grip_r)):
        g_in = pg - Vector((sx * 0.075, -0.02, 0))
        g_out = pg + Vector((sx * 0.022, 0.01, 0))
        bl.add_cylinder(bm_s, g_in, g_out, 0.016, segs=8, mat_idx=1)
    bl.add_ellipsoid(bm_s, Vector((-0.16, p_lai.y - 0.015, p_lai.z + 0.032)), (0.020, 0.020, 0.016), segs_u=10, segs_v=6, mat_idx=2)
    bl.finalize_bmesh(bm_s, obj_steer)

    # ------------------------------------------------------------------ WHEELS
    for wi, (wname, wc) in enumerate([("wheel0", p_w0), ("wheel1", p_w1)]):
        obj_w = bl.create_part_object(wname, [m_tire, m_silver, m_dark])
        bm_w = bmesh.new()
        bl.add_wheel_assembly(
            bm_w, wc, r_w,
            tire_thick=0.026, tire_width=0.030, rim_depth=0.016, rim_width=0.022,
            n_spokes=14, hub_w=0.044, hub_r=0.017,
            mat_tire=0, mat_rim=1, mat_spoke=1, mat_hub=2,
            mat_cassette=(1 if wi == 1 else None),
            u_segs=22,
        )
        bl.finalize_bmesh(bm_w, obj_w)

    # ------------------------------------------------------------------ CRANK
    obj_crank = bl.create_part_object("crank", [m_dark, m_tire])
    bm_c = bmesh.new()
    bl.add_crank_assembly(bm_c, p_crank, arm_len=0.17, pedal_x=0.15, ring_r=0.085, mat_ring=0, mat_arm=0, mat_pedal=1, spider_arms=5)
    bl.finalize_bmesh(bm_c, obj_crank)

    # ------------------------------------------------------------------ STAND
    obj_stand = bl.create_part_object("stand", [m_dark, m_tire])
    bm_st = bmesh.new()
    bl.add_stand_assembly(bm_st, p_stand, mat_metal=0, mat_foot=1)
    bl.finalize_bmesh(bm_st, obj_stand)

    parts = [obj_frame, obj_steer, bpy.data.objects["wheel0"], bpy.data.objects["wheel1"], obj_crank, obj_stand]

    if bake_atlas:
        atlas_png = os.path.join(bl.REPO_ROOT, "blender", "bikes", "tex_17.png")
        bl.bake_single_atlas(parts, atlas_png, tex_size=1024, mat_name="bike_17_mat")

    if render_dir:
        bl.render_evidence_views(parts, render_dir, 17)

    glb_path = os.path.join(bl.OUT_GLB_DIR, "17.glb")
    bl.export_bike_glb(parts, glb_path)
    return bl.verify_bike(parts, 17, glb_path)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--no-bake", action="store_true")
    p.add_argument("--render-dir", default=None)
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    build_bike_17(bake_atlas=not args.no_bake, render_dir=args.render_dir)
