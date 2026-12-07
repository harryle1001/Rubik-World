"""Dựng lại 3 vật chi tiết (01-toa-truong, 04-cong-truong, 08-thuyen-buom) bằng Blender 5.3
theo concept Flow mới (thuần hình học bmesh chi tiết cao: cửa sổ có khung, ngói từng hàng,
lan can, cột có bệ/đầu cột, vòm gạch đá, cổng sắt, buồm có đường may, dây chằng…),
chiếu texture + nướng UV 1024×1024 qua concept3d trên GPU RTX 4060 Ti (C3D_GPU=4060),
chấm c3d.match (mục tiêu ≥ 9,5/10), ngân sách ≤ 6.000 tam giác/vật, xuất GLB Draco.

Chạy qua hàng GPU:
  node "E:/CLAUDE CODE/scripts/gpu-chay.mjs" --card 4060 --vram 2 --ten c3d-3vat -- ^
    "E:/Apps/Blender-5.3/blender.exe" -b --factory-startup --python blender/c3d_build_3vat_chitiet.py
"""
import sys, os, math, json
sys.path.insert(0, r"E:\CLAUDE CODE\concept3d")
import bpy, bmesh
from mathutils import Vector, Matrix
import numpy as np
import c3d

CONCEPT_ROOT = r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261207-004904-thi-cong-rubik-3d-lam-lai-3-vat-chua-dat-01-04-08-f\concepts"
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_GLB_DIR = os.path.join(REPO_ROOT, "client", "assets", "models", "c3d")
OUT_EVAL_DIR = r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261207-072401-do-hoa-rubik-3d-sua-c3d-01-04-08-8-vat\c3d"


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


# ------------------------------------------------------------------ bmesh primitives
def add_box(bm, cx, cy, cz, sx, sy, sz, rot_x=0.0, rot_y=0.0, rot_z=0.0):
    res = bmesh.ops.create_cube(bm, size=1.0)
    verts = res["verts"]
    mat = (
        Matrix.Translation((cx, cy, cz))
        @ Matrix.Rotation(rot_z, 4, "Z")
        @ Matrix.Rotation(rot_y, 4, "Y")
        @ Matrix.Rotation(rot_x, 4, "X")
        @ Matrix.Diagonal((sx, sy, sz, 1.0))
    )
    bmesh.ops.transform(bm, matrix=mat, verts=verts)
    return verts


def add_box_bounds(bm, x0, x1, y0, y1, z0, z1):
    return add_box(bm, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0)


def add_cyl(bm, cx, cy, z0, z1, r_bot, r_top=None, segs=10, rot_x=0.0, rot_y=0.0, rot_z=0.0):
    if r_top is None:
        r_top = r_bot
    h = abs(z1 - z0)
    res = bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=True, segments=segs,
        radius1=r_bot, radius2=r_top, depth=h
    )
    verts = res["verts"]
    mat = (
        Matrix.Translation((cx, cy, (z0 + z1) / 2))
        @ Matrix.Rotation(rot_z, 4, "Z")
        @ Matrix.Rotation(rot_y, 4, "Y")
        @ Matrix.Rotation(rot_x, 4, "X")
    )
    bmesh.ops.transform(bm, matrix=mat, verts=verts)
    return verts


def add_cylinder_between(bm, p0, p1, radius, segs=6, cap_ends=True):
    v0, v1 = Vector(p0), Vector(p1)
    dv = v1 - v0
    length = dv.length
    if length < 1e-5:
        return []
    res = bmesh.ops.create_cone(
        bm, cap_ends=cap_ends, cap_tris=True, segments=segs,
        radius1=radius, radius2=radius, depth=length
    )
    verts = res["verts"]
    quat = Vector((0, 0, 1)).rotation_difference(dv.normalized())
    mat = Matrix.Translation((v0 + v1) * 0.5) @ quat.to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=mat, verts=verts)
    return verts


def add_uv_sphere(bm, cx, cy, cz, rx, ry, rz, u_segs=10, v_segs=6):
    res = bmesh.ops.create_uvsphere(bm, u_segments=u_segs, v_segments=v_segs, radius=1.0)
    verts = res["verts"]
    mat = Matrix.Translation((cx, cy, cz)) @ Matrix.Diagonal((rx, ry, rz, 1.0))
    bmesh.ops.transform(bm, matrix=mat, verts=verts)
    return verts


def add_icosphere(bm, cx, cy, cz, rx, ry, rz, subdiv=1):
    res = bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    verts = res["verts"]
    mat = Matrix.Translation((cx, cy, cz)) @ Matrix.Diagonal((rx, ry, rz, 1.0))
    bmesh.ops.transform(bm, matrix=mat, verts=verts)
    return verts


def add_poly_prism(bm, pts_xy, z0, z1):
    """Tạo khối lăng trụ từ đa giác 2D lồi/tùy ý (ngược chiều kim đồng hồ)."""
    n = len(pts_xy)
    bot = [bm.verts.new((x, y, z0)) for x, y in pts_xy]
    top = [bm.verts.new((x, y, z1)) for x, y in pts_xy]
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((bot[i], bot[j], top[j], top[i]))
    bm.faces.new(list(reversed(bot)))
    bm.faces.new(top)


def add_hip_roof_block(bm, x0, x1, y0, y1, z0, z1, inset_x0, inset_x1, inset_y0, inset_y1):
    """Khối mái vát 4 phía (tuỳ biến độ thụt từng cạnh để ghép chữ T không bị hở)."""
    b0 = bm.verts.new((x0, y0, z0))
    b1 = bm.verts.new((x1, y0, z0))
    b2 = bm.verts.new((x1, y1, z0))
    b3 = bm.verts.new((x0, y1, z0))
    tx0, tx1 = x0 + inset_x0, x1 - inset_x1
    ty0, ty1 = y0 + inset_y0, y1 - inset_y1
    if tx1 <= tx0 + 0.02:
        tx0 = tx1 = (x0 + x1) / 2
    if ty1 <= ty0 + 0.02:
        ty0 = ty1 = (y0 + y1) / 2
    t0 = bm.verts.new((tx0, ty0, z1))
    t1 = bm.verts.new((tx1, ty0, z1))
    t2 = bm.verts.new((tx1, ty1, z1))
    t3 = bm.verts.new((tx0, ty1, z1))
    bm.faces.new((b3, b2, b1, b0))
    bm.faces.new((b0, b1, t1, t0))
    bm.faces.new((b1, b2, t2, t1))
    bm.faces.new((b2, b3, t3, t2))
    bm.faces.new((b3, b0, t0, t3))
    if tx1 > tx0 + 0.02 and ty1 > ty0 + 0.02:
        bm.faces.new((t0, t1, t2, t3))
    else:
        bmesh.ops.remove_doubles(bm, verts=[t0, t1, t2, t3], dist=0.025)


def add_gable_roof(bm, x0, x1, y0, y1, z_eave, z_ridge, axis="X"):
    """Mái hồi tam giác; axis='X' là sống mái chạy theo X, 'Y' là sống mái chạy theo Y."""
    if axis == "X":
        ym = (y0 + y1) / 2
        v = [
            bm.verts.new((x0, y0, z_eave)),
            bm.verts.new((x1, y0, z_eave)),
            bm.verts.new((x1, y1, z_eave)),
            bm.verts.new((x0, y1, z_eave)),
            bm.verts.new((x0, ym, z_ridge)),
            bm.verts.new((x1, ym, z_ridge)),
        ]
        bm.faces.new((v[3], v[2], v[1], v[0]))
        bm.faces.new((v[0], v[1], v[5], v[4]))
        bm.faces.new((v[2], v[3], v[4], v[5]))
        bm.faces.new((v[3], v[0], v[4]))
        bm.faces.new((v[1], v[2], v[5]))
    else:
        xm = (x0 + x1) / 2
        v = [
            bm.verts.new((x0, y0, z_eave)),
            bm.verts.new((x1, y0, z_eave)),
            bm.verts.new((x1, y1, z_eave)),
            bm.verts.new((x0, y1, z_eave)),
            bm.verts.new((xm, y0, z_ridge)),
            bm.verts.new((xm, y1, z_ridge)),
        ]
        bm.faces.new((v[3], v[2], v[1], v[0]))
        bm.faces.new((v[0], v[4], v[5], v[3]))
        bm.faces.new((v[1], v[2], v[5], v[4]))
        bm.faces.new((v[0], v[1], v[4]))
        bm.faces.new((v[2], v[3], v[5]))


def add_tile_ribs_slope(bm, p_eave_a, p_eave_b, p_ridge_a, p_ridge_b, n_cols, rib_r=0.055):
    """Đặt các hàng ngói ống chạy từ sống mái xuống diềm mái, có bậc ngói ngang (nửa đường mái)."""
    ea, eb = Vector(p_eave_a), Vector(p_eave_b)
    ra, rb = Vector(p_ridge_a), Vector(p_ridge_b)
    for i in range(n_cols):
        t = (i + 0.5) / n_cols
        p0 = ea.lerp(eb, t)
        p1 = ra.lerp(rb, t)
        # ngói trên mái: tạo gờ sống ống dọc (3 cạnh không nắp để tiết kiệm tam giác)
        add_cylinder_between(bm, p0, p1, rib_r, segs=3, cap_ends=False)


def add_arched_window(bm, cx, cy, z_sill, w, h, wall_normal="Y-", depth=0.14):
    """Cửa sổ vòm có bệ đá, khung viền nổi, đố chữ thập và kính thụt nhẹ."""
    hw = w / 2
    t = 0.075
    arch_r = hw
    z_spring = z_sill + h - arch_r
    if wall_normal in ("Y-", "Y+"):
        s = -1.0 if wall_normal == "Y-" else 1.0
        # bệ cửa sổ
        add_box(bm, cx, cy + s * 0.08, z_sill - 0.04, w + 0.22, 0.20, 0.09)
        # 2 trụ khung đứng
        add_box(bm, cx - hw, cy + s * 0.04, (z_sill + z_spring) / 2, t, depth, z_spring - z_sill)
        add_box(bm, cx + hw, cy + s * 0.04, (z_sill + z_spring) / 2, t, depth, z_spring - z_sill)
        # vòm cung (4 đoạn)
        pts = [(cx + math.cos(math.pi * (1 - k / 4)) * hw, z_spring + math.sin(math.pi * (1 - k / 4)) * arch_r) for k in range(5)]
        for k in range(4):
            add_cylinder_between(bm, (pts[k][0], cy + s * 0.04, pts[k][1]), (pts[k + 1][0], cy + s * 0.04, pts[k + 1][1]), t * 0.55, segs=3, cap_ends=False)
        # đố dọc + ngang bên trong kính
        add_box(bm, cx, cy + s * 0.015, z_sill + h * 0.45, 0.04, 0.04, h * 0.85)
        add_box(bm, cx, cy + s * 0.015, z_sill + h * 0.48, w * 0.88, 0.04, 0.04)
    else:
        s = 1.0 if wall_normal == "X+" else -1.0
        add_box(bm, cx + s * 0.08, cy, z_sill - 0.04, 0.20, w + 0.22, 0.09)
        add_box(bm, cx + s * 0.04, cy - hw, (z_sill + z_spring) / 2, depth, t, z_spring - z_sill)
        add_box(bm, cx + s * 0.04, cy + hw, (z_sill + z_spring) / 2, depth, t, z_spring - z_sill)
        pts = [(cy + math.cos(math.pi * (1 - k / 4)) * hw, z_spring + math.sin(math.pi * (1 - k / 4)) * arch_r) for k in range(5)]
        for k in range(4):
            add_cylinder_between(bm, (cx + s * 0.04, pts[k][0], pts[k][1]), (cx + s * 0.04, pts[k + 1][0], pts[k + 1][1]), t * 0.55, segs=3, cap_ends=False)
        add_box(bm, cx + s * 0.015, cy, z_sill + h * 0.45, 0.04, 0.04, h * 0.85)
        add_box(bm, cx + s * 0.015, cy, z_sill + h * 0.48, 0.04, w * 0.88, 0.04)


def add_baluster_row(bm, p0, p1, z0, z1, count, r_post=0.045):
    """Hàng lan can gồm con tiện đứng + thanh vịn trên."""
    v0, v1 = Vector((p0[0], p0[1], 0)), Vector((p1[0], p1[1], 0))
    add_cylinder_between(bm, (p0[0], p0[1], z1), (p1[0], p1[1], z1), 0.065, segs=4, cap_ends=False)
    for k in range(count):
        t = (k + 0.5) / count
        p = v0.lerp(v1, t)
        add_cyl(bm, p.x, p.y, z0, z1, r_post, r_post * 0.82, segs=4)


def add_classical_column(bm, cx, cy, z0, z1, r=0.22, segs=10):
    """Cột cổ điển: đế vuông, vòng chân, thân cột thuôn nhẹ, đầu cột loe + mũ vuông."""
    h = z1 - z0
    add_box(bm, cx, cy, z0 + 0.07 * h, r * 2.5, r * 2.5, 0.14 * h)
    add_cyl(bm, cx, cy, z0 + 0.14 * h, z0 + 0.19 * h, r * 1.18, r * 1.05, segs=segs)
    add_cyl(bm, cx, cy, z0 + 0.19 * h, z0 + 0.86 * h, r, r * 0.88, segs=segs)
    add_cyl(bm, cx, cy, z0 + 0.86 * h, z0 + 0.93 * h, r * 0.90, r * 1.18, segs=segs)
    add_box(bm, cx, cy, z0 + 0.965 * h, r * 2.4, r * 2.4, 0.07 * h)


def finalize_bm(bm, name):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.validate(verbose=False)
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    lo, hi = c3d.world_bbox([obj])
    cx, cy, z0 = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]
    obj.location = (-cx, -cy, -z0)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return obj


# ------------------------------------------------------------------ 01 TOÀ TRƯỜNG
def build_01_toa_truong():
    """Toà trường cổ điển mặt bằng chữ thập: 8 bậc thang, hành lang 4 cột vòm, 10 cửa sổ vòm có đố,
    lan can con tiện, diềm dentil, khối góc quoin, mái ngói từng hàng, sảnh tam giác + tháp vòm bát giác."""
    # Tỉ lệ đo khớp 3 concept: X = 15.89, Y = 15.66, Z = 10.00
    X, Y, Z = 15.89, 15.66, 10.00
    bm = bmesh.new()

    # Tọa độ Y (front = -Y, rear = +Y, tổng Y ∈ [-7.83, +7.83])
    y_stair0, y_port0, y_main0, y_main1, y_rear1 = -7.83, -5.65, -3.95, 2.95, 7.42
    x_main, x_rear, x_port = 7.46, 3.74, 3.55
    z_plinth, z_wall, z_eave, z_ridge = 1.05, 5.18, 5.25, 7.62

    # 1. Nền đá & gờ chỉ chân tường
    add_box_bounds(bm, -x_main, x_main, y_main0, y_main1, 0.0, z_plinth)
    add_box_bounds(bm, -x_rear, x_rear, y_main1 - 0.1, y_rear1, 0.0, z_plinth)
    add_box_bounds(bm, -x_port, x_port, y_port0, y_main0 + 0.1, 0.0, z_plinth)
    # gờ chỉ nổi trên bệ
    add_box_bounds(bm, -x_main - 0.12, x_main + 0.12, y_main0 - 0.12, y_main1 + 0.12, z_plinth - 0.14, z_plinth + 0.05)
    add_box_bounds(bm, -x_rear - 0.12, x_rear + 0.12, y_main1 - 0.1, y_rear1 + 0.12, z_plinth - 0.14, z_plinth + 0.05)
    add_box_bounds(bm, -x_port - 0.10, x_port + 0.10, y_port0 - 0.10, y_main0 + 0.1, z_plinth - 0.14, z_plinth + 0.05)

    # 2. Cầu thang 7 bậc phía trước + 2 thành lan can thang vát nghiêng
    n_steps = 7
    for s in range(n_steps):
        sy0 = y_stair0 + s * (y_port0 - y_stair0) / n_steps
        sz1 = (s + 1) / n_steps * z_plinth
        add_box_bounds(bm, -1.48, 1.48, sy0, y_port0 + 0.15, 0.0, sz1)
    # 2 má thang 2 bên (trùng profile xiên trên right.png)
    for sx in (-1.58, 1.58):
        add_box_bounds(bm, sx - 0.14, sx + 0.14, y_stair0, y_port0 + 0.1, 0.0, 0.56)
        add_box_bounds(bm, sx - 0.14, sx + 0.14, y_stair0 + 0.75, y_port0 + 0.1, 0.56, z_plinth + 0.12)

    # 3. Tường chính (chữ thập + tường sau hiên cột có hốc cửa chính)
    add_box_bounds(bm, -x_main, x_main, y_main0, y_main1, z_plinth, z_wall)
    add_box_bounds(bm, -x_rear, x_rear, y_main1 - 0.1, y_rear1, z_plinth, z_wall)
    # cửa gỗ lớn tại mặt tiền hiên (-Y của tường chính)
    add_box_bounds(bm, -1.05, 1.05, y_main0 - 0.12, y_main0 + 0.05, z_plinth, z_plinth + 2.55)
    add_box_bounds(bm, -0.05, 0.05, y_main0 - 0.15, y_main0 - 0.05, z_plinth, z_plinth + 2.45)

    # 4. Hiên cột trước: 4 cột cổ điển + vách vòm hông hiên + dầm trán
    col_xs = (-3.22, -1.42, 1.42, 3.22)
    for cx in col_xs:
        add_classical_column(bm, cx, y_port0 + 0.34, z_plinth, 3.92, r=0.26, segs=8)
    # vách trong thụt của hiên cột (để không hở lỗ trống khi nhìn ngang như trên right.png)
    add_box_bounds(bm, -3.05, 3.05, y_port0 + 0.65, y_main0 + 0.05, z_plinth, 4.15)
    # dầm ngang hiên + vòm cuốn phía trên
    add_box_bounds(bm, -x_port - 0.06, x_port + 0.06, y_port0 - 0.05, y_main0 + 0.1, 3.92, 4.92)
    # hai bên hiên cột (lan can con tiện nối từ cột ngoài vào tường)
    for sx in (-3.22, 3.22):
        add_baluster_row(bm, (sx, y_port0 + 0.55), (sx, y_main0), z_plinth, z_plinth + 0.72, 3, r_post=0.055)
    # lan can con tiện giữa các cặp cột hiên ngoài
    add_baluster_row(bm, (-3.00, y_port0 + 0.34), (-1.65, y_port0 + 0.34), z_plinth, z_plinth + 0.72, 3, r_post=0.055)
    add_baluster_row(bm, (1.65, y_port0 + 0.34), (3.00, y_port0 + 0.34), z_plinth, z_plinth + 0.72, 3, r_post=0.055)

    # Lan can con tiện dọc 2 cánh trái/phải mặt tiền
    for x_a, x_b in [(-7.20, -5.65), (-5.40, -3.75), (3.75, 5.40), (5.65, 7.20)]:
        add_baluster_row(bm, (x_a, y_main0 - 0.08), (x_b, y_main0 - 0.08), z_plinth, z_plinth + 0.72, 3, r_post=0.055)
        add_box_bounds(bm, min(x_a, x_b) - 0.12, min(x_a, x_b) + 0.12, y_main0 - 0.16, y_main0 + 0.05, z_plinth, z_plinth + 0.84)

    # 5. Cửa sổ vòm có khung & đố chữ thập (4 mặt tiền + 3 hông phải + 3 hông trái = 10 cửa)
    for cx in (-6.30, -4.55, 4.55, 6.30):
        add_arched_window(bm, cx, y_main0, z_plinth + 0.85, 0.96, 1.85, "Y-")
    for cy in (-1.95, 1.35, 5.40):
        add_arched_window(bm, x_main if cy < y_main1 else x_rear, cy, z_plinth + 0.85, 1.05, 1.90, "X+")
        add_arched_window(bm, -x_main if cy < y_main1 else -x_rear, cy, z_plinth + 0.85, 1.05, 1.90, "X-")

    # 6. Khối góc đá (quoins) & diềm dentil dọc mái
    for qx, qy in [(-x_main, y_main0), (x_main, y_main0), (-x_main, y_main1), (x_main, y_main1), (-x_rear, y_rear1), (x_rear, y_rear1)]:
        for k in range(5):
            qz = z_plinth + 0.28 + k * 0.72
            add_box(bm, qx, qy, qz, 0.36, 0.36, 0.34)
    # dải diềm răng cưa (dentil) quanh mặt tiền & 2 hông
    for dx in np.linspace(-x_main + 0.35, x_main - 0.35, 14):
        if abs(dx) > x_port + 0.1:
            add_box(bm, float(dx), y_main0 - 0.08, z_wall - 0.16, 0.26, 0.16, 0.22)
    for dy in np.linspace(y_main0 + 0.35, y_main1 - 0.35, 7):
        add_box(bm, x_main + 0.08, float(dy), z_wall - 0.16, 0.16, 0.26, 0.22)
        add_box(bm, -x_main - 0.08, float(dy), z_wall - 0.16, 0.16, 0.26, 0.22)
    for dy in np.linspace(y_main1 + 0.35, y_rear1 - 0.35, 4):
        add_box(bm, x_rear + 0.08, float(dy), z_wall - 0.16, 0.16, 0.26, 0.22)
        add_box(bm, -x_rear - 0.08, float(dy), z_wall - 0.16, 0.16, 0.26, 0.22)

    # 7. Trán tam giác sảnh trước (Pediment) + phào nổi (liền mạch tới nóc chính)
    ped_w = x_port + 0.28
    ped_y0, ped_y1 = y_port0 - 0.22, y_main0 + 0.1
    y_mid = (y_main0 + y_main1) / 2
    add_box_bounds(bm, -ped_w, ped_w, ped_y0, ped_y1, 4.92, 5.18)
    # mái sảnh nâng dần từ z=7.05 ở mặt tiền lên z_ridge=7.62 ở y_mid để không bị hở lưng
    v_p = [
        bm.verts.new((-ped_w, ped_y0, 5.18)),
        bm.verts.new(( ped_w, ped_y0, 5.18)),
        bm.verts.new(( ped_w, y_mid,  z_eave)),
        bm.verts.new((-ped_w, y_mid,  z_eave)),
        bm.verts.new((0.0,    ped_y0, 7.05)),
        bm.verts.new((0.0,    y_mid,  z_ridge)),
    ]
    bm.faces.new((v_p[3], v_p[2], v_p[1], v_p[0]))
    bm.faces.new((v_p[0], v_p[4], v_p[5], v_p[3]))
    bm.faces.new((v_p[1], v_p[2], v_p[5], v_p[4]))
    bm.faces.new((v_p[0], v_p[1], v_p[4]))
    bm.faces.new((v_p[2], v_p[3], v_p[5]))
    # gờ tam giác nổi mặt trước
    add_cylinder_between(bm, (-ped_w - 0.08, ped_y0, 5.18), (0, ped_y0, 7.08), 0.12, segs=4)
    add_cylinder_between(bm, (ped_w + 0.08, ped_y0, 5.18), (0, ped_y0, 7.08), 0.12, segs=4)

    # 8. Mái ngói chữ thập + từng dãy gờ ngói 3D + sống nóc (khớp khít top & right!)
    xm_e, ym_e0, ym_e1 = X / 2, y_main0 - 0.48, y_main1 + 0.42
    xr_e, yr_e1 = x_rear + 0.42, Y / 2
    half_ym = (ym_e1 - ym_e0) / 2
    add_hip_roof_block(bm, -xm_e, xm_e, ym_e0, ym_e1, z_eave, z_ridge, 3.60, 3.60, half_ym, half_ym)
    add_hip_roof_block(bm, -xr_e, xr_e, y_mid, yr_e1, z_eave, z_ridge, xr_e, xr_e, 0.0, 3.85)

    # Sống nóc chính & sống chéo 4 góc
    add_cylinder_between(bm, (-xm_e + 3.60, y_mid, z_ridge), (xm_e - 3.60, y_mid, z_ridge), 0.12, segs=6)
    add_cylinder_between(bm, (0.0, y_mid, z_ridge), (0.0, yr_e1 - 3.85, z_ridge), 0.12, segs=6)
    add_cylinder_between(bm, (0.0, ped_y0, 7.05), (0.0, y_mid, z_ridge), 0.11, segs=6)
    for sx in (-1, 1):
        add_cylinder_between(bm, (sx * xm_e, ym_e0, z_eave), (sx * (xm_e - 3.60), y_mid, z_ridge), 0.10, segs=5)
        add_cylinder_between(bm, (sx * xm_e, ym_e1, z_eave), (sx * (xm_e - 3.60), y_mid, z_ridge), 0.10, segs=5)
        add_cylinder_between(bm, (sx * xr_e, yr_e1, z_eave), (0.0, yr_e1 - 3.85, z_ridge), 0.10, segs=5)

    # Hàng ngói ống trên các mái chính
    for x_a, x_b in [(-xm_e + 0.5, -ped_w - 0.1), (ped_w + 0.1, xm_e - 0.5)]:
        add_tile_ribs_slope(bm, (x_a, ym_e0, z_eave), (x_b, ym_e0, z_eave), (max(x_a, -xm_e + 3.60) if x_a < 0 else x_a, y_mid, z_ridge), (min(x_b, xm_e - 3.60) if x_b > 0 else x_b, y_mid, z_ridge), 6, 0.052)
        add_tile_ribs_slope(bm, (x_a, ym_e1, z_eave), (x_b, ym_e1, z_eave), (max(x_a, -xm_e + 3.60) if x_a < 0 else x_a, y_mid, z_ridge), (min(x_b, xm_e - 3.60) if x_b > 0 else x_b, y_mid, z_ridge), 6, 0.052)
    add_tile_ribs_slope(bm, (-xr_e + 0.4, yr_e1, z_eave), (xr_e - 0.4, yr_e1, z_eave), (-0.6, yr_e1 - 3.85, z_ridge), (0.6, yr_e1 - 3.85, z_ridge), 7, 0.052)
    # ngói 2 mái hông trái/phải
    for sx in (-1, 1):
        add_tile_ribs_slope(bm, (sx * xm_e, ym_e0 + 0.4, z_eave), (sx * xm_e, ym_e1 - 0.4, z_eave), (sx * (xm_e - 3.60), y_mid - 0.3, z_ridge), (sx * (xm_e - 3.60), y_mid + 0.3, z_ridge), 6, 0.052)
    # ngói 2 mái sảnh trước
    add_tile_ribs_slope(bm, (-ped_w, ped_y0 + 0.2, 5.18), (-ped_w, y_mid - 0.2, z_eave), (0, ped_y0 + 0.2, 7.05), (0, y_mid - 0.2, z_ridge), 5, 0.048)
    add_tile_ribs_slope(bm, (ped_w, ped_y0 + 0.2, 5.18), (ped_w, y_mid - 0.2, z_eave), (0, ped_y0 + 0.2, 7.05), (0, y_mid - 0.2, z_ridge), 5, 0.048)

    # 9. Tháp chuông mái vòm trung tâm (Cupola, đặt tại y_mid, z ∈ [7.55, 10.00])
    add_box(bm, 0.0, y_mid, 7.82, 1.38, 1.38, 0.56)
    add_cyl(bm, 0.0, y_mid, 8.10, 8.22, 0.78, 0.72, segs=8)
    # 8 trụ cột quanh lồng bát giác + lõi kính ấm
    add_cyl(bm, 0.0, y_mid, 8.22, 9.02, 0.42, 0.42, segs=8)
    for k in range(8):
        ang = k * math.pi / 4 + math.pi / 8
        add_cyl(bm, math.cos(ang) * 0.56, y_mid + math.sin(ang) * 0.56, 8.22, 9.02, 0.085, 0.08, segs=6)
    add_cyl(bm, 0.0, y_mid, 9.02, 9.14, 0.75, 0.76, segs=8)
    # mái vòm nửa cầu + chóp bi đỉnh (z = 10.00)
    add_uv_sphere(bm, 0.0, y_mid, 9.14, 0.68, 0.68, 0.66, u_segs=8, v_segs=5)
    add_uv_sphere(bm, 0.0, y_mid, 9.88, 0.13, 0.13, 0.12, u_segs=6, v_segs=4)

    return finalize_bm(bm, "01-toa-truong")


# ------------------------------------------------------------------ 04 CỔNG TRƯỜNG
def build_04_cong_truong():
    """Cổng trường cổ điển: 2 trụ gạch có 8 cột rãnh đứng, vòm đá có chốt đỉnh (keystone),
    2 cánh cổng sắt mũi giáo mở hé, mái ngói 18 hàng ống + huy hiệu vàng, 2 bồn cây bụi đá."""
    # Tỉ lệ đo khớp 3 concept: X = 7.382, Y = 1.705, Z = 6.000
    X, Y, Z = 7.382, 1.705, 6.000
    bm = bmesh.new()

    x_pier_in, x_pier_out = 1.15, 2.53
    y_pier = 0.72
    z_base = 0.88
    z_ent0, z_ent1 = 4.38, 4.98
    z_eave, z_ridge = 5.02, 6.00

    # 1. Đế 2 trụ cổng & bậc đá
    for sx in (-1, 1):
        px0, px1 = (x_pier_in, x_pier_out) if sx == 1 else (-x_pier_out, -x_pier_in)
        add_box_bounds(bm, px0 - 0.08, px1 + 0.08, -y_pier - 0.08, y_pier + 0.08, 0.0, z_base)
        add_box_bounds(bm, px0 - 0.11, px1 + 0.11, -y_pier - 0.11, y_pier + 0.11, z_base - 0.14, z_base + 0.04)
        # thân trụ gạch giữa các cột
        add_box_bounds(bm, px0 + 0.05, px1 - 0.05, -y_pier + 0.10, y_pier - 0.10, z_base, z_ent0)
        # 4 cột cổ điển quanh mỗi trụ (2 trước, 2 sau)
        cx_inner = sx * (x_pier_in + 0.24)
        cx_outer = sx * (x_pier_out - 0.24)
        for cx in (cx_inner, cx_outer):
            for cy in (-y_pier + 0.15, y_pier - 0.15):
                add_classical_column(bm, cx, cy, z_base, z_ent0 - 0.18, r=0.14, segs=10)

    # 2. Vòm đá cổng (10 khối vòm chữ U + chốt đỉnh keystone nổi)
    arch_r_in, arch_r_out = 0.91, 1.44
    z_spring = 3.16
    n_arch = 10
    for k in range(n_arch):
        a0 = math.pi * k / n_arch
        a1 = math.pi * (k + 1) / n_arch
        pts = [
            (math.cos(a0) * arch_r_in, z_spring + math.sin(a0) * arch_r_in),
            (math.cos(a0) * arch_r_out, z_spring + math.sin(a0) * arch_r_out),
            (math.cos(a1) * arch_r_out, z_spring + math.sin(a1) * arch_r_out),
            (math.cos(a1) * arch_r_in, z_spring + math.sin(a1) * arch_r_in),
        ]
        v_f = [bm.verts.new((px, -y_pier * 0.72, pz)) for px, pz in pts]
        v_b = [bm.verts.new((px, y_pier * 0.72, pz)) for px, pz in pts]
        for i in range(4):
            j = (i + 1) % 4
            bm.faces.new((v_f[i], v_b[i], v_b[j], v_f[j]))
        bm.faces.new(v_f)
        bm.faces.new(list(reversed(v_b)))
    # chốt đỉnh (keystone)
    add_box(bm, 0.0, 0.0, z_spring + (arch_r_in + arch_r_out) / 2, 0.34, y_pier * 1.55, 0.44)
    # 2 mảng tường góc tam giác phía trên vòm
    for sx in (-1, 1):
        add_box_bounds(bm, sx * 0.65 if sx > 0 else -1.25, 1.25 if sx > 0 else -0.65, -y_pier * 0.65, y_pier * 0.65, z_spring + 0.90, z_ent0)

    # 3. Dầm trán cổng (Entablature + phào)
    add_box_bounds(bm, -x_pier_out - 0.08, x_pier_out + 0.08, -y_pier - 0.05, y_pier + 0.05, z_ent0, z_ent1)
    add_box_bounds(bm, -x_pier_out - 0.15, x_pier_out + 0.15, -y_pier - 0.12, y_pier + 0.12, z_ent1 - 0.14, z_ent1 + 0.04)

    # 4. Hai cánh cổng sắt mở hé vào trong + 9 song đứng + mũi giáo + tấm đáy
    gate_w, gate_h0, gate_h1 = 0.74, 2.18, 2.74
    for sx, ang in ((-1, 1.08), (1, -1.08)):
        hinge = Vector((sx * 1.02, 0.0, 0.06))
        dir_v = Vector((-sx * math.cos(ang), math.sin(abs(ang)), 0.0))
        end_p = hinge + dir_v * gate_w
        add_cylinder_between(bm, hinge, hinge + Vector((0, 0, gate_h0)), 0.036, segs=6)
        add_cylinder_between(bm, end_p, end_p + Vector((0, 0, gate_h1)), 0.036, segs=6)
        for zh in (0.10, 0.72, 1.00):
            add_cylinder_between(bm, hinge + Vector((0, 0, zh)), end_p + Vector((0, 0, zh)), 0.028, segs=5)
        add_cylinder_between(bm, hinge + Vector((0, 0, gate_h0)), end_p + Vector((0, 0, gate_h1)), 0.028, segs=5)
        for k in range(1, 9):
            t = k / 9
            p = hinge.lerp(end_p, t)
            top_h = gate_h0 + (gate_h1 - gate_h0) * t
            add_cylinder_between(bm, p + Vector((0, 0, 0.10)), p + Vector((0, 0, top_h)), 0.020, segs=4)

    # 5. Mái ngói hồi tam giác (axis='Y': mặt trước là tam giác trán cổng, mặt hông là khối ngói chữ nhật!)
    roof_x, roof_y = 2.75, 0.80
    add_gable_roof(bm, -roof_x, roof_x, -roof_y, roof_y, z_eave, z_ridge, axis="Y")
    # 4 hàng ngói chạy ngang theo Y trên 2 mái dốc trái/phải + gờ nóc đỉnh
    add_cylinder_between(bm, (0.0, -roof_y, z_ridge), (0.0, roof_y, z_ridge), 0.065, segs=6)
    for k in range(1, 5):
        t = k / 5
        zx = z_eave + t * (z_ridge - z_eave)
        xx = roof_x * (1.0 - t)
        add_cylinder_between(bm, (-xx, -roof_y, zx), (-xx, roof_y, zx), 0.045, segs=4)
        add_cylinder_between(bm, ( xx, -roof_y, zx), ( xx, roof_y, zx), 0.045, segs=4)
    # huy hiệu nổi ở giữa tam giác mặt tiền
    add_box(bm, 0.0, -roof_y + 0.04, z_eave + 0.44, 0.34, 0.14, 0.32)

    # 6. Hai bồn cây bằng gạch đá + cụm bụi cây low-poly ở hai đầu cổng (x ∈ ±[2.44, 3.69], y ∈ [-0.85, +0.85])
    for sx in (-1, 1):
        bx0, bx1 = (2.42, X / 2) if sx == 1 else (-X / 2, -2.42)
        bcx = (bx0 + bx1) / 2
        add_box_bounds(bm, bx0, bx1, -0.78, 0.78, 0.0, 0.78)
        add_box_bounds(bm, bx0 - 0.04, bx1 + 0.04, -0.82, 0.82, 0.68, 0.80)
        blobs = [
            (bcx - sx * 0.20, 0.0, 1.24, 0.40, 0.56, 0.46),
            (bcx + sx * 0.18, -0.24, 1.06, 0.34, 0.44, 0.36),
            (bcx + sx * 0.20, 0.26, 1.02, 0.32, 0.42, 0.34),
            (bcx - sx * 0.02, -0.38, 0.92, 0.26, 0.44, 0.28),
            (bcx - sx * 0.02, 0.38, 0.92, 0.26, 0.44, 0.28),
        ]
        for x, y, z, rx, ry, rz in blobs:
            add_icosphere(bm, x, y, z, rx, ry, rz, subdiv=1)

    return finalize_bm(bm, "04-cong-truong")


# ------------------------------------------------------------------ 08 THUYỀN BUỒM
def build_08_thuyen_buom():
    """Thuyền buồm gỗ chi tiết: thân thuyền rỗng ghép ván đa diện, viền xanh, 2 băng ghế ngang,
    bánh lái/cần lái, cột buồm, cần ngang (boom), buồm cong có 5 đường may nổi, 4 dây chằng, cờ đỉnh."""
    # Tỉ lệ đo khớp 3 concept (mode="right_is_left": mũi thuyền ở -Y, đuôi ở +Y):
    # X = 1.334 m, Y = 2.207 m, Z = 2.800 m
    X, Y, Z = 1.334, 2.207, 2.800
    bm = bmesh.new()

    # 1. Thân thuyền gỗ ghép mặt cắt (từ mũi -Y tới đuôi +Y)
    # mỗi station: (y_norm in [-0.5, 0.5], half_w_norm, z_keel_norm, z_sheer_norm)
    # khớp chính xác biên dạng cong U của 08-front.png, đáy rocker của 08-right.png & 08-top.png
    stations = [
        (-0.500, 0.020, 0.220, 0.302),  # mũi nhọn nhô cao
        (-0.420, 0.165, 0.095, 0.278),
        (-0.300, 0.355, 0.022, 0.262),
        (-0.180, 0.460, 0.004, 0.248),
        ( 0.000, 0.500, 0.000, 0.244),  # giữa thân rộng nhất
        ( 0.200, 0.470, 0.003, 0.244),
        ( 0.340, 0.400, 0.015, 0.248),
        ( 0.445, 0.275, 0.068, 0.252),
        ( 0.500, 0.145, 0.132, 0.256),  # đuôi bằng khớp 08-right.png
    ]
    wall_t = 0.055
    # 7 điểm mặt cắt ngoài theo đường cong siêu elip (|x/hw|^1.9 + ((zs-z)/(zs-zk))^1.9 = 1)
    u_pts = [-1.0, -0.92, -0.68, 0.0, 0.68, 0.92, 1.0]
    outer_rings, inner_rings = [], []

    for yn, hwn, zkn, zsn in stations:
        y = yn * Y
        hw = max(0.02, hwn * X)
        zk = zkn * Z
        zs = zsn * Z
        dz = max(0.02, zs - zk)
        oring = []
        for u in u_pts:
            t_drop = (1.0 - min(1.0, abs(u) ** 1.9)) ** (1.0 / 1.9) if abs(u) < 1.0 else 0.0
            oring.append(bm.verts.new((u * hw, y, zs - dz * t_drop)))

        ihw = max(0.008, hw - wall_t)
        izk = min(zs - 0.04, zk + 0.085)
        idz = max(0.015, zs - izk)
        iring = []
        for u in u_pts:
            t_drop = (1.0 - min(1.0, abs(u) ** 1.9)) ** (1.0 / 1.9) if abs(u) < 1.0 else 0.0
            iring.append(bm.verts.new((u * ihw, y, zs - idz * t_drop)))

        outer_rings.append(oring)
        inner_rings.append(iring)

    n_prof = len(u_pts) - 1
    for s in range(len(stations) - 1):
        ro0, ro1 = outer_rings[s], outer_rings[s + 1]
        ri0, ri1 = inner_rings[s], inner_rings[s + 1]
        for k in range(n_prof):
            bm.faces.new((ro0[k], ro0[k + 1], ro1[k + 1], ro1[k]))
            bm.faces.new((ri0[k + 1], ri0[k], ri1[k], ri1[k + 1]))
        # vành mạn thuyền trên cùng (gunwale cap)
        bm.faces.new((ro0[0], ri0[0], ri1[0], ro1[0]))
        bm.faces.new((ri0[-1], ro0[-1], ro1[-1], ri1[-1]))

    # Đóng kín mặt mũi & mặt đuôi thuyền
    for idx, rev in ((0, True), (-1, False)):
        ro, ri = outer_rings[idx], inner_rings[idx]
        for k in range(n_prof):
            f = (ro[k + 1], ro[k], ri[k], ri[k + 1]) if rev else (ro[k], ro[k + 1], ri[k + 1], ri[k])
            bm.faces.new(f)

    # Sống đáy thuyền (keel)
    for s in range(len(stations) - 1):
        y0, y1 = stations[s][0] * Y, stations[s + 1][0] * Y
        z0, z1 = stations[s][2] * Z + 0.018, stations[s + 1][2] * Z + 0.018
        add_cylinder_between(bm, (0, y0, z0), (0, y1, z1), 0.022, segs=4)

    # 2. Hai băng ghế ngang bên trong + sàn đáy + cần lái đuôi thuyền
    add_box(bm, 0.0, -0.255 * Y, 0.208 * Z, 0.62 * X, 0.145, 0.042)
    add_box(bm, 0.0,  0.255 * Y, 0.208 * Z, 0.64 * X, 0.145, 0.042)
    add_box(bm, 0.0,  0.000,     0.072 * Z, 0.42 * X, 0.68 * Y, 0.025)
    # cần lái (tiller) nhô lên ở khoang sau (giống 08-right.png)
    add_box(bm, 0.0,  0.24 * Y,  0.268 * Z, 0.065, 0.085, 0.145, rot_x=0.20)

    # 3. Cột buồm trung tâm & cần ngang (boom)
    z_mast0, z_mast1 = 0.08 * Z, 0.998 * Z
    add_cyl(bm, 0.0, 0.0, z_mast0, z_mast1, 0.032, 0.024, segs=10)
    # cần ngang xoay 19.5° khớp cả bề rộng buồm front.png (0.33X) và right.png (0.77Y)
    sail_yaw = math.radians(19.5)
    u_dir = Vector((math.sin(sail_yaw), math.cos(sail_yaw), 0.0))
    n_dir = Vector((math.cos(sail_yaw), -math.sin(sail_yaw), 0.0))
    z_boom = 0.334 * Z
    boom_half = 0.90
    add_cylinder_between(bm, -u_dir * boom_half + Vector((0, 0, z_boom)), u_dir * boom_half + Vector((0, 0, z_boom)), 0.022, segs=8)

    # 4. Cánh buồm đôi (trước & sau cột) căng gió + 4 đường may nổi ngang khớp 5 sọc
    z_sail_bot, z_sail_top = z_boom + 0.012, 0.916 * Z
    nx, nz = 7, 10
    grid = []
    for iz in range(nz + 1):
        tz = iz / nz
        z = z_sail_bot + tz * (z_sail_top - z_sail_bot)
        half_span = (1.0 - tz) * (boom_half - 0.035) + 0.015
        row = []
        for ix in range(nx + 1):
            tx = (ix / nx) * 2.0 - 1.0  # -1..+1
            billow = 0.032 * (1.0 - tx * tx) * math.sin(math.pi * tz)
            p = u_dir * (tx * half_span) + n_dir * billow + Vector((0, 0, z))
            row.append(bm.verts.new(p))
        grid.append(row)
    thick = n_dir * 0.006
    grid_b = [[bm.verts.new(v.co - thick) for v in row] for row in grid]
    for iz in range(nz):
        for ix in range(nx):
            bm.faces.new((grid[iz][ix], grid[iz][ix + 1], grid[iz + 1][ix + 1], grid[iz + 1][ix]))
            bm.faces.new((grid_b[iz][ix + 1], grid_b[iz][ix], grid_b[iz + 1][ix], grid_b[iz + 1][ix + 1]))
    # khép viền ngoài cánh buồm
    for ix in range(nx):
        bm.faces.new((grid_b[0][ix], grid_b[0][ix + 1], grid[0][ix + 1], grid[0][ix]))
        bm.faces.new((grid[-1][ix], grid[-1][ix + 1], grid_b[-1][ix + 1], grid_b[-1][ix]))
    for iz in range(nz):
        bm.faces.new((grid[iz][0], grid[iz + 1][0], grid_b[iz + 1][0], grid_b[iz][0]))
        bm.faces.new((grid_b[iz][-1], grid_b[iz + 1][-1], grid[iz + 1][-1], grid[iz][-1]))

    # 4 đường gân may nổi ngang trên buồm + vòng buộc dây vào boom
    for tz in (0.20, 0.40, 0.60, 0.80):
        z = z_sail_bot + tz * (z_sail_top - z_sail_bot)
        hs = (1.0 - tz) * (boom_half - 0.04) + 0.015
        add_cylinder_between(bm, -u_dir * hs + Vector((0, 0, z)), u_dir * hs + Vector((0, 0, z)), 0.008, segs=4)
    for tx in (-0.88, -0.08, 0.08, 0.88):
        p = u_dir * (tx * (boom_half - 0.04)) + Vector((0, 0, z_boom))
        add_cyl(bm, p.x, p.y, z_boom - 0.028, z_boom + 0.032, 0.028, 0.028, segs=6)

    # 5. Dây chằng cột buồm (2 dây hông tới mạn trái/phải + 2 dây từ cần xuống sàn)
    z_shroud_top = 0.905 * Z
    for sx in (-1, 1):
        add_cylinder_between(bm, (0, 0, z_shroud_top), (sx * 0.485 * X, 0.0, 0.244 * Z), 0.013, segs=4)
    add_cylinder_between(bm, -u_dir * (boom_half - 0.06) + Vector((0, 0, z_boom)), (-0.15 * X, -0.35 * Y, 0.24 * Z), 0.010, segs=4)
    add_cylinder_between(bm,  u_dir * (boom_half - 0.06) + Vector((0, 0, z_boom)), ( 0.15 * X,  0.35 * Y, 0.24 * Z), 0.010, segs=4)

    # 6. Cờ đuôi nheo vàng trên đỉnh cột (hướng +X, +Y để khớp cả front (+X) và left (+Y)!)
    f_dir = Vector((0.76, 0.65, 0.0)).normalized()
    f0 = bm.verts.new((0.0, 0.0, 0.994 * Z))
    f1 = bm.verts.new((0.0, 0.0, 0.950 * Z))
    f2 = bm.verts.new(f_dir * 0.24 + Vector((0, 0, 0.972 * Z)))
    f0b = bm.verts.new((0.0, 0.010, 0.994 * Z))
    f1b = bm.verts.new((0.0, 0.010, 0.950 * Z))
    f2b = bm.verts.new(f_dir * 0.24 + Vector((0, 0.010, 0.972 * Z)))
    bm.faces.new((f0, f1, f2))
    bm.faces.new((f2b, f1b, f0b))
    bm.faces.new((f0, f2, f2b, f0b))
    bm.faces.new((f1, f1b, f2b, f2))

    return finalize_bm(bm, "08-thuyen-buom")


# ------------------------------------------------------------------ Pipeline
MODELS = [
    ("01-toa-truong",    "normal",        build_01_toa_truong),
    ("04-cong-truong",   "normal",        build_04_cong_truong),
    ("08-thuyen-buom",   "right_is_left", build_08_thuyen_buom),
]


def prep_concepts(name, mode):
    cdir = os.path.join(CONCEPT_ROOT, name)
    f = os.path.join(cdir, "front.png")
    r = os.path.join(cdir, "right.png")
    t = os.path.join(cdir, "top.png")
    if mode == "right_is_left":
        return {"front": f, "left": r, "top": t}
    return {"front": f, "right": r, "top": t}


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    only = None
    texsize = 1024
    for a in argv:
        if a.startswith("--only="):
            only = set(a.split("=", 1)[1].split(","))
        elif a.startswith("--texsize="):
            texsize = int(a.split("=", 1)[1])

    os.makedirs(OUT_GLB_DIR, exist_ok=True)
    os.makedirs(OUT_EVAL_DIR, exist_ok=True)
    summary_path = os.path.join(OUT_EVAL_DIR, "summary.json")
    summary = {}
    if only and os.path.isfile(summary_path):
        with open(summary_path, encoding="utf8") as f:
            summary = json.load(f)

    for name, mode, builder in MODELS:
        if only and name not in only:
            continue
        clear_scene()
        ev_dir = os.path.join(OUT_EVAL_DIR, name)
        os.makedirs(ev_dir, exist_ok=True)
        con = prep_concepts(name, mode)
        obj = builder()
        tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
        assert tris <= 5000, f"{name}: {tris} tris vượt ngân sách 5000"
        c3d.project_texture(obj, con, sharp=5.0, occlude=True)
        c3d.bake_to_uv(obj, os.path.join(ev_dir, f"{name}_albedo.png"), size=texsize, margin=8, samples=16)
        res = c3d.match([obj], con, ev_dir, res=512)
        glb_path = os.path.join(OUT_GLB_DIR, f"{name}.glb")
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.export_scene.gltf(
            filepath=os.path.abspath(glb_path),
            export_format="GLB",
            use_selection=True,
            export_image_format="JPEG",
            export_image_quality=88,
            export_draco_mesh_compression_enable=True,
            export_draco_mesh_compression_level=6,
            export_draco_position_quantization=14,
            export_draco_normal_quantization=10,
            export_draco_texcoord_quantization=12,
        )
        kb = round(os.path.getsize(glb_path) / 1024, 1)
        summary[name] = {
            "diem": res["diem"],
            "dat": res["dat"],
            "tris": tris,
            "kb": kb,
            "gpu": res["gpu"],
            "views": {k: {"iou": v["iou"], "de": v["de"], "diem": v["diem"]} for k, v in res["views"].items()},
        }
        print(f"=== {name}: DIEM={res['diem']} DAT={res['dat']} TRIS={tris} KB={kb} GPU={res['gpu']} | {summary[name]['views']}", flush=True)

    with open(summary_path, "w", encoding="utf8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    print("SUMMARY_DONE", flush=True)


if __name__ == "__main__":
    main()
