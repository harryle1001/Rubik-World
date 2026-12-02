"""Tàu buồm hoạt hình cho game hải chiến 3v3 "Pháo Hạm" — thiết kế RIÊNG (không chép tàu của tác phẩm nào).
Dựng bằng mã, low-mid poly (~10–20 nghìn tam giác), xuất FBX cho Unity. Mọi số theo φ = 1.61803.

    blender -b --python tau.py -- <thu_muc_ra>

Cấu trúc mỗi tàu (collection "<Ten>_Ship"):
  <Ten>_Root (rỗng, gốc (0,0,0) = mặt nước, tâm tàu)
    <Ten>_Hull          thân caravel + lan can + sọc mớn nước + boong
    <Ten>_Trim          hoa văn xoắn trắng ở mũi/đuôi, cung trắng nối tượng mũi
    <Ten>_Figurehead    tượng thú ở mũi (cá heo / cá voi / rùa) + ghế ngồi trên đầu
    <Ten>_Sterncastle   tầng đuôi nâng cao + lan can + cầu thang
    <Ten>_Cabin         ca-bin (tường màu lớp tàu, cửa sổ tròn, mái có bồn cây)
    <Ten>_Foliage       bụi quýt trên mái ca-bin
    <Ten>_Hatch         nắp hầm lưới gỗ giữa boong
    <Ten>_SteeringWheel bánh lái trên tầng đuôi
    <Ten>_Anchor        mỏ neo + xích ở mạn mũi
    <Ten>_Mast_Main_<k> / <Ten>_Sail_Main_<k>   cột + buồm vuông cong (biểu tượng mặt trời)
    <Ten>_Mast_Mizzen / <Ten>_Sail_Mizzen       cột sau + buồm tam giác sọc màu đội
    <Ten>_CrowNest, <Ten>_Flag, <Ten>_Rigging
    Cannon_<i>          bệ pháo (xoay quanh trục đứng); con: Cannon_<i>_Barrel (ngóc), cháu: Cannon_<i>_Muzzle
    socket_cannon_port_<k>, socket_cannon_starboard_<k>, socket_cannon_bow, socket_camera_follow,
    socket_mast_flag, socket_wake_particles
Mũi tàu hướng -Y (Blender) = +Z (Unity). Mạn trái (port) = +X, mạn phải (starboard) = -X.
Vật liệu "Mat_Team_*" được Unity tô màu đội khi chạy.
"""
import bpy, bmesh, sys, os, math
from mathutils import Vector, Matrix

PHI = 1.61803
OUT = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "."
os.makedirs(OUT, exist_ok=True)

# ───────────────────────────── cấu hình 3 lớp tàu (t = 0 mũi … 1 đuôi)
LOP = {
    "KhuTruc": dict(L=26, linh="caheo", masts=[0.42], mizzen=0.84,
                    pho=[0.30, 0.52], muiPhao=True, duoiPhao=False,
                    cabin=(0.98, 0.56, 0.24), linhMau=(0.36, 0.70, 0.95)),
    "TuanDuong": dict(L=42, linh="cavoi", masts=[0.33, 0.50], mizzen=0.86,
                      pho=[0.25, 0.41, 0.57], muiPhao=True, duoiPhao=False,
                      cabin=(0.95, 0.46, 0.36), linhMau=(0.98, 0.64, 0.72)),
    "ThietGiap": dict(L=68, linh="rua", masts=[0.27, 0.46], mizzen=0.87,
                      pho=[0.20, 0.32, 0.44, 0.58], muiPhao=True, duoiPhao=False,  # pháo đuôi xoay 180° bị FBX đổi thành lật trục → bỏ
                      cabin=(0.92, 0.68, 0.22), linhMau=(0.42, 0.78, 0.38)),
}

# ───────────────────────────── vật liệu (Principled; màu chính là thứ đi theo FBX sang Unity)
MAT_DEF = [
    ("Mat_Wood_Hull", (0.46, 0.27, 0.15), 0.6), ("Mat_White_Trim", (0.97, 0.95, 0.90), 0.4),
    ("Mat_Deck", (0.86, 0.68, 0.44), 0.7), ("Mat_Waterline", (0.10, 0.09, 0.09), 0.5),
    ("Mat_Hull_Bottom", (0.30, 0.17, 0.10), 0.7), ("Mat_Sail_Main", (0.99, 0.95, 0.84), 0.85),
    ("Mat_Team_Stripe", (0.20, 0.55, 0.95), 0.8), ("Mat_Team_Flag", (0.20, 0.55, 0.95), 0.8),
    ("Mat_Metal_Bronze", (0.80, 0.55, 0.22), 0.35), ("Mat_Black_Iron", (0.11, 0.11, 0.13), 0.4),
    ("Mat_Foliage", (0.30, 0.66, 0.26), 0.8), ("Mat_Fruit", (1.00, 0.55, 0.10), 0.5),
    ("Mat_Glass", (0.55, 0.85, 0.98), 0.1), ("Mat_Eye_White", (1, 1, 1), 0.2),
    ("Mat_Eye_Black", (0.05, 0.05, 0.06), 0.2), ("Mat_Rope", (0.78, 0.66, 0.44), 0.9),
    ("Mat_Cabin", (0.98, 0.56, 0.24), 0.6), ("Mat_Figurehead", (0.36, 0.70, 0.95), 0.4),
]
(WOOD, TRIM, DECK, WATERLINE, BOTTOM, SAIL, STRIPE, FLAG, BRONZE, IRON, FOLIAGE, FRUIT,
 GLASS, EYEW, EYEB, ROPE, CABIN, FIGURE) = range(len(MAT_DEF))


def make_materials(ten, p):
    out = []
    for name, rgb, rough in MAT_DEF:
        if name == "Mat_Cabin": name, rgb = "Mat_Cabin_" + ten, p["cabin"]
        if name == "Mat_Figurehead": name, rgb = "Mat_Figurehead_" + ten, p["linhMau"]
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        lin = tuple(c ** 2.2 for c in rgb)  # màu khai báo theo sRGB → tuyến tính cho Blender
        b.inputs["Base Color"].default_value = (*lin, 1)
        b.inputs["Roughness"].default_value = rough
        b.inputs["Metallic"].default_value = 0.8 if name in ("Mat_Metal_Bronze",) else 0.0
        m.diffuse_color = (*rgb, 1)
        m.use_backface_culling = False
        out.append(m)
    return out


# ───────────────────────────── hàm dựng hình cơ bản (bmesh)
def _mi(verts, mi):
    for f in {f for v in verts for f in v.link_faces}: f.material_index = mi


def box(bm, c, s, mi, rz=0.0):
    r = bmesh.ops.create_cube(bm, size=1)
    m = Matrix.Translation(c) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Diagonal((*s, 1))
    bmesh.ops.transform(bm, matrix=m, verts=r["verts"])
    _mi(r["verts"], mi)


def rod(bm, a, b, r, mi, seg=6, r2=None):
    """Hình trụ (hoặc nón cụt) nối hai điểm a→b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    res = bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length)
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    m = Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=m, verts=res["verts"])
    _mi(res["verts"], mi)


def ball(bm, c, r, mi, s=(1, 1, 1), seg=12):
    res = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=r)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*s, 1)), verts=res["verts"])
    _mi(res["verts"], mi)


def disc(bm, c, r, normal, mi, seg=16, depth=0.05):
    rod(bm, Vector(c) - Vector(normal) * depth / 2, Vector(c) + Vector(normal) * depth / 2, r, mi, seg)


def spiral(bm, c, axis_x, r0, mi, thick, turns=1.6, seg=18):
    """Hoa văn xoắn trắng (cuộn sóng) nằm trong mặt phẳng YZ, nhìn từ mạn tàu."""
    pts = []
    for i in range(seg + 1):
        u = i / seg
        a = u * turns * 2 * math.pi
        r = r0 * (1 - u * 0.786)
        pts.append(Vector((c[0], c[1] + math.cos(a) * r, c[2] + math.sin(a) * r)))
    for p0, p1 in zip(pts, pts[1:]):
        rod(bm, p0, p1, thick, mi, seg=6)
    ball(bm, pts[-1], thick * 1.6, mi, seg=8)


def obj_from(name, bm, mats, parent, coll):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    # UV chiếu hộp theo pháp tuyến mặt, mỗi ô texture (gỗ, ván, vải) phủ 2,618 m → mật độ đều trên mọi tàu
    TILE = PHI * PHI
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for lp in f.loops:
            c = lp.vert.co
            u, v = (c.y, c.z) if ax == 0 else (c.x, c.z) if ax == 1 else (c.x, c.y)
            lp[uv].uv = (u / TILE, v / TILE)
    bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    coll.objects.link(o)
    o.parent = parent
    for f in me.polygons: f.use_smooth = True
    return o


def empty(name, loc, parent, coll, size=0.5):
    e = bpy.data.objects.new(name, None)
    e.empty_display_size = size
    coll.objects.link(e)
    e.parent = parent
    e.location = loc
    return e


# ───────────────────────────── đường cong thân tàu
def half_width(t, B):
    if t < 0.382: return B / 2 * math.sin(math.pi / 2 * t / 0.382) ** 0.618
    if t > 0.786: return B / 2 * (1 - ((t - 0.786) / 0.214) ** 2 * 0.382)
    return B / 2


def sheer(t, fb):
    s = fb
    if t < 0.236: s += fb * 0.618 * (1 - t / 0.236) ** 1.5
    if t > 0.764: s += fb * 0.382 * ((t - 0.764) / 0.236) ** 1.5
    return s


def hull(bm, L, B, fb, dr, rail):
    """Thân caravel: 27 mặt cắt, mỗi nửa 11 điểm; dải vật liệu: lan can trắng, sọc trắng,
    gỗ nâu, mớn nước đen, đáy gỗ sẫm; boong ván sáng."""
    N = 26
    rings = []
    for i in range(N + 1):
        t = i / N
        y = -L / 2 + t * L
        w = max(half_width(t, B), 0.05)
        sh = sheer(t, fb)
        kl = -dr * (0.618 + 0.382 * min(1, t / 0.146))
        side = [(w * 0.9, sh), (w * 0.9, sh + rail), (w * 1.02, sh + rail), (w * 1.02, sh - fb * 0.06),
                (w * 1.0, sh - fb * 0.2), (w * 1.03, fb * 0.45), (w * 0.99, fb * 0.1), (w * 0.97, -fb * 0.12),
                (w * 0.78, kl * 0.62), (w * 0.38, kl), (0, kl * 1.05)]
        prof = [(-x, z) for x, z in side] + [(x, z) for x, z in reversed(side[:-1])]
        rings.append([bm.verts.new((x, y, z)) for x, z in prof])
    band = [TRIM, TRIM, TRIM, TRIM, WOOD, WOOD, WATERLINE, BOTTOM, BOTTOM, BOTTOM]
    n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for k in range(n - 1):
            f = bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
            j = k if k < 10 else n - 2 - k
            f.material_index = band[j]
        f = bm.faces.new((a[n - 1], a[0], b[0], b[n - 1]))
        f.material_index = DECK
    bm.faces.new(rings[0]).material_index = WOOD
    bm.faces.new(list(reversed(rings[-1]))).material_index = WOOD
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)


def sail_square(bm, cx, cy, z0, w, h, billow, emblem):
    """Buồm vuông căng gió về phía mũi (-Y); có biểu tượng mặt trời của game (vật liệu đội)."""
    cols, rows = 8, 6
    g = [[bm.verts.new((cx + (c / cols - 0.5) * w,
                        cy - billow * math.sin(math.pi * c / cols) * math.sin(math.pi * (0.12 + 0.76 * r / rows)),
                        z0 + r / rows * h)) for c in range(cols + 1)] for r in range(rows + 1)]
    for r in range(rows):
        for c in range(cols):
            bm.faces.new((g[r][c], g[r][c + 1], g[r + 1][c + 1], g[r + 1][c])).material_index = SAIL
    if emblem:
        rr = min(w, h) * 0.2
        zc = z0 + h * 0.52
        yc = cy - billow * 0.97 - 0.03
        disc(bm, (cx, yc, zc), rr, (0, 1, 0), FLAG, seg=20, depth=0.04)
        for k in range(10):
            a = k * math.pi / 5
            box(bm, (cx + math.cos(a) * rr * 1.5, yc, zc + math.sin(a) * rr * 1.5), (rr * 0.32, 0.04, rr * 0.32), FLAG, rz=0)
        disc(bm, (cx, yc - 0.03, zc), rr * 0.6, (0, 1, 0), SAIL, seg=16, depth=0.04)


def sail_lateen(bm, mast, top, boomEnd, foot, stripes=8):
    """Buồm tam giác (cột sau) chia sọc: màu đội xen trắng."""
    top, boomEnd, foot = Vector(top), Vector(boomEnd), Vector(foot)
    for k in range(stripes):
        u0, u1 = k / stripes, (k + 1) / stripes
        a0, a1 = top.lerp(boomEnd, u0), top.lerp(boomEnd, u1)
        b0, b1 = top.lerp(foot, u0), top.lerp(foot, u1)
        bulge = Vector((0, -0.6, 0)) * math.sin(math.pi * (u0 + u1) / 2)
        vs = [bm.verts.new(p) for p in (a0, a1, b1 + bulge, b0 + bulge)]
        bm.faces.new(vs).material_index = STRIPE if k % 2 == 0 else SAIL


# ───────────────────────────── tượng mũi (thú riêng của game)
def figurehead(bm, kind, B, y0, z0):
    r = B * 0.22
    hy, hz = y0 - r * 1.1, z0 + r * 0.9
    if kind == "caheo":
        ball(bm, (0, hy, hz), r, FIGURE, (1, 1.3, 1))
        rod(bm, (0, hy - r * 1.0, hz - r * 0.15), (0, hy - r * 1.9, hz - r * 0.25), r * 0.36, FIGURE, seg=10, r2=r * 0.22)
        box(bm, (0, hy + r * 0.25, hz + r * 1.0), (r * 0.16, r * 0.7, r * 0.6), FIGURE)
    elif kind == "cavoi":
        ball(bm, (0, hy, hz), r * 1.15, FIGURE, (1.05, 1.2, 0.92))
        rod(bm, (0, hy + r * 0.2, hz + r * 1.0), (0, hy + r * 0.2, hz + r * 1.6), r * 0.08, TRIM)
        ball(bm, (0, hy + r * 0.2, hz + r * 1.75), r * 0.26, GLASS)
    else:  # rùa
        ball(bm, (0, hy - r * 0.2, hz), r * 0.9, FIGURE, (1, 1.25, 0.95))
    for s in (-1, 1):
        ex, ey, ez = s * r * 0.55, hy - r * 0.78, hz + r * 0.32
        ball(bm, (ex, ey, ez), r * 0.3, EYEW, seg=10)
        ball(bm, (ex * 1.05, ey - r * 0.22, ez + r * 0.04), r * 0.15, EYEB, seg=8)
    # ghế ngồi nhỏ trên đầu tượng
    box(bm, (0, hy + r * 0.1, hz + r * 1.05), (r * 0.9, r * 0.7, r * 0.12), WOOD)
    return hy, hz, r


# ───────────────────────────── dựng một tàu
def build(ten, p):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    coll = bpy.data.collections.new(ten + "_Ship")
    sc.collection.children.link(coll)
    M = make_materials(ten, p)

    L = p["L"]; B = L / PHI ** 2.4; fb = L / PHI ** 4.5; dr = fb * 0.618; rail = fb * 0.236
    Y = lambda t: -L / 2 + t * L
    root = bpy.data.objects.new(ten + "_Root", None)
    coll.objects.link(root)

    # thân
    bm = bmesh.new(); hull(bm, L, B, fb, dr, rail)
    # chấn song lan can (trên mép mạn), bỏ đoạn tầng đuôi
    for i in range(1, 25):
        t = i / 26
        if t > 0.72: break
        w = half_width(t, B); z = sheer(t, fb)
        for s in (-1, 1):
            rod(bm, (s * w * 0.96, Y(t), z), (s * w * 0.96, Y(t), z + rail * 2.2), L * 0.0042, TRIM, seg=5)
    # lan can trên (tay vịn) cao hơn mạn
    for i in range(0, 19):
        t0, t1 = i / 26, (i + 1) / 26
        for s in (-1, 1):
            rod(bm, (s * half_width(t0, B) * 0.96, Y(t0), sheer(t0, fb) + rail * 2.2),
                (s * half_width(t1, B) * 0.96, Y(t1), sheer(t1, fb) + rail * 2.2), L * 0.0065, TRIM, seg=6)
    obj_from(ten + "_Hull", bm, M, root, coll)

    # hoa văn xoắn và cung trắng ở mũi
    bm = bmesh.new()
    for s in (-1, 1):
        for t in (0.17, 0.70):
            w = half_width(t, B) * 1.03
            spiral(bm, (s * w, Y(t), sheer(t, fb) + rail * 2.4), s, fb * 0.36, TRIM, L * 0.006)
    zb = sheer(0, fb)
    hy, hz, hr = figurehead_pos = (Y(0) - B * 0.22 * 1.1, zb + B * 0.22 * 0.9, B * 0.22)
    # cung trắng từ mũi vòng lên cổ tượng (hai bên)
    for s in (-1, 1):
        pts = []
        for i in range(9):
            u = i / 8
            pts.append(Vector((s * half_width(0.06 + 0.14 * (1 - u), B) * 1.05 * (1 - u * 0.7),
                               Y(0.06 + 0.14 * (1 - u)) - u * B * 0.12,
                               fb * 0.25 + (hz - fb * 0.25) * math.sin(u * math.pi / 2))))
        for a, b in zip(pts, pts[1:]): rod(bm, a, b, L * 0.012, TRIM, seg=6)
    obj_from(ten + "_Trim", bm, M, root, coll)

    bm = bmesh.new(); figurehead(bm, p["linh"], B, Y(0), zb)
    obj_from(ten + "_Figurehead", bm, M, root, coll)

    # tầng đuôi + cầu thang
    bm = bmesh.new()
    t0, t1 = 0.74, 0.95
    zt = sheer(0.85, fb) + fb * 0.618
    wst = half_width(0.95, B) * 1.9
    box(bm, (0, (Y(t0) + Y(t1)) / 2, (fb + zt) / 2), (wst, Y(t1) - Y(t0), zt - fb), WOOD)
    box(bm, (0, (Y(t0) + Y(t1)) / 2, zt + 0.02), (wst * 1.02, Y(t1) - Y(t0), 0.08), DECK)
    for i in range(9):
        u = i / 8
        for s in (-1, 1):
            x = s * wst / 2
            rod(bm, (x, Y(t0) + u * (Y(t1) - Y(t0)), zt), (x, Y(t0) + u * (Y(t1) - Y(t0)), zt + rail * 2.2), L * 0.004, TRIM, seg=5)
        rod(bm, (-wst / 2 + u * wst, Y(t1), zt), (-wst / 2 + u * wst, Y(t1), zt + rail * 2.2), L * 0.004, TRIM, seg=5)
    for s in (-1, 1):
        rod(bm, (s * wst / 2, Y(t0), zt + rail * 2.2), (s * wst / 2, Y(t1), zt + rail * 2.2), L * 0.006, TRIM)
    rod(bm, (-wst / 2, Y(t1), zt + rail * 2.2), (wst / 2, Y(t1), zt + rail * 2.2), L * 0.006, TRIM)
    # cầu thang hai bên ca-bin
    for s in (-1, 1):
        x = s * B * 0.34
        n = 6
        for k in range(n):
            u = (k + 0.5) / n
            box(bm, (x, Y(t0) - (1 - u) * L * 0.12, fb + u * (zt - fb)), (B * 0.12, L * 0.12 / n, 0.08), DECK)
        rod(bm, (x + s * B * 0.065, Y(t0) - L * 0.12, fb + rail * 2), (x + s * B * 0.065, Y(t0), zt + rail * 2), L * 0.004, TRIM)
    obj_from(ten + "_Sterncastle", bm, M, root, coll)

    # ca-bin trước tầng đuôi, mái có bồn cây quýt
    bm = bmesh.new()
    cy0, cy1 = Y(0.58), Y(t0)
    cw = B * 0.5; ch = zt - fb
    box(bm, (0, (cy0 + cy1) / 2, fb + ch / 2), (cw, cy1 - cy0, ch), CABIN)
    for k in range(2):
        for s in (-1, 1):
            disc(bm, (s * cw / 2, cy0 + (k + 0.5) * (cy1 - cy0) / 2, fb + ch * 0.55), ch * 0.18, (1, 0, 0), GLASS, seg=12, depth=0.1)
            rod(bm, (s * (cw / 2 + 0.03), cy0 + (k + 0.5) * (cy1 - cy0) / 2, fb + ch * 0.55 - ch * 0.2),
                (s * (cw / 2 + 0.03), cy0 + (k + 0.5) * (cy1 - cy0) / 2, fb + ch * 0.55 + ch * 0.2), 0.02, BRONZE, seg=4)
    box(bm, (0, cy0 - 0.02, fb + ch * 0.4), (cw * 0.3, 0.06, ch * 0.7), WOOD)   # cửa
    box(bm, (0, (cy0 + cy1) / 2, zt + ch * 0.18), (cw * 0.9, (cy1 - cy0) * 0.9, ch * 0.36), WOOD)   # bồn cây
    obj_from(ten + "_Cabin", bm, M, root, coll)

    bm = bmesh.new()
    for k, s in enumerate((-1, 1)):
        c = Vector((s * cw * 0.22, (cy0 + cy1) / 2 + s * (cy1 - cy0) * 0.12, zt + ch * 0.36 + B * 0.1))
        ball(bm, c, B * 0.13, FOLIAGE, seg=10)
        for j in range(7):
            a = j * 2.4 + k
            ball(bm, c + Vector((math.cos(a) * B * 0.12, math.sin(a) * B * 0.12, (j % 3 - 1) * B * 0.05)), B * 0.022, FRUIT, seg=6)
    obj_from(ten + "_Foliage", bm, M, root, coll)

    # nắp hầm lưới gỗ
    bm = bmesh.new()
    hy0 = Y(p["masts"][0] - 0.07) if len(p["masts"]) else Y(0.35)
    box(bm, (0, hy0, fb + 0.06), (B * 0.24, B * 0.24, 0.12), WOOD)
    for k in range(5):
        u = (k - 2) / 5 * B * 0.22
        box(bm, (u, hy0, fb + 0.13), (B * 0.02, B * 0.22, 0.04), BOTTOM)
        box(bm, (0, hy0 + u, fb + 0.13), (B * 0.22, B * 0.02, 0.04), BOTTOM)
    obj_from(ten + "_Hatch", bm, M, root, coll)

    # bánh lái
    bm = bmesh.new()
    wy, wz, wr = Y(0.81), zt + fb * 0.5, fb * 0.32
    rod(bm, (0, wy + 0.3, zt), (0, wy + 0.3, wz), fb * 0.06, WOOD)
    for k in range(12):
        a0, a1 = k * math.pi / 6, (k + 1) * math.pi / 6
        rod(bm, (math.cos(a0) * wr, wy, wz + math.sin(a0) * wr), (math.cos(a1) * wr, wy, wz + math.sin(a1) * wr), wr * 0.07, WOOD, seg=5)
        if k % 2 == 0:
            rod(bm, (0, wy, wz), (math.cos(a0) * wr * 1.3, wy, wz + math.sin(a0) * wr * 1.3), wr * 0.05, WOOD, seg=5)
    disc(bm, (0, wy, wz), wr * 0.16, (0, 1, 0), BRONZE, seg=10, depth=0.12)
    obj_from(ten + "_SteeringWheel", bm, M, root, coll)

    # mỏ neo + xích (mạn trái mũi)
    bm = bmesh.new()
    ax, ay, az = half_width(0.14, B) * 1.06, Y(0.14), fb * 0.45
    rod(bm, (ax, ay, az + fb * 0.5), (ax, ay, az - fb * 0.3), fb * 0.05, IRON)
    rod(bm, (ax, ay - fb * 0.32, az - fb * 0.12), (ax, ay, az - fb * 0.32), fb * 0.04, IRON)
    rod(bm, (ax, ay + fb * 0.32, az - fb * 0.12), (ax, ay, az - fb * 0.32), fb * 0.04, IRON)
    rod(bm, (ax, ay - fb * 0.2, az + fb * 0.38), (ax, ay + fb * 0.2, az + fb * 0.38), fb * 0.03, IRON)
    for k in range(7):
        u0, u1 = k / 7, (k + 1) / 7
        p0 = Vector((ax, ay, az + fb * 0.5)).lerp(Vector((ax * 0.98, Y(0.06), fb * 0.55)), u0) - Vector((0, 0, math.sin(u0 * math.pi) * fb * 0.3))
        p1 = Vector((ax, ay, az + fb * 0.5)).lerp(Vector((ax * 0.98, Y(0.06), fb * 0.55)), u1) - Vector((0, 0, math.sin(u1 * math.pi) * fb * 0.3))
        rod(bm, p0, p1, fb * 0.025, IRON, seg=4)
    obj_from(ten + "_Anchor", bm, M, root, coll)

    # cột buồm chính + buồm vuông + chòi canh + cờ + dây chão
    H = L * 0.68
    flag_pos = None
    for j, tm in enumerate(p["masts"]):
        y = Y(tm); z0 = fb
        cao = H * (1.0 if j == 0 else 0.86)
        bm = bmesh.new()
        rod(bm, (0, y, z0), (0, y, z0 + cao), L * 0.012, WOOD, seg=10, r2=L * 0.008)
        for k in range(3):
            disc(bm, (0, y, z0 + cao * (0.1 + 0.12 * k)), L * 0.014, (0, 0, 1), IRON, seg=10, depth=0.12)
        w = B * 1.3
        for (a, hh, wk) in ((0.2, 0.46, 1.0), (0.7, 0.2, 0.68)):
            zs = z0 + cao * a
            rod(bm, (-w * wk * 0.56, y - 0.25, zs + cao * hh), (w * wk * 0.56, y - 0.25, zs + cao * hh), L * 0.007, WOOD)
        obj_from(f"{ten}_Mast_Main_{j}", bm, M, root, coll)
        bm = bmesh.new()
        sail_square(bm, 0, y - 0.3, z0 + cao * 0.2, w, cao * 0.46, B * 0.2, emblem=True)
        sail_square(bm, 0, y - 0.3, z0 + cao * 0.7, w * 0.68, cao * 0.2, B * 0.12, emblem=False)
        obj_from(f"{ten}_Sail_Main_{j}", bm, M, root, coll)
        if j == 0:
            bm = bmesh.new()
            rod(bm, (0, y, z0 + cao * 0.9), (0, y, z0 + cao * 0.96), L * 0.04, WOOD, seg=12, r2=L * 0.048)
            obj_from(ten + "_CrowNest", bm, M, root, coll)
            flag_pos = Vector((L * 0.035, y, z0 + cao + fb * 0.3))
            bm = bmesh.new()
            for k in range(4):  # cờ vẫy
                x0, x1 = k * L * 0.018, (k + 1) * L * 0.018
                vs = [bm.verts.new((x0, y + math.sin(k) * 0.15, z0 + cao - fb * 0.1)), bm.verts.new((x1, y + math.sin(k + 1) * 0.15, z0 + cao - fb * 0.1)),
                      bm.verts.new((x1, y + math.sin(k + 1) * 0.15, z0 + cao + fb * 0.6)), bm.verts.new((x0, y + math.sin(k) * 0.15, z0 + cao + fb * 0.6))]
                bm.faces.new(vs).material_index = FLAG
            obj_from(ten + "_Flag", bm, M, root, coll)
        # dây chão: đỉnh cột → mép mạn
        bm = bmesh.new()
        top = Vector((0, y, z0 + cao * 0.9))
        for s in (-1, 1):
            for dy in (-0.08, 0.0, 0.08):
                t = tm + dy
                rod(bm, top, (s * half_width(t, B) * 0.96, Y(t), sheer(t, fb) + rail * 2.2), L * 0.0022, ROPE, seg=4)
        obj_from(f"{ten}_Rigging_{j}", bm, M, root, coll)
    # dây mũi
    bm = bmesh.new()
    rod(bm, (0, Y(0.0) - B * 0.1, sheer(0, fb) + rail * 2), (0, Y(p["masts"][0]), fb + H * 0.88), L * 0.003, ROPE, seg=4)
    obj_from(ten + "_Rigging_Bow", bm, M, root, coll)

    # cột sau + buồm tam giác sọc
    bm = bmesh.new()
    ym = Y(p["mizzen"]); zm = zt; hm = H * 0.62
    rod(bm, (0, ym, zm), (0, ym, zm + hm), L * 0.009, WOOD, seg=8)
    top, foot, boomEnd = (0, ym - 0.2, zm + hm * 0.98), (0, ym - 0.2, zm + hm * 0.16), (B * 0.5, ym - L * 0.2, zm + hm * 0.55)
    rod(bm, top, boomEnd, L * 0.006, WOOD)
    obj_from(ten + "_Mast_Mizzen", bm, M, root, coll)
    bm = bmesh.new(); sail_lateen(bm, None, top, boomEnd, foot)
    obj_from(ten + "_Sail_Mizzen", bm, M, root, coll)

    # ───── pháo (bệ xoay + nòng ngóc + đầu nòng) và socket
    co = L / 22
    mounts = []   # (tên, vị trí bệ, yaw nghỉ độ, socket)
    if p["muiPhao"]:
        t = 0.1; mounts.append(((0, Y(t) + co * 0.4, sheer(t, fb)), 0.0, "socket_cannon_bow"))
    for k, t in enumerate(p["pho"], 1):
        w = half_width(t, B)
        mounts.append(((w * 0.9 - co * 1.0, Y(t), sheer(t, fb)), 90.0, f"socket_cannon_port_{k}"))
        mounts.append(((-(w * 0.9 - co * 1.0), Y(t), sheer(t, fb)), -90.0, f"socket_cannon_starboard_{k}"))
    if p["duoiPhao"]:
        mounts.append(((0, Y(0.92), zt), 180.0, "socket_cannon_stern"))
    dai = 1.9 * co * PHI ** 0.5
    for i, (pos, yaw, sock) in enumerate(mounts):
        bmT = bmesh.new()
        box(bmT, (0, 0, 0.22 * co), (1.0 * co, 1.3 * co, 0.36 * co), WOOD)                 # xe pháo
        for sx in (-1, 1):
            for sy in (-1, 1):
                disc(bmT, (sx * 0.55 * co, sy * 0.42 * co, 0.18 * co), 0.2 * co, (1, 0, 0), BRONZE, seg=10, depth=0.1 * co)
        cann = obj_from(f"Cannon_{i}", bmT, M, root, coll)
        cann.location = pos
        cann.rotation_euler = (0, 0, math.radians(yaw))   # nòng mặc định chỉ về -Y; yaw quay sang mạn
        bmN = bmesh.new()
        rod(bmN, (0, 0.35 * co, 0), (0, -dai + 0.35 * co, 0), 0.2 * co, IRON, seg=12, r2=0.15 * co)
        rod(bmN, (0, -dai + 0.45 * co, 0), (0, -dai + 0.25 * co, 0), 0.21 * co, BRONZE, seg=12)
        ball(bmN, (0, 0.38 * co, 0), 0.2 * co, IRON, seg=10)
        barrel = obj_from(f"Cannon_{i}_Barrel", bmN, M, cann, coll)
        barrel.location = (0, 0, 0.55 * co)
        muz = empty(f"Cannon_{i}_Muzzle", (0, -dai + 0.3 * co, 0), barrel, coll, 0.2)
        bpy.context.view_layer.update()
        s = empty(sock, muz.matrix_world.translation, root, coll, 0.3)
        # lỗ pháo tối trên mạn cho pháo hai bên
        if abs(yaw) == 90:
            bmP = bmesh.new()
            sx = 1 if yaw > 0 else -1
            box(bmP, (sx * half_width((pos[1] + L / 2) / L, B) * 1.0, pos[1], pos[2] + 0.55 * co), (0.12, co * 0.7, co * 0.6), IRON)
            obj_from(f"{ten}_GunPort_{i}", bmP, M, root, coll)

    empty("socket_camera_follow", (0, Y(0.9), zt + L * 0.3), root, coll)
    empty("socket_mast_flag", flag_pos, root, coll)
    empty("socket_wake_particles", (0, Y(1.0), 0), root, coll)

    # thống kê tam giác
    bpy.context.view_layer.update()
    tris = sum(sum(len(pg.vertices) - 2 for pg in o.data.polygons) for o in coll.objects if o.type == "MESH")

    # .blend giữ bản tách từng bộ phận (để sửa); FBX cho game gộp mọi phần đứng yên thành 1 lưới
    # → mỗi tàu chỉ còn ~1 khối thân + các khẩu pháo (giảm draw call ~4 lần, quan trọng cho điện thoại)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f"Tau_{ten}.blend"))
    tinh = [o for o in coll.objects if o.type == "MESH" and o.parent == root and not o.name.startswith("Cannon_")]
    bpy.ops.object.select_all(action="DESELECT")
    for o in tinh: o.select_set(True)
    than = next(o for o in tinh if o.name == ten + "_Hull")
    bpy.context.view_layer.objects.active = than
    bpy.ops.object.join()
    than.name = ten + "_Body"
    bpy.context.view_layer.update()
    fbx = os.path.join(OUT, f"Tau_{ten}.fbx")
    bpy.ops.export_scene.fbx(filepath=fbx, use_selection=False, apply_scale_options="FBX_SCALE_ALL",
                             bake_space_transform=True, object_types={"EMPTY", "MESH"},
                             mesh_smooth_type="FACE", add_leaf_bones=False, bake_anim=False)

    # ảnh xem trước 3/4 trên nền trời
    try: sc.render.engine = "BLENDER_EEVEE_NEXT"
    except TypeError: sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 1024, 1024
    sc.view_settings.view_transform = "Standard"
    wld = bpy.data.worlds.new("w"); sc.world = wld
    try:
        wld.use_nodes = True
        bg = wld.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.62, 0.82, 0.95, 1); bg.inputs[1].default_value = 1.0
    except Exception: pass
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sun.data.energy = 3.6
    sun.rotation_euler = (0.75, 0.15, -0.7); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"; cam.data.ortho_scale = L * 1.2
    ctr = Vector((0, 0, L * 0.3)); d = Vector((-0.8, -0.62, 0.42)).normalized()
    cam.location = ctr + d * L * 3
    cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(OUT, f"xem_{ten}.png")
    bpy.ops.render.render(write_still=True)
    print("TAU", ten, "L", L, "B", round(B, 2), "fb", round(fb, 2), "tris", tris, "phao", len(mounts), "->", fbx)


for k, v in LOP.items():
    build(k, v)
