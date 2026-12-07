"""Build Shop 2 'Bánh Xe Vàng' (02-ngoai.glb, 02-trong.glb, 02.json) in Blender 5.3 GPU + concept3d."""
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
FLOW_DIR = os.path.join(KET_QUA, "flow", "shop02")
EVAL_DIR = os.path.join(KET_QUA, "c3d", "shop02")


def _add_wheel_geom(g, cx, cy, cz, r=0.23, rot=(0, 0, 0)):
    """Add bicycle wheel facing -Y (in XZ plane when rot=(0,0,0))."""
    tire = g("iron"); metal = g("grey")
    sc.bm_torus(tire, cx, cy, cz, r, 0.030, 18, 6, rot=(math.pi / 2, 0, 0))
    sc.bm_cyl(metal, cx, cy, cz, 0.032, 0.032, 0.05, segs=8, rot=(math.pi / 2, 0, 0))
    for si in range(6):
        ang = si * math.pi / 6.0
        sc.bm_box(metal, cx, cy, cz, r * 1.90, 0.008, 0.009, rot=(0, ang, 0))


# ==============================================================================
# Shop 2 Item Builders (matched against flow/shop02/items/*/front,right,top)
# ==============================================================================
def build_repair_bench(mat_map):
    def _b(g):
        wood = g("wood"); dk = g("wood_dk"); red = g("red"); grey = g("grey"); ink = g("ink")
        for sx in (-0.59, 0.59):
            for sy in (-0.23, 0.23):
                sc.bm_box(dk, sx, sy, 0.26, 0.10, 0.10, 0.52)
        sc.bm_box(wood, 0, 0, 0.44, 1.24, 0.52, 0.15)
        sc.bm_box(wood, 0, 0, 0.55, 1.40, 0.62, 0.065, bevel=0.008)
        sc.bm_box(red, -0.35, 0.0, 0.70, 0.46, 0.26, 0.23, bevel=0.008)
        sc.bm_box(dk, -0.35, 0.0, 0.82, 0.48, 0.27, 0.025)
        sc.bm_box(ink, -0.35, 0.0, 0.86, 0.16, 0.035, 0.045)
        sc.bm_box(grey, 0.34, 0.02, 0.595, 0.36, 0.048, 0.026, rot=(0, 0, 0.22))
        sc.bm_cyl(grey, 0.18, -0.02, 0.595, 0.048, 0.048, 0.028, segs=8)
        sc.bm_cyl(grey, 0.50, 0.06, 0.595, 0.048, 0.048, 0.028, segs=8)
    return sc.build_part("03-repair-bench", _b, mat_map)


def build_repair_stand(mat_map):
    def _b(g):
        grey = g("grey"); iron = g("iron")
        for ang in (0.65, 2.49, -0.65, -2.49):
            dx, dy = 0.02 + math.cos(ang) * 0.26, math.sin(ang) * 0.26
            rot_y = -math.cos(ang) * 1.46
            rot_x = math.sin(ang) * 1.46
            sc.bm_cyl(grey, dx, dy, 0.045, 0.022, 0.022, 0.58, segs=8, rot=(rot_x, rot_y, 0))
        sc.bm_cyl(iron, 0.02, 0, 0.60, 0.030, 0.026, 1.12, segs=10)
        sc.bm_box(iron, 0.02, 0, 1.13, 0.09, 0.14, 0.07)
        sc.add_bicycle_geom(g, "orange", -0.02, 0.0, 0.38, scale=1.08, rot_z=math.pi / 2, complete=False)
    return sc.build_part("04-repair-stand", _b, mat_map)


def build_bike_rack(mat_map):
    def _b(g):
        iron = g("iron")
        sc.bm_box(iron, 0, -0.68, 0.025, 1.72, 0.05, 0.04)
        sc.bm_box(iron, 0, -0.34, 0.025, 1.72, 0.05, 0.04)
        for bx, col in ((-0.54, "red"), (0.0, "blue"), (0.54, "green")):
            for sx in (-0.075, 0.075):
                sc.bm_torus(iron, bx + sx, -0.50, 0.18, 0.20, 0.020, 12, 5, rot=(0, math.pi / 2, 0))
            sc.add_bicycle_geom(g, col, bx, 0.0, 0.03, scale=1.0, rot_z=0.0, complete=True)
    return sc.build_part("05-bike-rack", _b, mat_map)


def build_wall_wheels(mat_map):
    def _b(g):
        wood = g("wood"); dk = g("wood_dk")
        for wz in (1.12, 0.54):
            sc.bm_box(wood, 0, 0.09, wz, 1.66, 0.07, 0.11)
            for wx in (-0.52, 0.0, 0.52):
                sc.bm_box(dk, wx, 0.02, wz - 0.03, 0.04, 0.09, 0.05)
                tire = g("iron"); metal = g("grey")
                sc.bm_torus(tire, wx, -0.02, wz - 0.22, 0.23, 0.032, 18, 6, rot=(math.pi / 2, 0, 0))
                sc.bm_cyl(metal, wx, -0.02, wz - 0.22, 0.032, 0.032, 0.05, segs=8, rot=(math.pi / 2, 0, 0))
                for si in range(12):
                    ang = si * math.pi / 12.0
                    sc.bm_box(metal, wx, -0.02, wz - 0.22, 0.44, 0.006, 0.006, rot=(0, ang, 0))
    return sc.build_part("06-wall-wheels", _b, mat_map)


def build_helmet_shelf(mat_map):
    def _b(g):
        wood = g("wood"); dk = g("wood_dk"); orange = g("orange"); ink = g("ink")
        sc.bm_box(wood, -0.24, 0, 0.49, 0.055, 0.44, 0.98)
        sc.bm_box(wood, 0.24, 0, 0.49, 0.055, 0.44, 0.98)
        sc.bm_box(dk, 0, 0.19, 0.49, 0.46, 0.04, 0.96)
        for sz in (0.03, 0.34, 0.65, 0.96):
            sc.bm_box(wood, 0, 0, sz, 0.52, 0.44, 0.045)
        for hz, col, fy in ((0.69, "green", -0.07), (0.38, "pink", -0.09), (0.07, "blue", -0.11)):
            sc.bm_hemisphere(g(col), 0, fy, hz, 0.15, 0.17, 0.13, 12, 5)
            sc.bm_cyl(ink, 0, fy - 0.09, hz + 0.02, 0.115, 0.115, 0.02, segs=10)
        sc.bm_cyl(orange, 0, -0.01, 1.07, 0.095, 0.058, 0.19, segs=10)
        sc.bm_cyl(orange, -0.11, -0.04, 1.19, 0.015, 0.010, 0.21, segs=6, rot=(0, -0.78, 0.3))
        sc.bm_box(ink, 0.10, 0.01, 1.13, 0.18, 0.025, 0.05, rot=(0, 0, 0.35))
    return sc.build_part("07-helmet-shelf", _b, mat_map)


def build_tool_board(mat_map):
    def _b(g):
        wood = g("wood"); grey = g("grey"); red = g("red"); blue = g("blue"); orange = g("orange")
        sc.bm_box(wood, 0, 0.06, 0.36, 1.38, 0.08, 0.72)
        for wi, wx in enumerate((-0.48, -0.31, -0.14)):
            sc.bm_box(grey, wx, -0.025, 0.44, 0.044, 0.038, 0.34)
            sc.bm_cyl(grey, wx, -0.025, 0.60, 0.054, 0.054, 0.038, segs=10, rot=(math.pi / 2, 0, 0))
            sc.bm_cyl(grey, wx, -0.025, 0.28, 0.050, 0.050, 0.038, segs=10, rot=(math.pi / 2, 0, 0))
        sc.bm_box(grey, 0.05, -0.025, 0.48, 0.034, 0.035, 0.24)
        sc.bm_cyl(grey, 0.05, -0.025, 0.60, 0.048, 0.048, 0.035, segs=10, rot=(math.pi / 2, 0, 0))
        sc.bm_box(orange, 0.34, -0.025, 0.42, 0.042, 0.035, 0.24)
        sc.bm_box(grey, 0.34, -0.04, 0.56, 0.22, 0.065, 0.075)
        sc.bm_box(orange, 0.16, -0.025, 0.18, 0.034, 0.035, 0.18)
        sc.bm_box(grey, 0.16, -0.04, 0.28, 0.16, 0.055, 0.060)
        for sx, hcol in ((0.32, red), (0.46, blue)):
            sc.bm_cyl(hcol, sx, -0.03, 0.14, 0.026, 0.026, 0.11, segs=8)
            sc.bm_cyl(grey, sx, -0.03, 0.24, 0.012, 0.012, 0.12, segs=6)
    return sc.build_part("08-tool-board", _b, mat_map)


def build_pumps(mat_map):
    def _b(g):
        ink = g("ink")
        for px, col in ((-0.36, "red"), (0.0, "yellow"), (0.36, "green")):
            pbm = g(col)
            # Hexagonal tapered footplate matching top.png oval/hex footprint!
            sc.bm_cyl(pbm, px, 0, 0.022, 0.165, 0.160, 0.044, segs=8)
            vs = pbm.verts[-16:]
            for v in vs:
                v.co.y *= 0.42
            sc.bm_cyl(pbm, px, 0, 0.39, 0.045, 0.045, 0.72, segs=10)
            sc.bm_cyl(ink, px, 0, 0.78, 0.022, 0.022, 0.12, segs=8)
            sc.bm_box(ink, px, 0, 0.84, 0.28, 0.048, 0.048)
            sc.bm_cyl(ink, px + 0.06, 0, 0.74, 0.012, 0.012, 0.07, segs=6)
            hose_pts = [(px + 0.055, 0.70), (px + 0.095, 0.50), (px + 0.100, 0.30), (px + 0.075, 0.14), (px + 0.025, 0.04)]
            for hi in range(len(hose_pts) - 1):
                x0, z0 = hose_pts[hi]; x1, z1 = hose_pts[hi + 1]
                mx, mz = 0.5 * (x0 + x1), 0.5 * (z0 + z1)
                L = math.hypot(x1 - x0, z1 - z0)
                ang = math.atan2(x1 - x0, z1 - z0)
                sc.bm_cyl(ink, mx, 0, mz, 0.014, 0.014, L, segs=6, rot=(0, ang, 0))
    return sc.build_part("09-pumps", _b, mat_map)


def build_shop02():
    sc.clear_scene()
    c3d.gpu(samples=32)

    # 1. Build 2048x2048 shell texture atlas & materials (<= 4 materials for 02-ngoai.glb)
    shell_atlas_png = os.path.join(EVAL_DIR, "02_ngoai_atlas.png")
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
        ("orange", sc.PALETTE["orange"]),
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

    temp_mats = {}
    for k, hx in palette_hexes:
        temp_mats[k] = sc.make_mat_color(f"tmp_{k}", hx)
    temp_mats["grey"] = temp_mats["plinth"]
    rects["grey"] = rects["plinth"]
    for k, _ in tex_entries:
        temp_mats[k] = sc.make_mat_color(f"tmp_{k}", "#a8744a")
    mat_glass = sc.make_mat_color("02_glass", sc.PALETTE["glass"], roughness=0.15, alpha=0.42)
    mat_glimpse = sc.make_mat_tex("02_glimpse", os.path.join(FLOW_DIR, "tex_glimpse.png"), roughness=0.92, emission_strength=0.65)
    temp_mats["glass"] = mat_glass
    temp_mats["glimpse"] = mat_glimpse
    mat_sign = sc.make_mat_tex("02_sign", os.path.join(FLOW_DIR, "tex_sign.png"), roughness=0.65)
    mat_shell_atlas = sc.make_mat_tex("02_shell_atlas", shell_atlas_png, roughness=0.82, emission_strength=0.0, spec=0.08)

    def shop02_exterior_extras(g):
        # Left porch: 3 floor pumps + repair bench + orange stand
        for px, col in ((-2.85, "red"), (-2.55, "green"), (-2.25, "yellow")):
            sc.bm_box(g(col), px, -3.95, 0.14, 0.22, 0.12, 0.04)
            sc.bm_cyl(g(col), px, -3.95, 0.44, 0.032, 0.032, 0.58, segs=8)
            sc.bm_box(g("iron"), px, -3.95, 0.74, 0.20, 0.04, 0.04)
        sc.bm_box(g("wood"), -2.25, -3.55, 0.56, 1.05, 0.48, 0.06)
        for sx in (-2.70, -1.80):
            sc.bm_box(g("wood_dk"), sx, -3.55, 0.34, 0.06, 0.42, 0.44)
        sc.add_bicycle_geom(g, "orange", -1.45, -3.85, 0.52, scale=0.82, rot_z=math.pi / 2, complete=False)
        # Right porch: 4 parked bicycles (red, blue, yellow, green)
        sc.bm_box(g("iron"), 1.95, -3.65, 0.14, 1.95, 0.52, 0.04)
        for bx, col in ((1.15, "red"), (1.68, "blue"), (2.22, "yellow"), (2.75, "green")):
            sc.add_bicycle_geom(g, col, bx, -3.65, 0.12, scale=0.88, rot_z=0.0, complete=True)
        # Right exterior wall (+3.40): 2 slats + 6 hanging wheels + lower bench
        for wz, wy_list in ((2.05, (-1.6, -0.3, 1.0, 2.3)), (1.25, (-0.95, 1.65))):
            sc.bm_box(g("wood"), 3.44, 0.35, wz, 0.06, 4.40, 0.08)
            for wy in wy_list:
                sc.bm_torus(g("iron"), 3.49, wy, wz - 0.18, 0.26, 0.032, 16, 6, rot=(0, math.pi / 2, 0))
        sc.bm_box(g("wood"), 3.48, 0.35, 0.45, 0.36, 2.50, 0.68)

    shell_atlas_obj, ngoai_objs = sc.build_shophouse_shell(
        "02_ngoai", temp_mats, mat_sign, shop_extras_fn=shop02_exterior_extras
    )
    sc.apply_box_uv(shell_atlas_obj, "UVMap", tex_scale=0.5)
    for k, rect in rects.items():
        if k == "grey":
            sc.set_uv_rect_for_mat(shell_atlas_obj, "tmp_plinth", rect, "UVMap", tile_repeat=(0.1, 0.1))
            continue
        repeat = (0.95, 0.55) if k == "awning" else ((0.45, 0.45) if k in ("roof", "shutter", "wood_tex") else (0.1, 0.1))
        sc.set_uv_rect_for_mat(shell_atlas_obj, f"tmp_{k}", rect, "UVMap", tile_repeat=repeat)
    shell_atlas_obj.data.materials.clear()
    shell_atlas_obj.data.materials.append(mat_shell_atlas)

    ngoai_con = {
        "front": os.path.join(FLOW_DIR, "shell", "front.png"),
        "right": os.path.join(FLOW_DIR, "shell", "right.png"),
        "top": os.path.join(FLOW_DIR, "shell", "top.png"),
    }
    ngoai_match = c3d.match(ngoai_objs, ngoai_con, os.path.join(EVAL_DIR, "ngoai_match"), res=512)
    ngoai_tris = sc.count_tris(ngoai_objs)
    ngoai_mats = len({m.name for o in ngoai_objs for m in o.data.materials if m})
    ngoai_glb = os.path.join(OUT_GLB_DIR, "02-ngoai.glb")
    ngoai_kb = sc.export_draco_glb(ngoai_objs, ngoai_glb)
    print(f"=== 02-ngoai: DIEM={ngoai_match['diem']} TRIS={ngoai_tris} MATS={ngoai_mats} KB={ngoai_kb} | {ngoai_match['views']}", flush=True)

    for o in ngoai_objs:
        o.hide_render = True
        o.hide_viewport = True

    # ==========================================================================
    # 2. Build & Match all 9 main items of 02-trong
    # ==========================================================================
    item_mats = {k: sc.make_mat_color(f"it2_{k}", hx) for k, hx in sc.PALETTE.items()}
    item_mats["glass"] = sc.make_mat_color("it2_glass", sc.PALETTE["glass"], roughness=0.2)

    # Clear >= 1.6m aisle from door (0, -3.05) toward counter/rack
    # Rotated 180 deg around Z before export so doorway lands at glTF -Z (LÔI RA z=0); 02-shopkeeper omitted (VRM dynamic NPC)
    items_spec = [
        ("01-counter",      sc.build_counter("01-counter", item_mats, False, True),          ( 1.95,  0.35, 0.12), (0, 0, 0.0),          "left",  7.0),
        ("03-repair-bench", build_repair_bench(item_mats),                                   (-2.65, -0.35, 0.12), (0, 0, math.pi / 2),  "right", 6.0),
        ("04-repair-stand", build_repair_stand(item_mats),                                   (-1.45, -0.45, 0.12), (0, 0, -0.35),        "right", 6.0),
        ("05-bike-rack",    build_bike_rack(item_mats),                                      (-1.35,  2.55, 0.12), (0, 0, 0.0),          "right", 6.0),
        ("06-wall-wheels",  build_wall_wheels(item_mats),                                    (-1.45,  4.06, 1.35), (0, 0, 0.0),          "left",  6.0),
        ("07-helmet-shelf", build_helmet_shelf(item_mats),                                   ( 0.85,  3.85, 0.12), (0, 0, 0.0),          "left",  6.0),
        ("08-tool-board",   build_tool_board(item_mats),                                     ( 2.15,  4.06, 1.45), (0, 0, 0.0),          "left",  6.0),
        ("09-pumps",        build_pumps(item_mats),                                          ( 2.35, -1.75, 0.12), (0, 0, -math.pi / 2), "left",  6.0),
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

    items_atlas_png = os.path.join(EVAL_DIR, "02_trong_items_atlas.png")
    sc.pack_baked_items_atlas(baked_results, items_atlas_png, size=1024)
    mat_items_atlas = sc.make_mat_tex("02_items_atlas", items_atlas_png, uv_name="UVMap", roughness=0.82)
    baked_objs = []
    for obj_b, _ in baked_results:
        obj_b.location = (-obj_b.location.x, -obj_b.location.y, obj_b.location.z)
        obj_b.rotation_euler.z += math.pi
        obj_b.data.materials.clear()
        obj_b.data.materials.append(mat_items_atlas)
        baked_objs.append(obj_b)
    items_merged = c3d.prepare(baked_objs, name="02_items", preserve_materials=True, copy=False)
    items_merged.data.materials.clear()
    items_merged.data.materials.append(mat_items_atlas)
    trong_objs = [items_merged]

    # 3. Room enclosure (cutaway walls, no ceiling) + dark grey rubber repair mat
    room_atlas_png = os.path.join(EVAL_DIR, "02_trong_room_atlas.png")
    room_rects = sc.build_shell_atlas(
        FLOW_DIR, room_atlas_png,
        [("wall", sc.PALETTE["cream"]), ("wainscot", sc.PALETTE["wood_dk"]), ("mat", sc.PALETTE["iron"])],
        [("floor", "tex_wood.png"), ("shutter", "tex_shutter.png")],
    )
    rtmp = {
        "floor": sc.make_mat_color("rt2_floor", sc.PALETTE["wood"]),
        "wall": sc.make_mat_color("rt2_wall", sc.PALETTE["cream"]),
        "wainscot": sc.make_mat_color("rt2_wainscot", sc.PALETTE["wood_dk"]),
        "shutter": sc.make_mat_color("rt2_shutter", sc.PALETTE["shutter"]),
        "mat": sc.make_mat_color("rt2_mat", sc.PALETTE["iron"]),
    }
    bms_room = sc.build_room_enclosure("02_room", rtmp["wall"], rtmp["shutter"], w=6.64, y_front=-4.20, y_back=4.20, has_ceiling=False)
    sc.bm_box(bms_room.setdefault("mat", bmesh.new()), -1.90, -0.45, 0.132, 1.95, 2.15, 0.02)
    room_parts = [sc.new_mesh_obj(f"02_room_{k}", bm, mat=rtmp[k]) for k, bm in bms_room.items()]
    room_obj = c3d.prepare(room_parts, name="02_room", preserve_materials=True, copy=False)
    sc.apply_box_uv(room_obj, "UVMap", tex_scale=0.5)
    for k, rect in room_rects.items():
        rep = (0.55, 0.55) if k == "floor" else ((0.45, 0.45) if k == "shutter" else (0.1, 0.1))
        sc.set_uv_rect_for_mat(room_obj, f"rt2_{k}", rect, "UVMap", tile_repeat=rep)
    room_obj.rotation_euler.z = math.pi
    bpy.context.view_layer.objects.active = room_obj
    room_obj.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    mat_room_atlas = sc.make_mat_tex("02_room_atlas", room_atlas_png, uv_name="UVMap", roughness=0.85)
    room_obj.data.materials.clear()
    room_obj.data.materials.append(mat_room_atlas)
    trong_objs.insert(0, room_obj)

    trong_tris = sc.count_tris(trong_objs)
    trong_mats = len({m.name for o in trong_objs for m in o.data.materials if m})
    trong_glb = os.path.join(OUT_GLB_DIR, "02-trong.glb")
    trong_kb = sc.export_draco_glb(trong_objs, trong_glb)
    print(f"=== 02-trong: TRIS={trong_tris} MATS={trong_mats} KB={trong_kb}", flush=True)

    meta = {
        "id": "02-banh-xe-vang",
        "name": "Bánh Xe Vàng",
        "size": [6.8, 8.5, 9.04],
        "door": [0.0, -4.2],
        "doorWidth": 2.4,
        "doorHeight": 2.72,
        "walkwayClearMin": 1.8,
        "shopkeeper": {"x": -1.95, "z": 1.25, "ry": 3.1416, "label": "Thợ xe đạp Bánh Xe Vàng"},
        "colliders": [
            sc.blender_to_gltf_box(-1.95, -0.35, 1.44, 0.60, math.pi),          # 01-counter
            sc.blender_to_gltf_box( 2.65,  0.35, 0.62, 1.36, math.pi * 1.5),    # 03-repair-bench
            sc.blender_to_gltf_box( 1.45,  0.45, 1.25, 0.56, math.pi - 0.35),   # 04-repair-stand
            sc.blender_to_gltf_box( 1.35, -2.55, 1.70, 1.25, math.pi),          # 05-bike-rack
            sc.blender_to_gltf_box(-0.85, -3.85, 0.54, 0.38, math.pi),          # 07-helmet-shelf
            sc.blender_to_gltf_box(-2.35,  1.75, 0.32, 1.25, math.pi * 0.5),    # 09-pumps
        ],
        "metrics": {
            "ngoai_tris": ngoai_tris, "ngoai_mats": ngoai_mats, "ngoai_kb": ngoai_kb,
            "trong_tris": trong_tris, "trong_mats": trong_mats, "trong_kb": trong_kb,
            "ngoai_match": ngoai_match["diem"],
            "items_match": item_scores,
        },
    }
    json_path = os.path.join(OUT_GLB_DIR, "02.json")
    with open(json_path, "w", encoding="utf8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)

    blend_path = os.path.join(EVAL_DIR, "shop02.blend")
    for o in ngoai_objs:
        o.hide_render = False
        o.hide_viewport = False
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print("SHOP02_DONE", flush=True)


if __name__ == "__main__":
    build_shop02()
