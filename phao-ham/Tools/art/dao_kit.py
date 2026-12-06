"""Kit vật thể ven đảo 3D cho Pháo Hạm (Blender 5.3 GPU → FBX Unity).

Chạy:
    "E:/Apps/Blender-5.3/blender.exe" -b --python Tools/art/dao_kit.py -- Assets/Resources/Dao Tools/art/xem
Tuỳ chọn: DAO_CHON=Dao_HaiDang_A để dựng/render thử 1 vật.

Tuân thủ Tools/art/HOP-DONG-KIT.md:
- Gốc (0,0,0) ở chân vật, +Z hướng lên, mặt trước hướng -Y Blender (= +Z Unity).
- 1 lưới / FBX tên <TenFile>, 1 vật liệu Mat_Dat, màu đỉnh 'Col' (CORNER, FLOAT_COLOR, tuyến tính).
- Alpha = mức lay theo gió (0 đứng yên → 1 ngọn lá dừa / mép cờ / ngọn cỏ / buồm rách).
- Render xem trước Cycles GPU (OptiX/CUDA, chỉ bật RTX 4060), 64 mẫu + denoise, 1280x800.
"""
import math
import os
import random
import sys
import time

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

PHI = 1.61803

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT_DIR = os.path.abspath(ARGS[0] if ARGS else "Assets/Resources/Dao")
XEM_DIR = os.path.abspath(ARGS[1] if len(ARGS) > 1 else "Tools/art/xem")
TONG_JPG = os.path.join(os.path.dirname(XEM_DIR), "xem_dao_kit.jpg")
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(XEM_DIR, exist_ok=True)


# ────────────────────────────────────────── màu sRGB → linear & bảng màu
def hex_srgb(h):
    h = h.lstrip("#")
    return (int(h[0:2], 16) / 255.0, int(h[2:4], 16) / 255.0, int(h[4:6], 16) / 255.0)


def srgb_to_lin(c):
    c = max(0.0, min(1.0, c))
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lerp_c(c0, c1, t):
    t = max(0.0, min(1.0, t))
    return (
        c0[0] + (c1[0] - c0[0]) * t,
        c0[1] + (c1[1] - c0[1]) * t,
        c0[2] + (c1[2] - c0[2]) * t,
    )


def clamp01(x):
    return max(0.0, min(1.0, x))


PAL = {
    "cat": hex_srgb("#F2D49B"),
    "cat_uot": hex_srgb("#C9A66B"),
    "co_0": hex_srgb("#5DBB3F"),
    "co_1": hex_srgb("#9BE05A"),
    "la_dua_0": hex_srgb("#3E9E3A"),
    "la_dua_1": hex_srgb("#8FD14F"),
    "than_dua_toi": hex_srgb("#754C26"),
    "than_dua": hex_srgb("#9C6B3C"),
    "than_dua_sang": hex_srgb("#BD8852"),
    "da_vach_0": hex_srgb("#B98C5E"),
    "da_vach_1": hex_srgb("#E3C28E"),
    "da_voi_0": hex_srgb("#C9C2A8"),
    "da_voi_1": hex_srgb("#EDE6CC"),
    "reu": hex_srgb("#6FA84A"),
    "go_0": hex_srgb("#8A5A32"),
    "go_1": hex_srgb("#C08550"),
    "go_dam": hex_srgb("#663E20"),
    "do_hd": hex_srgb("#D9362B"),
    "do_hd_sang": hex_srgb("#F25244"),
    "trang_kem": hex_srgb("#FFF4DE"),
    "trang_toi": hex_srgb("#DFD2BA"),
    "mai_la_0": hex_srgb("#C9A04A"),
    "mai_la_1": hex_srgb("#EBCA6E"),
    "san_ho": hex_srgb("#FF7A6B"),
    "cam_vang": hex_srgb("#FFB347"),
    "tim": hex_srgb("#B86BFF"),
    "sat": hex_srgb("#3A404B"),
    "sat_sang": hex_srgb("#626C7D"),
    "dong": hex_srgb("#D69B3A"),
    "kinh_den": hex_srgb("#FFE875"),
    "day": hex_srgb("#D8BA84"),
    "buom_0": hex_srgb("#DFCFAF"),
    "buom_1": hex_srgb("#FFF4DE"),
    "lua_0": hex_srgb("#FF6424"),
    "lua_1": hex_srgb("#FFE266"),
}


# ────────────────────────────────────────── tiện ích bmesh + màu đỉnh Col
def _perp(d):
    d = Vector(d).normalized()
    a = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 1, 0))
    u = d.cross(a).normalized()
    return u, d.cross(u).normalized()


def _paint_verts(bm, col_layer, verts, c_bot, c_top=None, a_bot=0.0, a_top=0.0,
                 z0=None, z1=None, smooth=True, ao_keep=False):
    """Tô màu sRGB + alpha gió vào lớp Col cho tập đỉnh mới tạo."""
    if not verts:
        return
    if c_top is None:
        c_top = c_bot
    vset = set(verts)
    faces = {f for v in verts for f in v.link_faces if all(fv in vset for fv in f.verts)}
    if not faces:
        faces = {f for v in verts for f in v.link_faces}
    zs = [v.co.z for v in verts]
    za = min(zs) if z0 is None else z0
    zb = max(zs) if z1 is None else z1
    span = max(1e-4, zb - za)
    for f in faces:
        f.smooth = smooth
        for l in f.loops:
            t = clamp01((l.vert.co.z - za) / span)
            rgb = lerp_c(c_bot, c_top, t)
            alp = a_bot + (a_top - a_bot) * t
            # Đánh dấu ao_keep bằng alpha âm nhẹ? Không — giữ alpha [0,1], hiệu ứng AO toàn cục nhẹ nhàng.
            l[col_layer] = (rgb[0], rgb[1], rgb[2], alp)


def add_box(bm, col_layer, center, size, c_bot, c_top=None, rot=None,
            bevel=0.0, segs=2, smooth=True, a_bot=0.0, a_top=0.0):
    res = bmesh.ops.create_cube(bm, size=1.0)
    verts = res["verts"]
    R = rot.to_matrix().to_4x4() if isinstance(rot, Euler) else (rot.to_4x4() if rot is not None else Matrix())
    M = Matrix.Translation(center) @ R @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    bmesh.ops.transform(bm, matrix=M, verts=verts)
    if bevel > 0.0:
        edges = list({e for v in verts for e in v.link_edges})
        bev = bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=segs,
                              affect="EDGES", clamp_overlap=True)
        verts = list({v for g in bev["verts"] for v in [g]} | set(verts))
        # ensure valid verts
        verts = [v for v in verts if v.is_valid]
    _paint_verts(bm, col_layer, verts, c_bot, c_top, a_bot, a_top, smooth=smooth)
    return verts


def add_rod(bm, col_layer, a, b, r1, c_bot, c_top=None, r2=None, seg=8,
            cap=True, bevel=0.0, smooth=True, a_bot=0.0, a_top=0.0):
    a, b = Vector(a), Vector(b)
    d = b - a
    if d.length < 1e-5:
        return []
    r2 = r1 if r2 is None else r2
    res = bmesh.ops.create_cone(
        bm, cap_ends=cap, cap_tris=False, segments=seg,
        radius1=r1, radius2=r2, depth=d.length
    )
    verts = res["verts"]
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    M = Matrix.Translation((a + b) * 0.5) @ q.to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=M, verts=verts)
    if bevel > 0.0 and cap:
        cap_edges = [e for v in verts for e in v.link_edges
                     if len(e.link_faces) == 2 and abs(e.link_faces[0].normal.dot(e.link_faces[1].normal)) < 0.5]
        cap_edges = list(set(cap_edges))
        if cap_edges:
            bev = bmesh.ops.bevel(bm, geom=cap_edges, offset=bevel, segments=2,
                                  affect="EDGES", clamp_overlap=True)
            verts = [v for v in (set(verts) | set(bev["verts"])) if v.is_valid]
    _paint_verts(bm, col_layer, verts, c_bot, c_top, a_bot, a_top, smooth=smooth)
    return verts


def add_ball(bm, col_layer, center, r, c_bot, c_top=None, scale=(1, 1, 1),
             u_seg=10, v_seg=6, rot=None, smooth=True, a_bot=0.0, a_top=0.0, jitter=0.0, seed=0):
    res = bmesh.ops.create_uvsphere(bm, u_segments=u_seg, v_segments=v_seg, radius=r)
    verts = res["verts"]
    if jitter > 0.0:
        rng = random.Random(seed)
        for v in verts:
            k = 1.0 + rng.uniform(-jitter, jitter)
            v.co *= k
    R = rot.to_matrix().to_4x4() if isinstance(rot, Euler) else (rot.to_4x4() if rot is not None else Matrix())
    M = Matrix.Translation(center) @ R @ Matrix.Diagonal((scale[0], scale[1], scale[2], 1.0))
    bmesh.ops.transform(bm, matrix=M, verts=verts)
    _paint_verts(bm, col_layer, verts, c_bot, c_top, a_bot, a_top, smooth=smooth)
    return verts


def add_lathe(bm, col_layer, base, axis, profile, colors, seg=12, cap0=True, cap1=True, smooth=True):
    """Tiện quanh trục với danh sách (radius, h) và danh sách màu sRGB theo từng vòng."""
    base = Vector(base)
    d = Vector(axis).normalized()
    u, v = _perp(d)
    rings = []
    ring_cols = []
    for i, (r, h) in enumerate(profile):
        c = base + d * h
        col = colors[i] if i < len(colors) else colors[-1]
        if r < 1e-5:
            rings.append([bm.verts.new(c)])
        else:
            ring = []
            for k in range(seg):
                ang = 2.0 * math.pi * k / seg
                p = c + (u * math.cos(ang) + v * math.sin(ang)) * r
                ring.append(bm.verts.new(p))
            rings.append(ring)
        ring_cols.append(col)

    def paint_face(f, ca, cb):
        f.smooth = smooth
        for l in f.loops:
            # Chọn màu theo vòng gần nhất
            col = ca if l.vert in ring_set_a else cb
            l[col_layer] = (col[0], col[1], col[2], 0.0)

    for i in range(len(rings) - 1):
        ra, rb = rings[i], rings[i + 1]
        ca, cb = ring_cols[i], ring_cols[i + 1]
        ring_set_a = set(ra)
        for k in range(seg):
            k1 = (k + 1) % seg
            if len(ra) == 1 and len(rb) == 1:
                continue
            if len(ra) == 1:
                f = bm.faces.new((ra[0], rb[k1], rb[k]))
            elif len(rb) == 1:
                f = bm.faces.new((ra[k], ra[k1], rb[0]))
            else:
                f = bm.faces.new((ra[k], ra[k1], rb[k1], rb[k]))
            paint_face(f, ca, cb)

    if cap0 and len(rings[0]) > 2:
        f = bm.faces.new(list(reversed(rings[0])))
        f.smooth = False
        c0 = ring_cols[0]
        for l in f.loops:
            l[col_layer] = (c0[0], c0[1], c0[2], 0.0)
    if cap1 and len(rings[-1]) > 2:
        f = bm.faces.new(rings[-1])
        f.smooth = False
        c1 = ring_cols[-1]
        for l in f.loops:
            l[col_layer] = (c1[0], c1[1], c1[2], 0.0)


def add_torus(bm, col_layer, center, normal, R, r, c_bot, c_top=None, segM=12, segm=5, smooth=True):
    c = Vector(center)
    n = Vector(normal).normalized()
    u, v = _perp(n)
    if c_top is None:
        c_top = c_bot
    rings = []
    for i in range(segM):
        a = 2.0 * math.pi * i / segM
        radial = u * math.cos(a) + v * math.sin(a)
        p0 = c + radial * R
        ring = []
        for j in range(segm):
            b = 2.0 * math.pi * j / segm
            ring.append(bm.verts.new(p0 + (radial * math.cos(b) + n * math.sin(b)) * r))
        rings.append(ring)
    all_v = [vt for rg in rings for vt in rg]
    for i in range(segM):
        ra, rb = rings[i], rings[(i + 1) % segM]
        for j in range(segm):
            j1 = (j + 1) % segm
            bm.faces.new((ra[j], ra[j1], rb[j1], rb[j]))
    _paint_verts(bm, col_layer, all_v, c_bot, c_top, smooth=smooth)
    return all_v


def add_ribbon(bm, col_layer, pts, widths, c_bot, c_top, a_bot=0.0, a_top=1.0,
               up_hint=Vector((0, 0, 1)), arch=0.04, smooth=True):
    """Dải 2 mặt dày mỏng/mái cong (lá, buồm, cờ) dọc theo đường cong pts."""
    rows = []
    n_pts = len(pts)
    for i, (p, w) in enumerate(zip(pts, widths)):
        p = Vector(p)
        if i == 0:
            tan = (Vector(pts[1]) - p).normalized()
        elif i == n_pts - 1:
            tan = (p - Vector(pts[-2])).normalized()
        else:
            tan = (Vector(pts[i + 1]) - Vector(pts[i - 1])).normalized()
        side = tan.cross(up_hint)
        if side.length < 1e-4:
            side = tan.cross(Vector((1, 0, 0)))
        side.normalize()
        up = side.cross(tan).normalized()
        if w < 1e-4:
            rows.append((i / max(1, n_pts - 1), [bm.verts.new(p)]))
        else:
            vl = bm.verts.new(p - side * w - up * (w * arch))
            vm = bm.verts.new(p + up * (w * arch * 1.4))
            vr = bm.verts.new(p + side * w - up * (w * arch))
            rows.append((i / max(1, n_pts - 1), [vl, vm, vr]))

    for i in range(len(rows) - 1):
        t0, r0 = rows[i]
        t1, r1 = rows[i + 1]
        if len(r0) == 3 and len(r1) == 3:
            quads = [
                (r0[0], r0[1], r1[1], r1[0]),
                (r0[1], r0[2], r1[2], r1[1]),
            ]
            for q in quads:
                f = bm.faces.new(q)
                f.smooth = smooth
                for l in f.loops:
                    t = t0 if l.vert in r0 else t1
                    rgb = lerp_c(c_bot, c_top, t)
                    alp = a_bot + (a_top - a_bot) * t
                    l[col_layer] = (rgb[0], rgb[1], rgb[2], alp)
        elif len(r0) == 3 and len(r1) == 1:
            tris = [(r0[0], r0[1], r1[0]), (r0[1], r0[2], r1[0])]
            for tri in tris:
                f = bm.faces.new(tri)
                f.smooth = smooth
                for l in f.loops:
                    t = t0 if l.vert in r0 else t1
                    rgb = lerp_c(c_bot, c_top, t)
                    alp = a_bot + (a_top - a_bot) * t
                    l[col_layer] = (rgb[0], rgb[1], rgb[2], alp)


def finalize_mesh(ten, bm, col_layer, z_ao_min=0.0):
    """Áp AO chân tối → đỉnh sáng + viền sáng cạnh trên, chuyển sRGB → linear vào 'Col'."""
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()

    zs = [v.co.z for v in bm.verts]
    zmin = max(z_ao_min, min(zs)) if zs else 0.0
    zmax = max(zs) if zs else 1.0
    span = max(0.5, zmax - zmin)

    for f in bm.faces:
        for l in f.loops:
            sr, sg, sb, alp = l[col_layer]
            hz = clamp01((l.vert.co.z - zmin) / span)
            ao = 0.80 + 0.20 * (hz ** 0.65)
            nz = l.vert.normal.z
            ny = l.vert.normal.y
            rim = max(0.0, nz) * 0.14
            front = max(0.0, -ny) * 0.04
            k = ao + rim + front
            r_lin = srgb_to_lin(clamp01(sr * k))
            g_lin = srgb_to_lin(clamp01(sg * k))
            b_lin = srgb_to_lin(clamp01(sb * k))
            l[col_layer] = (r_lin, g_lin, b_lin, clamp01(alp))

    me = bpy.data.meshes.new(ten)
    bm.to_mesh(me)
    bm.free()
    # Đảm bảo tên thuộc tính màu chính xác 'Col', active render
    ca = me.color_attributes.get("Col")
    if ca:
        me.color_attributes.active_color = ca
        me.color_attributes.render_color_index = list(me.color_attributes).index(ca)
    return me


def new_builder():
    bm = bmesh.new()
    col_layer = bm.loops.layers.float_color.new("Col")
    return bm, col_layer


# ────────────────────────────────────────── 13 hàm dựng vật thể đảo
def dung_Dao_HaiDang_A():
    """Hải đăng sọc đỏ–trắng kem, chân đá, ban công lan can, phòng đèn kính vàng, mái đỏ chóp, nhà gác (26 m)."""
    bm, col = new_builder()

    # 1. Chân đá ấm 12 cạnh giật cấp (0 → 4.236 m)
    add_lathe(
        bm, col, (0, 0, 0), (0, 0, 1),
        [(3.75, 0.0), (3.65, 1.0), (3.35, 1.05), (3.20, 3.80), (3.42, 3.92), (3.36, 4.236), (2.62, 4.236)],
        [PAL["da_vach_0"], PAL["da_vach_0"], PAL["da_vach_1"], PAL["da_vach_1"], PAL["da_vach_1"], PAL["da_vach_1"], PAL["da_vach_0"]],
        seg=12, smooth=False,
    )
    # 6 khối đá chân trang trí quanh chân đế
    for k in range(6):
        ang = math.pi * 2 * k / 6 + 0.3
        cx, cy = math.cos(ang) * 3.5, math.sin(ang) * 3.5
        if abs(cx) < 1.2 and cy < 0:  # chừa lối cửa trước -Y
            continue
        add_box(bm, col, (cx, cy, 0.52), (1.35, 1.15, 1.04),
                PAL["da_vach_0"], PAL["da_vach_1"], rot=Euler((0, 0, ang)), bevel=0.14)

    # Cửa vòm phía trước (-Y) trên chân đá
    add_box(bm, col, (0, -3.32, 1.45), (1.55, 0.45, 2.55),
            PAL["da_vach_0"], PAL["da_vach_1"], bevel=0.09)
    add_box(bm, col, (0, -3.45, 1.38), (1.05, 0.25, 2.20),
            PAL["go_dam"], PAL["go_0"], bevel=0.04)
    add_box(bm, col, (0, -3.65, 0.20), (1.80, 0.70, 0.40),
            PAL["da_vach_0"], PAL["da_vach_1"], bevel=0.06)

    # 2. Thân tháp sọc đỏ – trắng kem (4.236 → 17.94 m)
    bands = [
        (4.236, 6.95, 2.618, 2.38, PAL["do_hd"], PAL["do_hd_sang"]),
        (6.95, 9.70, 2.38, 2.15, PAL["trang_toi"], PAL["trang_kem"]),
        (9.70, 12.45, 2.15, 1.94, PAL["do_hd"], PAL["do_hd_sang"]),
        (12.45, 15.20, 1.94, 1.76, PAL["trang_toi"], PAL["trang_kem"]),
        (15.20, 17.94, 1.76, 1.618, PAL["do_hd"], PAL["do_hd_sang"]),
    ]
    for z0, z1, r0, r1, c0, c1 in bands:
        add_lathe(
            bm, col, (0, 0, z0), (0, 0, 1),
            [(r0, 0.0), (r1, z1 - z0)],
            [c0, c1], seg=14, cap0=False, cap1=False, smooth=True,
        )
        # Gờ phân sọc mềm
        add_torus(bm, col, (0, 0, z0), (0, 0, 1), r0 + 0.03, 0.07, c0, c1, segM=14, segm=4)

    # 2 cửa sổ nhỏ trên tháp hướng -Y
    for wz, wr in ((8.3, 2.24), (13.8, 1.83)):
        add_box(bm, col, (0, -wr, wz), (0.76, 0.35, 1.05), PAL["trang_toi"], PAL["trang_kem"], bevel=0.06)
        add_box(bm, col, (0, -wr - 0.12, wz), (0.48, 0.14, 0.72), PAL["kinh_den"], PAL["kinh_den"], bevel=0.03)

    # 3. Ban công & lan can (17.94 → 19.35 m)
    add_lathe(
        bm, col, (0, 0, 17.94), (0, 0, 1),
        [(1.62, 0.0), (2.25, 0.42), (2.35, 0.48), (2.35, 0.72), (1.42, 0.72)],
        [PAL["trang_toi"], PAL["trang_kem"], PAL["trang_kem"], PAL["trang_kem"], PAL["trang_toi"]],
        seg=14, smooth=False,
    )
    # 12 cọc lan can + tay vịn tròn
    r_rail = 2.22
    rail_pts = []
    for k in range(12):
        ang = 2 * math.pi * k / 12
        px, py = math.cos(ang) * r_rail, math.sin(ang) * r_rail
        add_rod(bm, col, (px, py, 18.66), (px, py, 19.62), 0.055, PAL["sat"], PAL["sat_sang"], seg=6)
        rail_pts.append((px, py))
    add_torus(bm, col, (0, 0, 19.60), (0, 0, 1), r_rail, 0.065, PAL["sat"], PAL["sat_sang"], segM=16, segm=4)
    add_torus(bm, col, (0, 0, 19.12), (0, 0, 1), r_rail, 0.04, PAL["sat"], PAL["sat_sang"], segM=16, segm=4)

    # 4. Phòng đèn kính vàng (18.66 → 21.65 m)
    add_lathe(
        bm, col, (0, 0, 18.66), (0, 0, 1),
        [(1.42, 0.0), (1.38, 0.42), (1.34, 0.44), (1.34, 2.75), (1.46, 2.85), (1.46, 3.00)],
        [PAL["trang_toi"], PAL["trang_kem"], PAL["kinh_den"], PAL["kinh_den"], PAL["sat"], PAL["sat_sang"]],
        seg=12, smooth=True,
    )
    for k in range(8):
        ang = 2 * math.pi * k / 8
        mx, my = math.cos(ang) * 1.38, math.sin(ang) * 1.38
        add_rod(bm, col, (mx, my, 19.08), (mx, my, 21.52), 0.05, PAL["sat"], PAL["sat_sang"], seg=6)

    # 5. Mái đỏ chóp + thu lôi tới đúng 26.0 m
    add_lathe(
        bm, col, (0, 0, 21.65), (0, 0, 1),
        [(1.72, 0.0), (1.76, 0.16), (1.25, 1.35), (0.58, 2.40), (0.14, 3.10), (0.04, 3.25)],
        [PAL["do_hd"], PAL["do_hd_sang"], PAL["do_hd"], PAL["do_hd_sang"], PAL["do_hd_sang"], PAL["dong"]],
        seg=14, smooth=True,
    )
    add_ball(bm, col, (0, 0, 25.05), 0.24, PAL["dong"], PAL["lua_1"], u_seg=10, v_seg=6)
    add_rod(bm, col, (0, 0, 25.25), (0, 0, 26.0), 0.045, PAL["dong"], PAL["lua_1"], r2=0.015, seg=6)

    # 6. Nhà gác mái đỏ cạnh chân (+X)
    hx, hy = 4.35, 0.25
    add_box(bm, col, (hx, hy, 0.35), (4.4, 3.6, 0.70), PAL["da_vach_0"], PAL["da_vach_1"], bevel=0.08)
    add_box(bm, col, (hx, hy, 1.85), (4.0, 3.2, 2.40), PAL["trang_toi"], PAL["trang_kem"], bevel=0.08)
    # 2 mái dốc hình nêm bằng 2 tấm nghiêng + tường hồi gọn không lòi qua mái
    add_box(bm, col, (hx, hy, 3.32), (3.70, 1.95, 0.72), PAL["trang_toi"], PAL["trang_kem"], bevel=0.04)
    add_box(bm, col, (hx, hy - 0.94, 3.60), (4.55, 2.38, 0.28),
            PAL["do_hd"], PAL["do_hd_sang"], rot=Euler((0.52, 0, 0)), bevel=0.06)
    add_box(bm, col, (hx, hy + 0.94, 3.60), (4.55, 2.38, 0.28),
            PAL["do_hd"], PAL["do_hd_sang"], rot=Euler((-0.52, 0, 0)), bevel=0.06)
    add_rod(bm, col, (hx - 2.3, hy, 4.18), (hx + 2.3, hy, 4.18), 0.14, PAL["do_hd_sang"], PAL["trang_kem"], seg=6)
    # Cửa gỗ + cửa sổ nhà gác + ống khói
    add_box(bm, col, (hx - 0.7, hy - 1.62, 1.55), (0.95, 0.18, 1.70), PAL["go_dam"], PAL["go_1"], bevel=0.03)
    add_box(bm, col, (hx + 0.9, hy - 1.62, 1.85), (0.85, 0.18, 0.85), PAL["kinh_den"], PAL["kinh_den"], bevel=0.03)
    add_box(bm, col, (hx + 1.2, hy + 0.7, 4.35), (0.65, 0.65, 1.55), PAL["da_vach_0"], PAL["da_vach_1"], bevel=0.06)

    return finalize_mesh("Dao_HaiDang_A", bm, col)


def dung_Dao_CauTau_A():
    """Cầu tàu gỗ dài 29 m rộng 4,2 m trên cọc, chòi mái lá chóp ở cuối, 2 cột buộc thuyền, dây (cao 6,8 m)."""
    bm, col = new_builder()
    L = 29.03
    W = 4.236
    z_deck = 1.618

    # 1. Hàng cọc gỗ (z = 0 → z_deck + 0.2) cách đều dọc -Y
    n_bents = 10
    for i in range(n_bents):
        y = -0.8 - i * (L - 1.8) / (n_bents - 1)
        half_x = (W * 0.5 - 0.35) if i < n_bents - 2 else (W * 0.60 - 0.35)
        for sx in (-1, 1):
            top_z = z_deck + 0.55 if i in (0, 4) else z_deck - 0.05
            add_rod(bm, col, (sx * half_x, y, 0.0), (sx * half_x, y, top_z),
                    0.22, PAL["go_dam"], PAL["go_0"], r2=0.19, seg=8, bevel=0.02)
        # Xà ngang dưới sàn
        add_box(bm, col, (0, y, z_deck - 0.22), (half_x * 2 + 0.45, 0.28, 0.28),
                PAL["go_dam"], PAL["go_0"], bevel=0.04)

    # 2. Dầm dọc chạy suốt cầu
    for sx in (-1, 1):
        add_box(bm, col, (sx * (W * 0.5 - 0.45), -L * 0.5, z_deck - 0.10), (0.24, L - 0.4, 0.22),
                PAL["go_dam"], PAL["go_0"], bevel=0.03)

    # 3. Mặt ván cầu (lát ván ngang từng đoạn vừa phải để nhẹ tam giác mà rõ nét)
    rng = random.Random(42)
    n_planks = 36
    dy = L / n_planks
    for i in range(n_planks):
        yc = -(i + 0.5) * dy
        pw = W + (0.95 if yc < -22.5 else 0.0)
        c0 = lerp_c(PAL["go_0"], PAL["go_1"], 0.25 + rng.uniform(0.0, 0.35))
        c1 = lerp_c(PAL["go_0"], PAL["go_1"], 0.70 + rng.uniform(0.0, 0.30))
        jitter_z = rng.uniform(-0.012, 0.012)
        add_box(bm, col, (0, yc, z_deck + jitter_z), (pw, dy * 0.86, 0.14),
                c0, c1, bevel=0.025, segs=2)

    # Thanh nẹp lề 2 bên phần thân cầu
    for sx in (-1, 1):
        add_box(bm, col, (sx * (W * 0.5 - 0.14), -11.2, z_deck + 0.14), (0.20, 22.2, 0.14),
                PAL["go_0"], PAL["go_1"], bevel=0.03)

    # 4. Chòi mái lá chóp ở cuối cầu (y ≈ -25.8, tổng cao 6.854 m)
    cy = -25.85
    hut_w = 3.85
    hut_h = 3.75
    for sx in (-1, 1):
        for sy in (-1, 1):
            px, py = sx * (hut_w * 0.44), cy + sy * (hut_w * 0.44)
            add_rod(bm, col, (px, py, z_deck), (px, py, hut_h + 0.1),
                    0.14, PAL["go_dam"], PAL["go_0"], seg=8)
    # Thanh giằng khung mái
    add_box(bm, col, (0, cy, hut_h), (hut_w + 0.2, hut_w + 0.2, 0.18),
            PAL["go_dam"], PAL["go_0"], bevel=0.03)
    # Mái lá 2 tầng chóp tới 6.854 m
    add_lathe(
        bm, col, (0, cy, hut_h - 0.25), (0, 0, 1),
        [(3.15, 0.0), (2.75, 0.75), (1.85, 1.55), (0.85, 2.35), (0.14, 3.05)],
        [PAL["mai_la_0"], PAL["mai_la_1"], PAL["mai_la_0"], PAL["mai_la_1"], PAL["mai_la_1"]],
        seg=10, smooth=False,
    )
    add_rod(bm, col, (0, cy, 6.45), (0, cy, 6.854), 0.12, PAL["go_dam"], PAL["go_1"], r2=0.04, seg=6)
    # Đèn lồng treo trước chòi
    add_rod(bm, col, (0, cy - 1.5, hut_h), (0, cy - 1.5, hut_h - 0.45), 0.04, PAL["sat"], PAL["sat_sang"], seg=6)
    add_box(bm, col, (0, cy - 1.5, hut_h - 0.68), (0.34, 0.34, 0.42),
            PAL["kinh_den"], PAL["kinh_den"], bevel=0.05)

    # 5. Hai cột buộc thuyền ở mũi cuối cầu + dây chão
    for sx in (-1, 1):
        bx, by = sx * 2.15, -L + 0.65
        add_rod(bm, col, (bx, by, z_deck), (bx, by, z_deck + 0.95),
                0.24, PAL["go_dam"], PAL["go_1"], r2=0.21, seg=10, bevel=0.03)
        add_torus(bm, col, (bx, by, z_deck + 0.55), (0, 0, 1), 0.25, 0.065,
                  PAL["day"], PAL["trang_kem"], segM=12, segm=4)
        # Cuộn dây cạnh cột
        add_torus(bm, col, (bx - sx * 0.55, by + 0.45, z_deck + 0.12), (0, 0, 1),
                  0.30, 0.06, PAL["day"], PAL["trang_kem"], segM=12, segm=4)
    # Dây võng nối hai cột buộc thuyền
    pts_rope = []
    for k in range(7):
        t = k / 6.0
        rx = -2.15 + 4.30 * t
        rz = z_deck + 0.55 - 0.38 * math.sin(math.pi * t)
        pts_rope.append((rx, -L + 0.65, rz))
    for a, b in zip(pts_rope, pts_rope[1:]):
        add_rod(bm, col, a, b, 0.045, PAL["day"], PAL["trang_kem"], seg=6, cap=False)

    return finalize_mesh("Dao_CauTau_A", bm, col)


def dung_Dao_Choi_A():
    """Chòi lá đứng riêng trên cọc thấp (cao 6,854 m)."""
    bm, col = new_builder()
    z_san = 0.85
    w = 4.236

    # 4 cọc thấp + 1 cọc giữa (từ z=0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_rod(bm, col, (sx * 1.65, sy * 1.65, 0.0), (sx * 1.65, sy * 1.65, z_san),
                    0.22, PAL["go_dam"], PAL["go_0"], r2=0.20, seg=8)
    add_rod(bm, col, (0, 0, 0.0), (0, 0, z_san), 0.22, PAL["go_dam"], PAL["go_0"], seg=8)

    # Sàn gỗ vát cạnh
    add_box(bm, col, (0, 0, z_san + 0.10), (w, w, 0.22), PAL["go_0"], PAL["go_1"], bevel=0.06)
    # Bậc thang ngắn phía trước (-Y) kèm 2 dầm má thang nối liền sàn
    add_box(bm, col, (0, -w * 0.5 - 0.26, 0.56), (1.65, 0.56, 0.16), PAL["go_0"], PAL["go_1"], bevel=0.03)
    add_box(bm, col, (0, -w * 0.5 - 0.68, 0.24), (1.65, 0.56, 0.24), PAL["go_dam"], PAL["go_0"], bevel=0.03)
    for sx in (-0.72, 0.72):
        add_rod(bm, col, (sx, -w * 0.5 - 0.88, 0.02), (sx, -w * 0.5 + 0.05, z_san + 0.10),
                0.08, PAL["go_dam"], PAL["go_0"], seg=6)

    # 4 cột chính + thanh giằng + lan can 3 mặt (hở mặt trước -Y)
    z_eave = 3.55
    for sx in (-1, 1):
        for sy in (-1, 1):
            px, py = sx * 1.72, sy * 1.72
            add_rod(bm, col, (px, py, z_san + 0.20), (px, py, z_eave), 0.15, PAL["go_dam"], PAL["go_1"], seg=8)
    # Tay vịn lan can 3 mặt (trái, phải, sau)
    add_box(bm, col, (0, 1.72, z_san + 1.05), (3.55, 0.14, 0.14), PAL["go_0"], PAL["go_1"], bevel=0.03)
    for sx in (-1, 1):
        add_box(bm, col, (sx * 1.72, 0, z_san + 1.05), (0.14, 3.55, 0.14), PAL["go_0"], PAL["go_1"], bevel=0.03)
        for yy in (-0.85, 0.0, 0.85):
            add_rod(bm, col, (sx * 1.72, yy, z_san + 0.20), (sx * 1.72, yy, z_san + 1.05), 0.06, PAL["go_0"], PAL["go_1"], seg=6)
    for xx in (-0.85, 0.0, 0.85):
        add_rod(bm, col, (xx, 1.72, z_san + 0.20), (xx, 1.72, z_san + 1.05), 0.06, PAL["go_0"], PAL["go_1"], seg=6)

    # Ghế gỗ nhỏ bên trong
    add_box(bm, col, (0, 0.95, z_san + 0.55), (2.20, 0.65, 0.14), PAL["go_0"], PAL["go_1"], bevel=0.03)
    add_box(bm, col, (-0.85, 0.95, z_san + 0.35), (0.18, 0.50, 0.38), PAL["go_dam"], PAL["go_0"], bevel=0.02)
    add_box(bm, col, (0.85, 0.95, z_san + 0.35), (0.18, 0.50, 0.38), PAL["go_dam"], PAL["go_0"], bevel=0.02)

    # Dầm nóc & mái lá chóp giật tầng tới đúng 6.854 m
    add_box(bm, col, (0, 0, z_eave), (3.75, 3.75, 0.20), PAL["go_dam"], PAL["go_0"], bevel=0.03)
    add_lathe(
        bm, col, (0, 0, z_eave - 0.30), (0, 0, 1),
        [(3.25, 0.0), (2.78, 0.85), (2.92, 0.95), (1.95, 1.85), (2.06, 1.92), (0.95, 2.75), (0.16, 3.35)],
        [PAL["mai_la_0"], PAL["mai_la_1"], PAL["mai_la_0"], PAL["mai_la_1"], PAL["mai_la_0"], PAL["mai_la_1"], PAL["mai_la_1"]],
        seg=12, smooth=False,
    )
    add_rod(bm, col, (0, 0, 6.45), (0, 0, 6.854), 0.14, PAL["go_dam"], PAL["go_1"], r2=0.04, seg=6)
    return finalize_mesh("Dao_Choi_A", bm, col)


def _dua_than_va_tan(bm, col, pts, r_bot, r_top, n_fronds, n_coconuts, seed=1, frond_scale=1.0):
    """Dựng 1 thân dừa đốt rõ theo đường cong pts + tàu lá xẻ răng + quả dừa."""
    seg = 8
    n_seg = len(pts) - 1
    for i in range(n_seg):
        t0 = i / n_seg
        t1 = (i + 1) / n_seg
        p0, p1 = Vector(pts[i]), Vector(pts[i + 1])
        r0 = r_bot + (r_top - r_bot) * t0
        r1 = r_bot + (r_top - r_bot) * t1
        # Đốt rõ: đáy đốt thon 0.86, miệng đốt loe 1.10
        add_rod(bm, col, p0, p1, r0 * 0.88, PAL["than_dua_toi"], PAL["than_dua_sang"],
                r2=r1 * 1.12, seg=seg, cap=(i == 0 or i == n_seg - 1), smooth=False)

    crown = Vector(pts[-1])
    # Chùm dừa dưới tán
    for k in range(n_coconuts):
        ang = 2 * math.pi * k / max(1, n_coconuts) + seed * 0.4
        cp = crown + Vector((math.cos(ang) * 0.34, math.sin(ang) * 0.34, -0.22))
        add_ball(bm, col, cp, 0.24 * frond_scale, PAL["go_dam"], PAL["go_0"], u_seg=8, v_seg=5)

    # Tàu lá xẻ răng (alpha 0 → 1 theo chiều dài)
    rng = random.Random(seed)
    n_teeth = 7
    L_frond = 4.5 * frond_scale
    for k in range(n_fronds):
        ang = 2 * math.pi * k / n_fronds + rng.uniform(-0.14, 0.14)
        lift = 0.45 if (k % 2 == 0) else 0.14
        dir_xy = Vector((math.cos(ang), math.sin(ang), 0.0))
        side_xy = Vector((-math.sin(ang), math.cos(ang), 0.0))

        # Sống lá cong vồng rồi rủ xuống
        spine_pts = []
        for s in range(n_teeth + 1):
            t = s / n_teeth
            r_dist = L_frond * (t ** 0.92)
            z_off = (lift * 1.9 + 0.55) * math.sin(t * math.pi * 0.82) - 1.35 * (t ** 2.2) * frond_scale
            spine_pts.append(crown + dir_xy * r_dist + Vector((0, 0, z_off)))

        # Dải sống lá
        add_ribbon(
            bm, col, spine_pts,
            [0.18 * frond_scale * (1.0 - 0.76 * (i / n_teeth)) for i in range(n_teeth + 1)],
            PAL["la_dua_0"], PAL["la_dua_1"], a_bot=0.0, a_top=1.0, arch=0.08, smooth=True,
        )

        # Các cặp răng lá xẻ nhọn 2 bên (từ đốt 1 đến n_teeth-1)
        for s in range(1, n_teeth):
            t = s / n_teeth
            base_p = spine_pts[s]
            tan = (spine_pts[min(n_teeth, s + 1)] - spine_pts[max(0, s - 1)]).normalized()
            wing_len = (0.88 + 0.62 * math.sin(t * math.pi)) * frond_scale
            wing_w = 0.34 * frond_scale
            c_base = lerp_c(PAL["la_dua_0"], PAL["la_dua_1"], t * 0.75)
            c_tip = lerp_c(PAL["la_dua_0"], PAL["la_dua_1"], min(1.0, t + 0.28))
            alp_b = clamp01(t * 0.85)
            alp_t = clamp01(t + 0.20)
            for sgn in (-1.0, 1.0):
                p_in0 = base_p - tan * (wing_w * 0.5)
                p_in1 = base_p + tan * (wing_w * 0.5)
                p_tip = base_p + side_xy * (sgn * wing_len) + tan * (wing_w * 0.55) + Vector((0, 0, -0.34 * wing_len))
                f = bm.faces.new((bm.verts.new(p_in0), bm.verts.new(p_in1), bm.verts.new(p_tip)))
                f.smooth = True
                for idx, l in enumerate(f.loops):
                    if idx < 2:
                        l[col] = (c_base[0], c_base[1], c_base[2], alp_b)
                    else:
                        l[col] = (c_tip[0], c_tip[1], c_tip[2], alp_t)


def _dua_neo_chan_z0(bm):
    """Dịch toàn bộ cây dừa để điểm thấp nhất nằm đúng z = 0.0."""
    bm.verts.ensure_lookup_table()
    if bm.verts:
        zmin = min(v.co.z for v in bm.verts)
        for v in bm.verts:
            v.co.z -= zmin


def dung_Dao_Dua_A():
    """Dừa dáng thẳng hơi vươn nhẹ (~14.5 m), 8 tàu lá xẻ răng, 4 quả."""
    bm, col = new_builder()
    pts = []
    H = 14.5
    for i in range(13):
        t = i / 12.0
        pts.append((0.35 * math.sin(t * math.pi * 0.8), -0.65 * (t ** 1.6), H * t))
    _dua_than_va_tan(bm, col, pts, 0.44, 0.20, n_fronds=8, n_coconuts=4, seed=11, frond_scale=1.0)
    _dua_neo_chan_z0(bm)
    return finalize_mesh("Dao_Dua_A", bm, col)


def dung_Dao_Dua_B():
    """Dừa dáng cong nghiêng rõ ra biển -Y (~16.5 m), 9 tàu lá xẻ răng, 5 quả."""
    bm, col = new_builder()
    pts = []
    H = 15.8
    for i in range(14):
        t = i / 13.0
        pts.append((0.75 * math.sin(t * math.pi), -3.2 * math.sin(t * math.pi * 0.65), H * (t ** 0.96)))
    _dua_than_va_tan(bm, col, pts, 0.48, 0.21, n_fronds=9, n_coconuts=5, seed=23, frond_scale=1.08)
    _dua_neo_chan_z0(bm)
    return finalize_mesh("Dao_Dua_B", bm, col)


def dung_Dao_Dua_C():
    """Dừa đôi chung gốc (~15 m & ~11.2 m), mỗi ngọn 7 tàu lá xẻ răng, 3 quả."""
    bm, col = new_builder()
    # Bệ rễ chung ở gốc
    add_lathe(bm, col, (0, 0, 0), (0, 0, 1), [(0.82, 0.0), (0.62, 0.45), (0.45, 0.75)],
              [PAL["than_dua_toi"], PAL["than_dua"], PAL["than_dua_sang"]], seg=10)
    pts1 = [(0.15 - 1.6 * math.sin(t * math.pi * 0.6), -0.8 * (t ** 1.3), 14.8 * t) for t in [i / 10.0 for i in range(11)]]
    pts2 = [(-0.15 + 1.9 * math.sin(t * math.pi * 0.65), -0.4 * (t ** 1.2), 11.1 * t) for t in [i / 9.0 for i in range(10)]]
    _dua_than_va_tan(bm, col, pts1, 0.40, 0.18, n_fronds=7, n_coconuts=3, seed=31, frond_scale=0.95)
    _dua_than_va_tan(bm, col, pts2, 0.35, 0.16, n_fronds=7, n_coconuts=3, seed=37, frond_scale=0.85)
    _dua_neo_chan_z0(bm)
    return finalize_mesh("Dao_Dua_C", bm, col)


def dung_Dao_Bang_A():
    """Cây bàng tán tầng (cao 11,09 m): gốc bạnh rễ, cành xoè, 4 tầng tán lá dẹt."""
    bm, col = new_builder()

    # Thân chính + rễ bạnh
    add_lathe(
        bm, col, (0, 0, 0), (0, 0, 1),
        [(1.25, 0.0), (0.82, 0.95), (0.62, 2.8), (0.50, 5.2), (0.34, 7.6)],
        [PAL["go_dam"], PAL["go_0"], PAL["go_0"], PAL["go_1"], PAL["go_1"]],
        seg=10, smooth=True,
    )
    for k in range(4):
        ang = 2 * math.pi * k / 4 + 0.4
        add_box(bm, col, (math.cos(ang) * 0.78, math.sin(ang) * 0.78, 0.48),
                (1.10, 0.36, 0.96), PAL["go_dam"], PAL["go_0"], rot=Euler((0, 0, ang)), bevel=0.06)

    # Cành toả các tầng
    branches = [
        ((0, 0, 4.2), (2.4, -1.2, 5.6)),
        ((0, 0, 4.4), (-2.3, -1.1, 5.8)),
        ((0, 0, 4.8), (0.2, 2.3, 6.2)),
        ((0, 0, 6.2), (-1.8, 1.4, 7.8)),
        ((0, 0, 6.5), (1.7, 1.3, 8.0)),
        ((0, 0, 6.8), (0.0, -2.0, 8.2)),
    ]
    for a, b in branches:
        add_rod(bm, col, a, b, 0.24, PAL["go_dam"], PAL["go_1"], r2=0.12, seg=7)

    # 4 tầng tán lá bàng phẳng ngang mềm mại (tổng cao tới 11.09 m)
    tiers = [
        # (cx, cy, cz, rx, ry, rz, c0, c1, alpha_top)
        (2.4, -1.2, 6.0, 2.5, 2.3, 0.95, PAL["la_dua_0"], PAL["co_1"], 0.35),
        (-2.3, -1.1, 6.2, 2.4, 2.2, 0.95, PAL["la_dua_0"], PAL["co_1"], 0.35),
        (0.2, 2.2, 6.6, 2.4, 2.2, 0.95, PAL["la_dua_0"], PAL["co_1"], 0.35),
        (-1.6, 1.3, 8.1, 2.4, 2.3, 1.00, PAL["co_0"], PAL["co_1"], 0.45),
        (1.6, 1.2, 8.3, 2.3, 2.2, 1.00, PAL["co_0"], PAL["co_1"], 0.45),
        (0.0, -1.8, 8.4, 2.4, 2.2, 1.00, PAL["co_0"], PAL["co_1"], 0.45),
        (0.0, 0.0, 9.95, 3.1, 2.9, 1.14, PAL["co_0"], PAL["la_dua_1"], 0.55),
    ]
    for idx, (cx, cy, cz, rx, ry, rz, c0, c1, atop) in enumerate(tiers):
        add_ball(bm, col, (cx, cy, cz), 1.0, c0, c1, scale=(rx, ry, rz),
                 u_seg=10, v_seg=6, a_bot=0.05, a_top=atop, jitter=0.08, seed=100 + idx)

    return finalize_mesh("Dao_Bang_A", bm, col)


def dung_Dao_XacTau_A():
    """Xác tàu buồm mắc cạn nghiêng (cao 6,854 m), thân vỏ gỗ cong, mạn vỡ lộ sườn, cột gãy, buồm rách (alpha lay)."""
    bm, col = new_builder()
    tilt = Euler((0.10, 0.36, 0.16), "XYZ").to_matrix().to_4x4()

    def t_pt(p):
        return tilt @ Vector(p)

    # 1. Vỏ thân tàu gỗ cong thực thụ (loft từ mũi -Y tới đuôi +Y)
    # Các mặt cắt ngang: -1.0 (mạn vỡ -X) → 0 (sống đáy) → +1.0 (mạn nguyên +X)
    L_hull = 11.09
    n_sec = 10
    prof_v = [-1.0, -0.72, -0.35, 0.0, 0.35, 0.72, 1.0]
    sections = []
    for i in range(n_sec):
        t = i / (n_sec - 1)  # 0 mũi (-Y) .. 1 lái (+Y)
        y = -L_hull * 0.5 + L_hull * t
        half_w = 1.95 * (math.sin(math.pi * (0.08 + 0.84 * t)) ** 0.72)
        if t < 0.05:
            half_w = 0.25
        z_keel = 0.15 + 0.35 * (1.0 - math.sin(math.pi * t))
        z_sheer = 2.05 + 0.85 * (t ** 1.8)
        row = []
        for u in prof_v:
            au = abs(u)
            x = u * half_w * (0.95 if au < 0.8 else 1.0)
            z = z_keel + (z_sheer - z_keel) * (au ** 1.65)
            # Ở khoang giữa mạn -X (i in 3..6, u < -0.55): mạn bị vỡ sập xuống
            if 3 <= i <= 6 and u <= -0.70:
                z = z_keel + (z_sheer - z_keel) * 0.36
            row.append(bm.verts.new(t_pt((x, y, z))))
        sections.append((i, row))

    # Tạo mặt vỏ thân gỗ ngoài (chừa lỗ hổng mạn vỡ ở i in 3..5, cột u <= -0.72)
    for i in range(n_sec - 1):
        _, r0 = sections[i]
        _, r1 = sections[i + 1]
        for j in range(len(prof_v) - 1):
            # Bỏ phần ván trên của mạn -X ở lỗ vỡ giữa thân để lộ sườn!
            if i in (3, 4, 5) and j == 0:
                continue
            f = bm.faces.new((r0[j], r0[j + 1], r1[j + 1], r1[j]))
            f.smooth = True
            c_base = PAL["go_dam"] if j in (2, 3) else PAL["go_0"]
            c_top = PAL["go_0"] if j in (2, 3) else PAL["go_1"]
            for l in f.loops:
                c = c_top if l.vert in (r0[0], r0[6], r1[0], r1[6]) else c_base
                l[col] = (c[0], c[1], c[2], 0.0)

    # Đóng mặt sau đuôi tàu (transom)
    _, r_last = sections[-1]
    for j in range(3):
        if j < 2:
            f = bm.faces.new((r_last[j], r_last[6 - j], r_last[5 - j], r_last[j + 1]))
        else:
            f = bm.faces.new((r_last[2], r_last[4], r_last[3]))
        f.smooth = False
        for l in f.loops:
            l[col] = (*PAL["go_0"], 0.0)

    # Nẹp viền mạn tàu (gunwale) bên nguyên +X và phần mũi/đuôi bên -X
    for i in range(n_sec - 1):
        _, r0 = sections[i]
        _, r1 = sections[i + 1]
        add_rod(bm, col, r0[-1].co, r1[-1].co, 0.13, PAL["go_dam"], PAL["go_1"], seg=6)
        if i not in (3, 4, 5):
            add_rod(bm, col, r0[0].co, r1[0].co, 0.13, PAL["go_dam"], PAL["go_1"], seg=6)

    # 2. Xương sườn lộ ra ở vùng mạn vỡ (-X) + đầu ván gãy
    for i in range(2, n_sec - 2):
        t = i / (n_sec - 1)
        y = -L_hull * 0.5 + L_hull * t
        half_w = 1.95 * (math.sin(math.pi * (0.08 + 0.84 * t)) ** 0.72)
        z_keel = 0.15 + 0.35 * (1.0 - math.sin(math.pi * t))
        z_sheer = 2.05 + 0.85 * (t ** 1.8)
        p_k = t_pt((0, y, z_keel + 0.12))
        p_m = t_pt((-half_w * 0.78, y, z_keel + (z_sheer - z_keel) * 0.45))
        p_t = t_pt((-half_w * 0.96, y, z_keel + (z_sheer - z_keel) * (0.78 if i in (3, 5) else 0.62)))
        add_rod(bm, col, p_k, p_m, 0.11, PAL["go_dam"], PAL["go_0"], seg=5)
        add_rod(bm, col, p_m, p_t, 0.095, PAL["go_0"], PAL["go_1"], r2=0.06, seg=5)

    # 3. Sàn boong vát cạnh (thủng lỗ phía mạn vỡ)
    for i in range(6):
        y = -3.6 + i * 1.42
        w_d = 2.65 if i not in (2, 3) else 1.55
        x_off = 0.0 if i not in (2, 3) else 0.55
        add_box(bm, col, t_pt((x_off, y, 1.92)), (w_d, 1.32, 0.14),
                PAL["go_0"], PAL["go_1"], rot=tilt, bevel=0.025)

    # 4. Khoang lái đuôi có mái vòm vát cạnh + 2 ô cửa sổ nhỏ
    add_box(bm, col, t_pt((0, 4.15, 2.75)), (2.55, 2.25, 1.05), PAL["go_0"], PAL["go_1"], rot=tilt, bevel=0.08)
    add_box(bm, col, t_pt((0, 4.15, 3.35)), (2.75, 2.45, 0.24), PAL["go_dam"], PAL["go_1"], rot=tilt, bevel=0.06)
    for sx in (-0.65, 0.65):
        add_box(bm, col, t_pt((sx, 5.30, 2.80)), (0.36, 0.12, 0.36), PAL["kinh_den"], PAL["cat"], rot=tilt, bevel=0.02)

    # 5. Cột buồm chính gãy ở độ cao ~6.85 m + thanh ngang + buồm rách alpha lay
    mast_base = t_pt((0, -0.45, 1.92))
    mast_top = t_pt((0.18, -0.45, 7.15))
    add_rod(bm, col, mast_base, mast_top, 0.22, PAL["go_dam"], PAL["go_1"], r2=0.14, seg=8)
    add_rod(bm, col, mast_top, t_pt((1.65, 0.45, 5.45)), 0.12, PAL["go_0"], PAL["go_1"], r2=0.06, seg=6)
    ya_l = t_pt((-2.25, -0.65, 5.35))
    ya_r = t_pt((2.15, -0.25, 5.75))
    add_rod(bm, col, ya_l, ya_r, 0.095, PAL["go_dam"], PAL["go_1"], seg=6)
    # Cột mũi gãy
    add_rod(bm, col, t_pt((0, -4.6, 2.25)), t_pt((-0.15, -6.7, 3.15)), 0.14, PAL["go_dam"], PAL["go_0"], r2=0.07, seg=6)

    # Buồm rách (alpha lay 0 ở thanh ngang → 1 ở mép rách dưới)
    n_u, n_v = 7, 5
    grid = []
    for iv in range(n_v):
        tv = iv / (n_v - 1)
        row = []
        for iu in range(n_u):
            tu = iu / (n_u - 1)
            top_p = ya_l.lerp(ya_r, tu)
            tear = 2.75 - 0.90 * ((iu % 2) * 0.72 + abs(tu - 0.5) * 0.55)
            p = top_p + Vector((0.35 * math.sin(tv * math.pi), -0.82 * math.sin(tv * math.pi), -tear * tv))
            row.append(bm.verts.new(p))
        grid.append((tv, row))
    for iv in range(n_v - 1):
        t0, r0 = grid[iv]
        t1, r1 = grid[iv + 1]
        for iu in range(n_u - 1):
            f = bm.faces.new((r0[iu], r0[iu + 1], r1[iu + 1], r1[iu]))
            f.smooth = True
            for l in f.loops:
                t = t0 if l.vert in r0 else t1
                c = lerp_c(PAL["buom_0"], PAL["buom_1"], 1.0 - t * 0.4)
                l[col] = (c[0], c[1], c[2], clamp01(t))

    # Neo chân đúng z=0 và khớp chiều cao 6,854 m
    bm.verts.ensure_lookup_table()
    z_low = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= z_low
    z_hi = max(v.co.z for v in bm.verts)
    if z_hi > 0.1:
        sc_h = 6.854 / z_hi
        for v in bm.verts:
            v.co *= sc_h

    return finalize_mesh("Dao_XacTau_A", bm, col)


def dung_Dao_Thung_A():
    """Thùng gỗ đai sắt (cao 1,618 m)."""
    bm, col = new_builder()
    H = 1.618
    # Thân thùng 12 thanh ghép phình giữa rõ cạnh ván gỗ + mặt nắp thụt
    add_lathe(
        bm, col, (0, 0, 0), (0, 0, 1),
        [(0.48, 0.0), (0.58, H * 0.25), (0.62, H * 0.50), (0.58, H * 0.75), (0.48, H), (0.42, H), (0.42, H - 0.08), (0.0, H - 0.08)],
        [PAL["go_dam"], PAL["go_0"], PAL["go_1"], PAL["go_0"], PAL["go_1"], PAL["go_0"], PAL["go_dam"], PAL["go_dam"]],
        seg=12, smooth=False,
    )
    # 3 đai sắt nổi
    for hz, rr in ((0.18, 0.548), (0.50, 0.625), (0.82, 0.548)):
        add_torus(bm, col, (0, 0, H * hz), (0, 0, 1), rr, 0.038, PAL["sat"], PAL["sat_sang"], segM=12, segm=4)
    # Vòi/nút gỗ phía trước (-Y)
    add_rod(bm, col, (0, -0.58, H * 0.50), (0, -0.71, H * 0.50), 0.065, PAL["go_dam"], PAL["go_1"], r2=0.05, seg=8)
    return finalize_mesh("Dao_Thung_A", bm, col)


def dung_Dao_Thung_B():
    """Hòm gỗ chồng 3 (tổng cao 1,618 m)."""
    bm, col = new_builder()
    # 2 hòm dưới đặt hơi lệch góc, 1 hòm trên chồng lên tới 1.618 m
    crates = [
        ((-0.56, 0.05, 0.42), (0.94, 0.94, 0.84), Euler((0, 0, 0.12))),
        ((0.52, -0.08, 0.40), (0.86, 0.86, 0.80), Euler((0, 0, -0.22))),
        ((-0.02, 0.0, 1.229), (0.88, 0.88, 0.778), Euler((0, 0, 0.48))),
    ]
    for pos, sz, rot in crates:
        # Lõi ván
        add_box(bm, col, pos, sz, PAL["go_0"], PAL["go_1"], rot=rot, bevel=0.04, segs=2)
        # 2 đai nẹp ngang ôm hòm
        for dz in (-sz[2] * 0.34, sz[2] * 0.34):
            p_band = Vector(pos) + rot.to_matrix() @ Vector((0, 0, dz))
            add_box(bm, col, p_band, (sz[0] + 0.05, sz[1] + 0.05, 0.09),
                    PAL["go_dam"], PAL["go_0"], rot=rot, bevel=0.02)
        # Chốt sắt ở 4 góc mặt trên
        p_top = Vector(pos) + rot.to_matrix() @ Vector((0, 0, sz[2] * 0.5 + 0.015))
        add_box(bm, col, p_top, (sz[0] * 0.25, sz[1] * 0.96, 0.03),
                PAL["sat"], PAL["sat_sang"], rot=rot, bevel=0.01)

    return finalize_mesh("Dao_Thung_B", bm, col)


def dung_Dao_Phao_A():
    """Phao biên đỏ–trắng có đèn, nổi (gốc = mặt nước z=0, cao 4,236 m)."""
    bm, col = new_builder()
    # Phần đối trọng chìm nhẹ dưới mặt nước (-0.382 → 0 m, kiem_kit cho phép Dao_Phao chìm)
    add_lathe(
        bm, col, (0, 0, -0.382), (0, 0, 1),
        [(0.32, 0.0), (0.98, 0.382), (1.14, 0.682), (1.06, 1.00), (0.76, 1.18)],
        [PAL["sat"], PAL["do_hd"], PAL["do_hd_sang"], PAL["trang_toi"], PAL["trang_kem"]],
        seg=12, smooth=True,
    )
    # 4 thanh khung tháp cắm sâu vào bệ phao (z=0.72 → 3.35) không hở
    z0, z1 = 0.72, 3.35
    for k in range(4):
        ang = math.pi * 0.25 + k * math.pi * 0.5
        p0 = (math.cos(ang) * 0.66, math.sin(ang) * 0.66, z0)
        p1 = (math.cos(ang) * 0.28, math.sin(ang) * 0.28, z1)
        add_rod(bm, col, p0, p1, 0.065, PAL["do_hd"], PAL["trang_toi"], r2=0.048, seg=6)
    add_torus(bm, col, (0, 0, 2.25), (0, 0, 1), 0.45, 0.048, PAL["do_hd"], PAL["trang_kem"], segM=10, segm=4)

    # Đèn đỉnh + chóp đỏ tới 4.236 m
    add_rod(bm, col, (0, 0, 3.32), (0, 0, 3.48), 0.34, PAL["sat"], PAL["sat_sang"], seg=10)
    add_rod(bm, col, (0, 0, 3.48), (0, 0, 3.96), 0.25, PAL["kinh_den"], PAL["lua_1"], seg=10)
    add_lathe(
        bm, col, (0, 0, 3.96), (0, 0, 1),
        [(0.34, 0.0), (0.14, 0.18), (0.03, 0.276)],
        [PAL["do_hd"], PAL["do_hd_sang"], PAL["dong"]],
        seg=10, smooth=True,
    )
    return finalize_mesh("Dao_Phao_A", bm, col, z_ao_min=0.0)


def dung_Dao_Co_A():
    """Khóm cỏ cao + hoa (cao 1,0 m, alpha lay)."""
    bm, col = new_builder()
    rng = random.Random(77)

    # 18 lá cỏ dài vươn cong ra ngoài, alpha 0 (gốc) → 1 (ngọn)
    for k in range(18):
        ang = 2 * math.pi * k / 18 + rng.uniform(-0.12, 0.12)
        rad = rng.uniform(0.05, 0.34)
        h = rng.uniform(0.62, 1.0)
        lean = rng.uniform(0.32, 0.68)
        dxy = Vector((math.cos(ang), math.sin(ang), 0.0))
        p0 = dxy * rad
        p1 = p0 + dxy * (lean * 0.35) + Vector((0, 0, h * 0.48))
        p2 = p0 + dxy * (lean * 0.78) + Vector((0, 0, h * 0.85))
        p3 = p0 + dxy * lean + Vector((0, 0, h))
        add_ribbon(
            bm, col, [p0, p1, p2, p3], [0.065, 0.055, 0.035, 0.0],
            PAL["co_0"], PAL["co_1"], a_bot=0.0, a_top=1.0, arch=0.12, smooth=True,
        )

    # 4 cành hoa nhiệt đới (san hô & cam vàng đậm tươi)
    flower_cols = [PAL["do_hd"], PAL["san_ho"], PAL["cam_vang"], PAL["tim"]]
    for k in range(4):
        ang = 2 * math.pi * k / 4 + 0.35
        dxy = Vector((math.cos(ang), math.sin(ang), 0.0))
        base = dxy * 0.14
        top = base + dxy * 0.28 + Vector((0, 0, 0.78 + 0.08 * (k % 2)))
        add_rod(bm, col, base, top, 0.02, PAL["co_0"], PAL["co_1"], seg=4, a_bot=0.0, a_top=0.85)
        fc = flower_cols[k]
        for p_idx in range(5):
            pa = 2 * math.pi * p_idx / 5
            petal = top + Vector((math.cos(pa) * 0.085, math.sin(pa) * 0.085, 0.02))
            add_ball(bm, col, petal, 0.052, fc, fc, scale=(1.2, 1.2, 0.45),
                     u_seg=6, v_seg=4, a_bot=0.85, a_top=0.95)
        add_ball(bm, col, top + Vector((0, 0, 0.035)), 0.045, PAL["lua_0"], PAL["cam_vang"],
                 u_seg=6, v_seg=4, a_bot=0.85, a_top=0.90)

    return finalize_mesh("Dao_Co_A", bm, col)


def dung_Dao_MocChiem_A():
    """Phao mốc vùng chiếm nổi (đk 2,6 m, gốc z=0 mặt nước, chìm -1,6 m, đỉnh 6,8 m): sọc đỏ–trắng, đèn vàng, cờ đuôi nheo (alpha lay)."""
    bm, col = new_builder()

    # 1. Phần chìm đối trọng (-1.60 → 0.0 m) + thân phao trụ sọc đỏ–trắng đk 2.6 m (R=1.30 m, z=0.0 → 2.20 m)
    add_lathe(
        bm, col, (0, 0, -1.60), (0, 0, 1),
        [
            (0.0, 0.0),
            (0.32, 0.08),
            (0.42, 0.45),
            (0.92, 1.05),
            (1.26, 1.48),
            (1.30, 1.60),   # mặt nước z = 0.00 (đk 2.60 m)
            (1.30, 2.08),   # sọc đỏ dưới (z = 0.00 → 0.48)
            (1.30, 2.10),
            (1.28, 2.62),   # sọc trắng giữa (z = 0.50 → 1.02)
            (1.28, 2.64),
            (1.24, 3.16),   # sọc đỏ trên (z = 1.04 → 1.56)
            (1.24, 3.18),
            (1.06, 3.55),   # vai trắng kem thu gọn (z = 1.58 → 1.95)
            (0.84, 3.72),   # boong trên phao (z = 2.12)
            (0.0, 3.74),
        ],
        [
            PAL["sat"], PAL["sat"], PAL["sat_sang"], PAL["go_dam"], PAL["do_hd"],
            PAL["do_hd"], PAL["do_hd_sang"],
            PAL["trang_toi"], PAL["trang_kem"],
            PAL["do_hd"], PAL["do_hd_sang"],
            PAL["trang_toi"], PAL["trang_kem"],
            PAL["trang_kem"], PAL["trang_toi"],
        ],
        seg=16, smooth=True,
    )

    # Đai đệm sắt + vòng móc neo quanh mép phao (z = 0.20 & z = 1.58)
    add_torus(bm, col, (0, 0, 0.22), (0, 0, 1), 1.32, 0.065, PAL["sat"], PAL["sat_sang"], segM=16, segm=5)
    add_torus(bm, col, (0, 0, 1.58), (0, 0, 1), 1.24, 0.055, PAL["dong"], PAL["lua_1"], segM=16, segm=5)
    for k in range(4):
        ang = k * math.pi * 0.5
        rx, ry = math.cos(ang) * 1.33, math.sin(ang) * 1.33
        add_torus(bm, col, (rx, ry, 0.92), (math.cos(ang), math.sin(ang), 0), 0.12, 0.032,
                  PAL["sat"], PAL["sat_sang"], segM=10, segm=4)

    # 2. Khung tháp 4 chân sọc đỏ–trắng cắm từ boong phao (z=1.95 → 4.85) + 2 vòng giằng
    for k in range(4):
        ang = math.pi * 0.25 + k * math.pi * 0.5
        p0 = (math.cos(ang) * 0.78, math.sin(ang) * 0.78, 1.95)
        pm = (math.cos(ang) * 0.58, math.sin(ang) * 0.58, 3.40)
        p1 = (math.cos(ang) * 0.40, math.sin(ang) * 0.40, 4.85)
        add_rod(bm, col, p0, pm, 0.085, PAL["do_hd"], PAL["do_hd_sang"], r2=0.072, seg=8)
        add_rod(bm, col, pm, p1, 0.072, PAL["trang_toi"], PAL["trang_kem"], r2=0.058, seg=8)
    add_torus(bm, col, (0, 0, 3.40), (0, 0, 1), 0.58, 0.055, PAL["do_hd"], PAL["do_hd_sang"], segM=14, segm=5)
    add_torus(bm, col, (0, 0, 4.78), (0, 0, 1), 0.48, 0.055, PAL["trang_toi"], PAL["trang_kem"], segM=14, segm=5)

    # Sàn đèn + lan can nhỏ ở z = 4.85
    add_lathe(
        bm, col, (0, 0, 4.78), (0, 0, 1),
        [(0.48, 0.0), (0.64, 0.12), (0.64, 0.24), (0.0, 0.24)],
        [PAL["sat"], PAL["sat_sang"], PAL["dong"], PAL["sat_sang"]],
        seg=14, smooth=False,
    )

    # 3. Phòng đèn vàng rực (z = 5.02 → 5.76) + 4 thanh lồng sắt + mái chóp đỏ–đồng (z = 5.76 → 6.26)
    add_rod(bm, col, (0, 0, 5.02), (0, 0, 5.76), 0.36, PAL["cam_vang"], PAL["kinh_den"], r2=0.34, seg=12)
    for k in range(4):
        ang = k * math.pi * 0.5
        p0 = (math.cos(ang) * 0.41, math.sin(ang) * 0.41, 5.00)
        p1 = (math.cos(ang) * 0.39, math.sin(ang) * 0.39, 5.80)
        add_rod(bm, col, p0, p1, 0.035, PAL["sat"], PAL["sat_sang"], seg=6)
    add_lathe(
        bm, col, (0, 0, 5.76), (0, 0, 1),
        [(0.52, 0.0), (0.44, 0.14), (0.20, 0.36), (0.06, 0.50)],
        [PAL["do_hd"], PAL["do_hd_sang"], PAL["do_hd"], PAL["dong"]],
        seg=12, smooth=True,
    )

    # 4. Cột cờ nhỏ đỉnh đèn (z = 6.24 → 6.80) + chóp bi vàng + cờ đuôi nheo (alpha 0→1)
    add_rod(bm, col, (0, 0, 6.22), (0, 0, 6.72), 0.042, PAL["dong"], PAL["lua_1"], r2=0.028, seg=6)
    add_ball(bm, col, (0, 0, 6.74), 0.065, PAL["dong"], PAL["lua_1"], u_seg=8, v_seg=5)
    flag_pts = [
        (0.03, 0.0, 6.58),
        (0.42, -0.10, 6.60),
        (0.86, 0.08, 6.56),
        (1.28, -0.06, 6.58),
        (1.62, 0.02, 6.55),
    ]
    add_ribbon(
        bm, col, flag_pts, [0.34, 0.28, 0.20, 0.11, 0.0],
        PAL["do_hd"], PAL["cam_vang"], a_bot=0.0, a_top=1.0,
        up_hint=Vector((0, 0, 1)), arch=0.03, smooth=True,
    )

    return finalize_mesh("Dao_MocChiem_A", bm, col, z_ao_min=0.0)


def dung_Nguoi_Thuoc():
    """Người cao 1,8 m làm thước tỉ lệ CHỈ trong ảnh tổng (không xuất FBX)."""
    bm, col = new_builder()
    # Chân
    add_rod(bm, col, (-0.14, 0, 0.0), (-0.12, 0, 0.84), 0.09, PAL["sat"], PAL["sat_sang"], seg=8)
    add_rod(bm, col, (0.14, 0, 0.0), (0.12, 0, 0.84), 0.09, PAL["sat"], PAL["sat_sang"], seg=8)
    # Thân áo thủy thủ xanh/kem
    add_box(bm, col, (0, 0, 1.15), (0.44, 0.24, 0.62), PAL["do_hd"], PAL["trang_kem"], bevel=0.04)
    # Tay
    add_rod(bm, col, (-0.28, 0, 1.38), (-0.34, 0, 0.88), 0.065, PAL["trang_toi"], PAL["trang_kem"], seg=6)
    add_rod(bm, col, (0.28, 0, 1.38), (0.34, 0, 0.88), 0.065, PAL["trang_toi"], PAL["trang_kem"], seg=6)
    # Đầu + mũ thuỷ thủ tới đúng 1.80 m
    add_ball(bm, col, (0, 0, 1.60), 0.14, PAL["cat"], PAL["trang_kem"], u_seg=10, v_seg=6)
    add_rod(bm, col, (0, 0, 1.70), (0, 0, 1.80), 0.17, PAL["trang_toi"], PAL["trang_kem"], r2=0.14, seg=10)
    return finalize_mesh("Nguoi_Thuoc_1m8", bm, col)


# ────────────────────────────────────────── đăng ký & pipeline xuất + render GPU
VAT_THE = [
    ("Dao_HaiDang_A", dung_Dao_HaiDang_A),
    ("Dao_CauTau_A", dung_Dao_CauTau_A),
    ("Dao_Choi_A", dung_Dao_Choi_A),
    ("Dao_Dua_A", dung_Dao_Dua_A),
    ("Dao_Dua_B", dung_Dao_Dua_B),
    ("Dao_Dua_C", dung_Dao_Dua_C),
    ("Dao_Bang_A", dung_Dao_Bang_A),
    ("Dao_XacTau_A", dung_Dao_XacTau_A),
    ("Dao_Thung_A", dung_Dao_Thung_A),
    ("Dao_Thung_B", dung_Dao_Thung_B),
    ("Dao_Phao_A", dung_Dao_Phao_A),
    ("Dao_Co_A", dung_Dao_Co_A),
    ("Dao_MocChiem_A", dung_Dao_MocChiem_A),
]


def tao_vat_lieu():
    m = bpy.data.materials.get("Mat_Dat") or bpy.data.materials.new("Mat_Dat")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.68
    bsdf.inputs["Specular IOR Level"].default_value = 0.35
    attr = nt.nodes.new("ShaderNodeAttribute")
    attr.attribute_name = "Col"
    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m


def cau_hinh_cycles_gpu(sc):
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = 64
    sc.cycles.use_denoising = True
    prefs = bpy.context.preferences.addons["cycles"].preferences
    chon = None
    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            devs = [d for d in prefs.devices if "4060" in d.name and d.type == backend]
            if devs:
                for d in prefs.devices:
                    d.use = ("4060" in d.name and d.type == backend)
                chon = f"{backend}:{devs[0].name}"
                break
        except Exception:
            continue
    if chon is None:
        raise RuntimeError("Không tìm thấy GPU RTX 4060 cho Cycles OPTIX/CUDA!")
    sc.render.resolution_x = 1280
    sc.render.resolution_y = 800
    sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = "Standard"
    # Nền trời xanh nhạt
    wld = bpy.data.worlds.new("Sky")
    sc.world = wld
    wld.use_nodes = True
    bg = wld.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (srgb_to_lin(0.62), srgb_to_lin(0.84), srgb_to_lin(0.96), 1.0)
    bg.inputs[1].default_value = 1.15
    # Đèn mặt trời + đèn phụ ấm từ trước (-Y)
    sun1 = bpy.data.objects.new("SunKey", bpy.data.lights.new("SunKey", "SUN"))
    sun1.data.energy = 3.2
    sun1.data.color = (1.0, 0.96, 0.88)
    sun1.rotation_euler = (0.72, 0.18, -0.68)
    sc.collection.objects.link(sun1)
    sun2 = bpy.data.objects.new("SunFill", bpy.data.lights.new("SunFill", "SUN"))
    sun2.data.energy = 0.85
    sun2.data.color = (0.82, 0.92, 1.0)
    sun2.rotation_euler = (0.95, 0.0, 2.4)
    sc.collection.objects.link(sun2)
    return chon


def dat_camera_khung(cam, obj_list, dir_vec=Vector((-0.72, -0.78, 0.36)), pad=1.18):
    verts = [o.matrix_world @ v.co for o in obj_list for v in o.data.vertices]
    xs = [p.x for p in verts]
    ys = [p.y for p in verts]
    zs = [p.z for p in verts]
    ctr = Vector(((min(xs) + max(xs)) * 0.5, (min(ys) + max(ys)) * 0.5, (min(zs) + max(zs)) * 0.5))
    ext = Vector((max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs)))
    d = dir_vec.normalized()
    right = d.cross(Vector((0, 0, 1))).normalized()
    up = right.cross(d).normalized()
    # Chiếu hộp bao lên mặt phẳng camera để vừa khít khung 16:10
    pts = [Vector((x, y, z)) - ctr for x in (min(xs), max(xs)) for y in (min(ys), max(ys)) for z in (min(zs), max(zs))]
    w_proj = max(abs(p.dot(right)) for p in pts) * 2.0
    h_proj = max(abs(p.dot(up)) for p in pts) * 2.0
    aspect = 1280.0 / 800.0
    need_w = max(w_proj, h_proj * aspect) * pad
    cam.data.type = "PERSP"
    cam.data.lens = 42.0
    cam.data.sensor_width = 36.0
    fov_h = 2.0 * math.atan(cam.data.sensor_width / (2.0 * cam.data.lens))
    dist = (need_w * 0.5) / math.tan(fov_h * 0.5) + ext.length * 0.35
    cam.location = ctr + d * dist
    cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.clip_start = 0.1
    cam.data.clip_end = max(500.0, dist * 4.0)


def chay():
    chon_env = os.environ.get("DAO_CHON")
    ket_qua = []

    for ten, ham in VAT_THE:
        if chon_env and ten != chon_env:
            continue
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sc = bpy.context.scene
        gpu_info = cau_hinh_cycles_gpu(sc)
        mat = tao_vat_lieu()

        me = ham()
        me.materials.append(mat)
        me.calc_loop_triangles()
        tris = len(me.loop_triangles)

        obj = bpy.data.objects.new(ten, me)
        sc.collection.objects.link(obj)
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj

        fbx_path = os.path.join(OUT_DIR, f"{ten}.fbx")
        bpy.ops.export_scene.fbx(
            filepath=fbx_path,
            use_selection=True,
            apply_scale_options="FBX_SCALE_ALL",
            bake_space_transform=True,
            object_types={"EMPTY", "MESH"},
            mesh_smooth_type="FACE",
            add_leaf_bones=False,
            bake_anim=False,
            colors_type="LINEAR",
        )

        # Render PNG xem trước trên GPU
        cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
        sc.collection.objects.link(cam)
        sc.camera = cam
        dat_camera_khung(cam, [obj])
        png_path = os.path.join(XEM_DIR, f"dao_kit_{ten}.png")
        sc.render.image_settings.file_format = "PNG"
        sc.render.filepath = png_path
        t0 = time.perf_counter()
        bpy.ops.render.render(write_still=True)
        dt = time.perf_counter() - t0
        ket_qua.append((ten, tris, dt, gpu_info))
        print(f"[DAO-KIT] {ten:18s} tris={tris:5d}  gpu={gpu_info}  render={dt:.2f}s  -> {png_path}", flush=True)

    # Render ảnh tổng xem_dao_kit.jpg kèm thước người 1,8 m (không xuất FBX)
    if not chon_env:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sc = bpy.context.scene
        gpu_info = cau_hinh_cycles_gpu(sc)
        mat = tao_vat_lieu()

        # Sắp xếp thành 2 hàng gọn gàng để mọi vật cùng tỉ lệ thật không đè nhau
        vi_tri = {
            "Dao_HaiDang_A": (-3.0, 23.0, 0.0),
            "Dao_CauTau_A": (21.0, 28.0, 0.0),
            "Dao_MocChiem_A": (-30.0, 22.0, 0.0),
            "Dao_Dua_A": (5.5, 9.5, 0.0),
            "Dao_Dua_B": (-12.5, 6.5, 0.0),
            "Dao_Dua_C": (11.5, 4.5, 0.0),
            "Dao_Bang_A": (-5.0, 4.0, 0.0),
            "Dao_Choi_A": (-21.0, 2.0, 0.0),
            "Dao_XacTau_A": (-31.0, -4.5, 0.0),
            "Dao_Phao_A": (-14.0, -7.5, 0.0),
            "Dao_Thung_A": (-8.5, -7.5, 0.0),
            "Dao_Thung_B": (-4.5, -7.5, 0.0),
            "Dao_Co_A": (-1.2, -7.5, 0.0),
        }
        objs = []
        for ten, ham in VAT_THE:
            me = ham()
            me.materials.append(mat)
            o = bpy.data.objects.new(ten, me)
            o.location = vi_tri[ten]
            sc.collection.objects.link(o)
            objs.append(o)

        # Thêm người 1,8 m ở hàng trước cạnh thùng & cỏ
        me_ng = dung_Nguoi_Thuoc()
        me_ng.materials.append(mat)
        o_ng = bpy.data.objects.new("Nguoi_Thuoc_1m8", me_ng)
        o_ng.location = (1.5, -7.5, 0.0)
        sc.collection.objects.link(o_ng)
        objs.append(o_ng)

        # Thêm nền cát nhạt mảnh để dễ thấy bóng tiếp xúc
        bm_s, col_s = new_builder()
        add_box(bm_s, col_s, (-5.0, 8.0, -0.15), (84.0, 56.0, 0.28),
                PAL["cat_uot"], PAL["cat"], bevel=0.05)
        me_s = finalize_mesh("Nen_Cat", bm_s, col_s, z_ao_min=-0.3)
        me_s.materials.append(mat)
        o_s = bpy.data.objects.new("Nen_Cat", me_s)
        sc.collection.objects.link(o_s)

        bpy.context.view_layer.update()
        cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
        sc.collection.objects.link(cam)
        sc.camera = cam
        dat_camera_khung(cam, objs, dir_vec=Vector((-0.38, -0.88, 0.34)), pad=1.08)

        sc.render.image_settings.file_format = "JPEG"
        sc.render.image_settings.quality = 92
        sc.render.filepath = TONG_JPG
        t0 = time.perf_counter()
        bpy.ops.render.render(write_still=True)
        dt = time.perf_counter() - t0
        print(f"[DAO-KIT] TONG_JPG gpu={gpu_info} render={dt:.2f}s -> {TONG_JPG}", flush=True)


if __name__ == "__main__":
    chay()
