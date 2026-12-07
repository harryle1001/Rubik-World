"""Build Shop 1 'Nơ & Nón' (01-ngoai.glb, 01-trong.glb, 01.json) in Blender 5.3 GPU + concept3d."""
import os
import sys
import math
import json

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, r"E:\CLAUDE CODE\concept3d")
import bpy
import bmesh
from mathutils import Euler, Matrix, Vector
import c3d
import shop_common as sc

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_GLB_DIR = os.path.join(REPO_ROOT, "client", "assets", "models", "shops")
KET_QUA = r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261207-004903-thi-cong-rubik-3d-blender-tiem-1-2-ngoai-noi-that-t"
FLOW_DIR = os.path.join(KET_QUA, "flow", "shop01")
EVAL_DIR = os.path.join(KET_QUA, "c3d", "shop01")


# ==============================================================================
# Shop 1 Item Builders (matched 1:1 against flow/shop01/items/*/front,right,top)
# ==============================================================================
def build_cap_shelf(mat_map):
    def _b(g):
        wood = g("wood"); dk = g("wood_dk")
        for sx in (-0.59, 0.59):
            for sy in (-0.21, 0.21):
                sc.bm_box(dk, sx, sy, 0.40, 0.065, 0.065, 0.80)
        for sz in (0.11, 0.455, 0.80):
            sc.bm_box(wood, 0, 0, sz, 1.24, 0.46, 0.11)
        for sx in (-0.59, 0.59):
            for sz in (0.28, 0.62):
                sc.bm_box(dk, sx, 0, sz, 0.035, 0.42, 0.04)
        for hx in (-0.31, 0.31):
            sc.add_straw_hat_geom(g, hx, 0.0, 0.86, scale=1.24)
        for hx, col in ((-0.37, "red"), (0.0, "blue"), (0.37, "yellow")):
            sc.add_cap_geom(g, col, hx, -0.02, 0.52, scale=1.48)
        for hx, col in ((-0.37, "green"), (0.0, "orange"), (0.37, "pink")):
            sc.add_cap_geom(g, col, hx, -0.02, 0.175, scale=1.48)
    return sc.build_part("03-cap-shelf", _b, mat_map)


def build_wall_hats(mat_map):
    def _b(g):
        wood = g("wood"); dk = g("wood_dk")
        # Two horizontal wooden peg bars on back (+Y)
        for hz in (1.12, 0.54):
            sc.bm_box(wood, 0, 0.12, hz, 1.50, 0.08, 0.10)
            for px in (-0.48, 0.0, 0.48):
                sc.bm_cyl(dk, px, 0.03, hz, 0.024, 0.024, 0.14, segs=8, rot=(math.pi / 2, 0, 0))
        # Top row: 3 vertical-back conical non la sticking directly out (-Y)
        for px in (-0.48, 0.0, 0.48):
            sc.add_non_la_geom(g, px, -0.02, 0.90, scale=1.22, rot=(-math.pi / 2, 0, 0))
        # Bottom row: 3 straw sun hats hanging on wall facing -Y
        for px in (-0.48, 0.0, 0.48):
            sc.add_straw_hat_geom(g, px, -0.03, 0.34, scale=1.12, rot=(math.pi * 0.44, 0, 0))
    return sc.build_part("04-wall-hats", _b, mat_map)


def build_bow_rack(mat_map):
    def _b(g):
        wood = g("wood"); red = g("red"); cream = g("cream")
        cols = ["pink", "red", "yellow", "green", "blue", "red", "yellow", "green", "pink", "cream", "ink", "yellow"]
        # Red base box & wood lip
        sc.bm_box(red, 0, 0, 0.14, 1.02, 0.56, 0.28)
        sc.bm_box(wood, 0, 0, 0.30, 1.06, 0.60, 0.05)
        # ^ A-frame panels & side struts matching right view slope (feet y=+-0.26, apex z=1.24)
        slope = 0.27
        for sign in (-1, 1):
            rot_x = -slope if sign < 0 else slope
            sc.bm_box(wood, 0, sign * 0.14, 0.78, 0.96, 0.05, 0.94, rot=(rot_x, 0, 0))
            for sx in (-0.48, 0.48):
                sc.bm_box(wood, sx, sign * 0.14, 0.78, 0.05, 0.06, 0.96, rot=(rot_x, 0, 0))
        # 12 bow hair-clip cards (4 cols x 3 rows) on front (-Y) and back (+Y)
        for sign in (-1, 1):
            rot_x = -slope if sign < 0 else slope
            idx = 0
            for r in range(3):
                cz = 1.02 - r * 0.23
                cy = sign * (0.14 - (cz - 0.78) * math.sin(slope)) + sign * 0.032
                for c in range(4):
                    cx = -0.32 + c * 0.213
                    sc.bm_box(cream, cx, cy, cz, 0.15, 0.015, 0.17, rot=(rot_x, 0, 0))
                    bm_bow = g(cols[idx % len(cols)])
                    sc.bm_box(bm_bow, cx - 0.03, cy + sign * 0.014, cz, 0.045, 0.015, 0.04, rot=(rot_x, 0.2, 0))
                    sc.bm_box(bm_bow, cx + 0.03, cy + sign * 0.014, cz, 0.045, 0.015, 0.04, rot=(rot_x, -0.2, 0))
                    idx += 1
    return sc.build_part("05-bow-rack", _b, mat_map)


def build_bracelet_table(mat_map):
    def _b(g):
        wood = g("wood"); dk = g("wood_dk")
        # Table base & legs matching front ~1.85:1, side ~0.96:1
        sc.bm_box(wood, 0, 0, 0.25, 1.34, 0.66, 0.36)
        sc.bm_box(wood, 0, 0, 0.45, 1.42, 0.72, 0.05, bevel=0.008)
        for sx in (-0.63, 0.63):
            for sy in (-0.29, 0.29):
                sc.bm_box(dk, sx, sy, 0.035, 0.08, 0.08, 0.07)
        # 2 T-bar stands at back (+Y)
        for tx in (-0.35, 0.35):
            sc.bm_box(dk, tx, 0.15, 0.49, 0.28, 0.15, 0.035)
            sc.bm_cyl(wood, tx, 0.15, 0.59, 0.028, 0.028, 0.19, segs=8)
            sc.bm_cyl(wood, tx, 0.15, 0.69, 0.042, 0.042, 0.44, segs=10, rot=(0, math.pi / 2, 0))
            for bi, col in enumerate(("red", "blue", "yellow", "green", "pink", "orange")):
                sc.bm_torus(g(col), tx - 0.16 + bi * 0.064, 0.15, 0.69, 0.060, 0.017, 12, 5, rot=(0, math.pi / 2, 0))
        # 2 wooden bangle trays at front (-Y)
        for tx in (-0.35, 0.35):
            sc.bm_box(dk, tx, -0.15, 0.495, 0.48, 0.28, 0.05)
            for bi, col in enumerate(("red", "blue", "green", "yellow")):
                sc.bm_torus(g(col), tx - 0.15 + bi * 0.10, -0.15, 0.53, 0.046, 0.013, 10, 5)
    return sc.build_part("06-bracelet-table", _b, mat_map)


def build_sunglasses_stand(mat_map):
    def _b(g):
        iron = g("iron"); cream = g("cream"); ink = g("ink"); red = g("red")
        sc.bm_box(iron, 0, 0, 0.032, 0.46, 0.46, 0.065)
        sc.bm_cyl(iron, 0, 0, 0.16, 0.042, 0.042, 0.24, segs=8)
        sc.bm_box(iron, 0, 0, 0.96, 0.58, 0.11, 1.38)
        sc.bm_box(cream, 0, 0, 0.96, 0.49, 0.12, 1.30)
        for r in range(7):
            gz = 0.44 + r * 0.165
            for cx in (-0.11, 0.11):
                for sy, sgn in ((-0.075, -1), (0.075, 1)):
                    gbm = red if (r % 3 == 2) else ink
                    sc.bm_box(gbm, cx - 0.036, sy, gz, 0.058, 0.028, 0.040)
                    sc.bm_box(gbm, cx + 0.036, sy, gz, 0.058, 0.028, 0.040)
                    sc.bm_box(gbm, cx, sy, gz + 0.01, 0.032, 0.015, 0.012)
                    if r in (1, 2, 3, 5, 6):
                        sc.bm_box(ink, cx - 0.06, sy + sgn * 0.085, gz - 0.008, 0.014, 0.17, 0.020, rot=(sgn * 0.22, 0, 0))
                        sc.bm_box(ink, cx + 0.06, sy + sgn * 0.085, gz - 0.008, 0.014, 0.17, 0.020, rot=(sgn * 0.22, 0, 0))
                        sc.bm_cyl(ink, cx - 0.06, sy + sgn * 0.17, gz - 0.025, 0.016, 0.016, 0.055, segs=6)
                        sc.bm_cyl(ink, cx + 0.06, sy + sgn * 0.17, gz - 0.025, 0.016, 0.016, 0.055, segs=6)
    return sc.build_part("07-sunglasses-stand", _b, mat_map)


def build_umbrella_rack(mat_map):
    def _b(g):
        sh = g("shutter"); wood = g("wood"); brass = g("brass")
        cols = ["green", "red", "blue", "yellow", "pink", "green"]
        sc.bm_box(wood, 0, 0, 1.48, 1.54, 0.20, 0.11)
        sc.bm_box(sh, 0, 0, 1.37, 1.44, 0.13, 0.12)
        for sx in (-0.86, 0.86):
            sc.bm_box(sh, sx, 0, 0.66, 0.34, 0.12, 1.32)
        sc.bm_cyl(brass, 0, -0.02, 1.18, 0.022, 0.022, 1.42, segs=8, rot=(0, math.pi / 2, 0))
        for i, ckey in enumerate(cols):
            ux = -0.465 + i * 0.186
            sc.bm_cyl(wood, ux, -0.02, 1.16, 0.018, 0.018, 0.13, segs=6)
            sc.bm_box(wood, ux + 0.018, -0.02, 1.22, 0.045, 0.025, 0.025)
            sc.bm_cyl(g(ckey), ux, -0.02, 0.72, 0.022, 0.072, 0.84, segs=10)
            sc.bm_cyl(wood, ux, -0.02, 0.23, 0.012, 0.018, 0.14, segs=6)
    return sc.build_part("08-umbrella-rack", _b, mat_map)


def build_outdoor_bench(mat_map):
    def _b(g):
        wood = g("wood"); dk = g("wood_dk")
        for sx in (-0.58, 0.58):
            sc.bm_box(dk, sx, 0.32, 0.36, 0.06, 0.06, 0.72)
            sc.bm_box(dk, sx, 0.08, 0.36, 0.06, 0.06, 0.72)
            sc.bm_box(dk, sx, -0.20, 0.23, 0.06, 0.06, 0.46)
            sc.bm_box(dk, sx, -0.48, 0.11, 0.06, 0.06, 0.22)
        sc.bm_box(wood, 0, 0.24, 0.72, 1.32, 0.40, 0.05)    # tall top with lip overhang
        sc.bm_box(wood, 0, -0.06, 0.46, 1.32, 0.34, 0.05)   # mid step (caps)
        sc.bm_box(wood, 0, -0.35, 0.22, 1.32, 0.34, 0.045)  # front low step
        for cx, col in ((-0.39, "red"), (0.0, "blue"), (0.39, "yellow")):
            sc.add_cap_geom(g, col, cx, -0.05, 0.49, scale=1.62)
        for tx in (-0.35, 0.35):
            sc.bm_box(dk, tx, 0.24, 0.76, 0.22, 0.13, 0.03)
            sc.bm_cyl(wood, tx, 0.24, 0.85, 0.022, 0.022, 0.18, segs=8)
            sc.bm_cyl(wood, tx, 0.24, 0.96, 0.036, 0.036, 0.40, segs=10, rot=(0, math.pi / 2, 0))
            for bi, col in enumerate(("red", "blue", "yellow", "green", "pink")):
                sc.bm_torus(g(col), tx - 0.14 + bi * 0.07, 0.24, 0.96, 0.048, 0.014, 10, 5, rot=(0, math.pi / 2, 0))
    return sc.build_part("09-outdoor-bench", _b, mat_map)


def build_shop01():
    sc.clear_scene()
    c3d.gpu(samples=32)

    # 1. Build 2048x2048 shell texture atlas & materials (<= 4 materials for 01-ngoai.glb)
    shell_atlas_png = os.path.join(EVAL_DIR, "01_ngoai_atlas.png")
    palette_hexes = [
        ("plinth", sc.PALETTE["grey"]),
        ("cream", sc.PALETTE["cream"]),
        ("cream_trim", sc.PALETTE["white"]),
        ("wood", sc.PALETTE["wood"]),
        ("wood_dk", sc.PALETTE["wood_dk"]),
        ("iron", sc.PALETTE["iron"]),
        ("ink", sc.PALETTE["ink"]),
        ("green", sc.PALETTE["green"]),
        ("red", sc.PALETTE["red"]),
        ("blue", sc.PALETTE["blue"]),
        ("yellow", sc.PALETTE["yellow"]),
        ("pink", sc.PALETTE["pink"]),
    ]
    tex_entries = [
        ("roof", "tex_roof.png"),
        ("awning", "tex_awning.png"),
        ("shutter", "tex_shutter.png"),
        ("wood_tex", "tex_wood.png"),
    ]
    rects = sc.build_shell_atlas(
        FLOW_DIR, shell_atlas_png, palette_hexes, tex_entries,
        repeats={"roof": (4, 3), "awning": (3, 1), "wood_tex": (2, 2)},
    )

    # Temp per-slot materials so we can map each surface cleanly into the single shell_atlas
    temp_mats = {}
    for k, hx in palette_hexes:
        temp_mats[k] = sc.make_mat_color(f"tmp_{k}", hx)
    for k, _ in tex_entries:
        temp_mats[k] = sc.make_mat_color(f"tmp_{k}", "#a8744a")
    mat_glass = sc.make_mat_color("01_glass", sc.PALETTE["glass"], roughness=0.15, alpha=0.42)
    mat_glimpse = sc.make_mat_tex("01_glimpse", os.path.join(FLOW_DIR, "tex_glimpse.png"), roughness=0.92, emission_strength=0.65)
    temp_mats["glass"] = mat_glass
    temp_mats["glimpse"] = mat_glimpse
    mat_sign = sc.make_mat_tex("01_sign", os.path.join(FLOW_DIR, "tex_sign.png"), roughness=0.65)
    mat_shell_atlas = sc.make_mat_tex("01_shell_atlas", shell_atlas_png, roughness=0.82, emission_strength=0.0, spec=0.08)

    def shop01_exterior_extras(g):
        # Left porch counter (X: -2.9..-1.7, Y: -3.95..-3.35)
        sc.bm_box(g("wood"), -2.35, -3.65, 0.52, 1.15, 0.56, 0.80)
        sc.bm_box(g("wood_dk"), -2.35, -3.65, 0.94, 1.22, 0.62, 0.06)
        # Right porch cap bench + bow rack (X: +1.3..+2.9, Y: -3.95..-3.35)
        sc.bm_box(g("wood"), 1.60, -3.65, 0.34, 1.05, 0.45, 0.44)
        for cx, col in ((1.28, "red"), (1.60, "blue"), (1.92, "yellow")):
            sc.add_cap_geom(g, col, cx, -3.65, 0.58, scale=0.92)
        sc.bm_box(g("wood"), 2.55, -3.60, 0.72, 0.68, 0.42, 1.20)
        for hx, col in ((2.38, "pink"), (2.72, "yellow")):
            sc.add_straw_hat_geom(g, hx, -3.60, 1.34, scale=0.85)
        # Hanging umbrellas under front awning (high above doorway Z=2.1..2.7)
        for ui, col in enumerate(("green", "red", "blue", "yellow", "pink", "green")):
            ux = -0.75 + ui * 0.30
            sc.bm_cyl(g(col), ux, -3.35, 2.38, 0.018, 0.055, 0.68, segs=8)
        # Right wall (X = +3.40): tucked within X<=3.56 so front silhouette stays clean
        for rz, row_cols in ((1.92, ("blue", "red", "blue", "yellow", "pink")), (1.44, ("pink", "red", "yellow", "blue"))):
            for ci, col in enumerate(row_cols):
                sc.add_cap_geom(g, col, 3.40, -1.6 + ci * 0.68, rz, scale=0.85, rot_z=math.pi / 2)
        sc.bm_box(g("wood"), 3.44, -0.35, 0.46, 0.34, 2.05, 0.70)
        for ti in range(4):
            ty = -1.15 + ti * 0.52
            sc.bm_cyl(g("wood_dk"), 3.44, ty, 0.92, 0.02, 0.02, 0.22, segs=6)
            sc.bm_cyl(g("wood"), 3.44, ty, 1.04, 0.03, 0.03, 0.32, segs=8, rot=(math.pi / 2, 0, 0))
        sc.bm_box(g("iron"), 3.48, -2.05, 0.76, 0.28, 0.42, 1.28)
        sc.bm_box(g("cream"), 3.49, -2.05, 0.76, 0.30, 0.34, 1.18)

    shell_atlas_obj, ngoai_objs = sc.build_shophouse_shell(
        "01_ngoai", temp_mats, mat_sign, shop_extras_fn=shop01_exterior_extras
    )
    # Assign UVs into shell atlas rects and replace temp materials with single mat_shell_atlas
    sc.apply_box_uv(shell_atlas_obj, "UVMap", tex_scale=0.5)
    for k, rect in rects.items():
        repeat = (0.95, 0.55) if k == "awning" else ((0.45, 0.45) if k in ("roof", "shutter", "wood_tex") else (0.1, 0.1))
        sc.set_uv_rect_for_mat(shell_atlas_obj, f"tmp_{k}", rect, "UVMap", tile_repeat=repeat)
    shell_atlas_obj.data.materials.clear()
    shell_atlas_obj.data.materials.append(mat_shell_atlas)

    # Evaluate 01-ngoai against Flow shell concepts
    ngoai_con = {
        "front": os.path.join(FLOW_DIR, "shell", "front.png"),
        "right": os.path.join(FLOW_DIR, "shell", "right.png"),
        "top": os.path.join(FLOW_DIR, "shell", "top.png"),
    }
    ngoai_match = c3d.match(ngoai_objs, ngoai_con, os.path.join(EVAL_DIR, "ngoai_match"), res=512)
    ngoai_tris = sc.count_tris(ngoai_objs)
    ngoai_mats = len({m.name for o in ngoai_objs for m in o.data.materials if m})
    ngoai_glb = os.path.join(OUT_GLB_DIR, "01-ngoai.glb")
    ngoai_kb = sc.export_draco_glb(ngoai_objs, ngoai_glb)
    print(f"=== 01-ngoai: DIEM={ngoai_match['diem']} TRIS={ngoai_tris} MATS={ngoai_mats} KB={ngoai_kb} | {ngoai_match['views']}", flush=True)

    # Hide ngoai objects before building 01-trong items
    for o in ngoai_objs:
        o.hide_render = True
        o.hide_viewport = True

    # ==========================================================================
    # 2. Build & Match all 9 main items of 01-trong (using temp palette -> c3d)
    # ==========================================================================
    item_mats = {k: sc.make_mat_color(f"it_{k}", hx) for k, hx in sc.PALETTE.items()}
    item_mats["glass"] = sc.make_mat_color("it_glass", sc.PALETTE["glass"], roughness=0.2)

    # Placement inside 01-trong (X in [-3.1, +3.1], Y in [-4.05, +4.05], Z=0.12 floor)
    # Will be rotated 180 deg around Z before export so doorway y_front=-4.20 lands at glTF -Z (rooms/core.js z=0 LOI RA)
    # Note: 02-shopkeeper omitted from static GLB (dynamic VRM shopkeeper rendered at runtime from 01.json)
    items_spec = [
        ("01-counter",          sc.build_counter("01-counter", item_mats, True, False),  (-1.85,  0.35, 0.12), (0, 0, 0.0),   "left",  7.0),
        ("03-cap-shelf",        build_cap_shelf(item_mats),                                (-1.85,  3.45, 0.12), (0, 0, 0.0),   "left",  6.0),
        ("04-wall-hats",        build_wall_hats(item_mats),                                (-3.02,  0.90, 1.35), (0, 0, -math.pi / 2), "left", 6.0),
        ("05-bow-rack",         build_bow_rack(item_mats),                                 ( 1.65,  2.15, 0.12), (0, 0, -0.35), "right", 6.0),
        ("06-bracelet-table",   build_bracelet_table(item_mats),                           ( 1.75,  0.20, 0.12), (0, 0, 0.0),   "left",  6.0),
        ("07-sunglasses-stand", build_sunglasses_stand(item_mats),                         ( 2.45, -1.65, 0.12), (0, 0, -0.25), "right", 6.0),
        ("08-umbrella-rack",    build_umbrella_rack(item_mats),                            ( 2.15, -4.05, 1.15), (0, 0, math.pi), "left", 6.0),
        ("09-outdoor-bench",    build_outdoor_bench(item_mats),                            ( 1.75,  3.55, 0.12), (0, 0, 0.0),   "left",  6.0),
    ]

    baked_results = []
    item_scores = {}
    for iname, obj, loc, rot, sview, sh in items_spec:
        obj.location = loc
        obj.rotation_euler = rot
        cdir = os.path.join(FLOW_DIR, "items", iname)
        ev = os.path.join(EVAL_DIR, iname)
        obj_baked, baked_png, res = sc.texture_and_match_item(obj, cdir, ev, tex_size=512, sharp=sh, side_view=sview)
        baked_results.append((obj_baked, baked_png))
        item_scores[iname] = {
            "diem": res["diem"],
            "dat": res["dat"],
            "views": {k: {"iou": v["iou"], "de": v["de"], "diem": v["diem"]} for k, v in res["views"].items()},
        }
        print(f"=== ITEM {iname}: DIEM={res['diem']} DAT={res['dat']} | {item_scores[iname]['views']}", flush=True)

    # Pack all 8 baked item textures into 1 single 1024x1024 atlas and merge items into 1 mesh
    items_atlas_png = os.path.join(EVAL_DIR, "01_trong_items_atlas.png")
    sc.pack_baked_items_atlas(baked_results, items_atlas_png, size=1024)
    mat_items_atlas = sc.make_mat_tex("01_items_atlas", items_atlas_png, uv_name="UVMap", roughness=0.82)
    baked_objs = []
    for obj_b, _ in baked_results:
        obj_b.location = (-obj_b.location.x, -obj_b.location.y, obj_b.location.z)
        obj_b.rotation_euler.z += math.pi
        obj_b.data.materials.clear()
        obj_b.data.materials.append(mat_items_atlas)
        baked_objs.append(obj_b)
    items_merged = c3d.prepare(baked_objs, name="01_items", preserve_materials=True, copy=False)
    items_merged.data.materials.clear()
    items_merged.data.materials.append(mat_items_atlas)
    trong_objs = [items_merged]

    # 3. Build 01-trong cutaway room enclosure (no ceiling, 1 material using 2048 room atlas)
    room_atlas_png = os.path.join(EVAL_DIR, "01_trong_room_atlas.png")
    room_rects = sc.build_shell_atlas(
        FLOW_DIR, room_atlas_png,
        [("wall", sc.PALETTE["cream"]), ("wainscot", sc.PALETTE["wood_dk"])],
        [("floor", "tex_wood.png"), ("shutter", "tex_shutter.png")],
    )
    rtmp = {
        "floor": sc.make_mat_color("rt_floor", sc.PALETTE["wood"]),
        "wall": sc.make_mat_color("rt_wall", sc.PALETTE["cream"]),
        "wainscot": sc.make_mat_color("rt_wainscot", sc.PALETTE["wood_dk"]),
        "shutter": sc.make_mat_color("rt_shutter", sc.PALETTE["shutter"]),
    }
    bms_room = sc.build_room_enclosure("01_room", rtmp["wall"], rtmp["shutter"], w=6.64, y_front=-4.20, y_back=4.20, has_ceiling=False)
    room_parts = [sc.new_mesh_obj(f"01_room_{k}", bm, mat=rtmp[k]) for k, bm in bms_room.items()]
    room_obj = c3d.prepare(room_parts, name="01_room", preserve_materials=True, copy=False)
    sc.apply_box_uv(room_obj, "UVMap", tex_scale=0.5)
    for k, rect in room_rects.items():
        rep = (0.55, 0.55) if k == "floor" else ((0.45, 0.45) if k == "shutter" else (0.1, 0.1))
        sc.set_uv_rect_for_mat(room_obj, f"rt_{k}", rect, "UVMap", tile_repeat=rep)
    room_obj.rotation_euler.z = math.pi
    bpy.context.view_layer.objects.active = room_obj
    room_obj.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    mat_room_atlas = sc.make_mat_tex("01_room_atlas", room_atlas_png, uv_name="UVMap", roughness=0.85)
    room_obj.data.materials.clear()
    room_obj.data.materials.append(mat_room_atlas)
    trong_objs.insert(0, room_obj)

    trong_tris = sc.count_tris(trong_objs)
    trong_mats = len({m.name for o in trong_objs for m in o.data.materials if m})
    trong_glb = os.path.join(OUT_GLB_DIR, "01-trong.glb")
    trong_kb = sc.export_draco_glb(trong_objs, trong_glb)
    print(f"=== 01-trong: TRIS={trong_tris} MATS={trong_mats} KB={trong_kb}", flush=True)

    # 4. Write collision & metadata JSON (client/assets/models/shops/01.json)
    meta = {
        "id": "01-no-va-non",
        "name": "Nơ & Nón",
        "size": [6.8, 8.5, 9.04],
        "door": [0.0, -4.2],
        "doorWidth": 2.4,
        "doorHeight": 2.72,
        "walkwayClearMin": 1.8,
        "shopkeeper": {"x": 1.85, "z": 1.25, "ry": 3.1416, "label": "Cô bán hàng Nơ & Nón"},
        "colliders": [
            sc.blender_to_gltf_box( 1.85, -0.35, 1.38, 0.62, math.pi),        # 01-counter
            sc.blender_to_gltf_box( 1.85, -3.45, 1.25, 0.50, math.pi),        # 03-cap-shelf
            sc.blender_to_gltf_box(-1.65, -2.15, 1.06, 0.62, math.pi - 0.35), # 05-bow-rack
            sc.blender_to_gltf_box(-1.75, -0.20, 1.38, 0.72, math.pi),        # 06-bracelet-table
            sc.blender_to_gltf_box(-2.45,  1.65, 0.60, 0.42, math.pi - 0.25), # 07-sunglasses-stand
            sc.blender_to_gltf_box(-1.75, -3.55, 1.35, 0.66, math.pi),        # 09-outdoor-bench
        ],
        "metrics": {
            "ngoai_tris": ngoai_tris, "ngoai_mats": ngoai_mats, "ngoai_kb": ngoai_kb,
            "trong_tris": trong_tris, "trong_mats": trong_mats, "trong_kb": trong_kb,
            "ngoai_match": ngoai_match["diem"],
            "items_match": item_scores,
        },
    }
    json_path = os.path.join(OUT_GLB_DIR, "01.json")
    with open(json_path, "w", encoding="utf8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    # Save .blend for Cycles GPU renders
    blend_path = os.path.join(EVAL_DIR, "shop01.blend")
    for o in ngoai_objs:
        o.hide_render = False
        o.hide_viewport = False
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print("SHOP01_DONE", flush=True)


if __name__ == "__main__":
    build_shop01()
