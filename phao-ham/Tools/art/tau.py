"""Tàu buồm hoạt hình cho game hải chiến 3v3 "Pháo Hạm" — thiết kế RIÊNG của game (không chép tàu,
tượng mũi, cờ hay biểu tượng của tác phẩm nào). Phong cách cổ tích tươi sáng, khối mềm.
Dựng bằng mã, mỗi tàu ≤ 18 nghìn tam giác, xuất FBX cho Unity. Mọi số theo φ = 1.61803.

    blender -b --python tau.py -- <thu_muc_ra> [thu_muc_anh_xem]
    (TAU_CHON=KhuTruc để chỉ dựng 1 tàu khi thử)

Cấu trúc mỗi tàu (collection "<Ten>_Ship"):
  <Ten>_Root (rỗng, gốc (0,0,0) = mặt nước, tâm tàu)
    <Ten>_Body          MỌI phần đứng yên gộp thành 1 lưới (trong .blend vẫn tách từng bộ phận để sửa):
                        thân ván chồng mí + đinh tán + nẹp màu đội, lan can tiện, cửa pháo nắp bản lề,
                        tượng mũi (cá heo / cá voi / rùa), cột mũi + buồm tam giác, tầng đuôi + cửa sổ đuôi,
                        đèn lồng, bánh lái, bánh lái nước, mỏ neo + xích, ca-bin, thùng gỗ, cuộn dây,
                        cột + buồm vuông có đường may, dây chằng + thang dây + ròng rọc, cờ đuôi nheo.
    Cannon_<i>          bệ pháo (xoay quanh trục đứng); con: Cannon_<i>_Barrel (ngóc), cháu: Cannon_<i>_Muzzle
    socket_cannon_port_<k>, socket_cannon_starboard_<k>, socket_cannon_bow, socket_camera_follow,
    socket_mast_flag, socket_wake_particles
Mũi tàu hướng -Y (Blender) = +Z (Unity). Mạn trái (port) = +X, mạn phải (starboard) = -X.
Vật liệu "Mat_Team_*" được Unity tô màu đội khi chạy (nẹp mạn, cờ, cờ đuôi nheo, sọc buồm).
"""
import bpy, bmesh, sys, os, math
from mathutils import Vector, Matrix

PHI = 1.61803
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = ARGS[0] if ARGS else "."
XEM = ARGS[1] if len(ARGS) > 1 else OUT
os.makedirs(OUT, exist_ok=True); os.makedirs(XEM, exist_ok=True)

# ───────────────────────────── cấu hình 3 lớp tàu (t = 0 mũi … 1 đuôi)
# tang: số tầng buồm vuông mỗi cột · jib: số buồm tam giác ở cột mũi · tangDuoi: số tầng đuôi
# den: số đèn lồng đuôi · cuaSo: số cửa sổ đuôi · cam: số căm bánh lái · neo: số mỏ neo
# thung/hop/cuon: số thùng gỗ, hòm hàng, cuộn dây trên boong
LOP = {
    "KhuTruc": dict(L=26, linh="caheo", masts=[0.42], mizzen=0.84,
                    pho=[0.30, 0.52], muiPhao=True, duoiPhao=False,
                    cabin=(0.98, 0.56, 0.24), linhMau=(0.36, 0.70, 0.95),
                    tang=2, jib=1, tangDuoi=1, den=1, cuaSo=3, cam=8, neo=1, thung=2, hop=1, cuon=1),
    "TuanDuong": dict(L=42, linh="cavoi", masts=[0.33, 0.50], mizzen=0.86,
                      pho=[0.25, 0.41, 0.57], muiPhao=True, duoiPhao=False,
                      cabin=(0.95, 0.46, 0.36), linhMau=(0.98, 0.64, 0.72),
                      tang=3, jib=2, tangDuoi=1, den=2, cuaSo=4, cam=10, neo=1, thung=3, hop=2, cuon=2),
    "ThietGiap": dict(L=68, linh="rua", masts=[0.27, 0.46], mizzen=0.87,
                      pho=[0.20, 0.32, 0.44, 0.58], muiPhao=True, duoiPhao=False,  # pháo đuôi xoay 180° bị FBX đổi thành lật trục → bỏ
                      cabin=(0.92, 0.68, 0.22), linhMau=(0.42, 0.78, 0.38),
                      tang=3, jib=2, tangDuoi=2, den=3, cuaSo=5, cam=12, neo=2, thung=4, hop=3, cuon=2),
}

# ───────────────────────────── vật liệu (Principled; màu chính là thứ đi theo FBX sang Unity)
# Giữ đúng tên cũ — Unity (Editor/XayDung.cs, VLTau) ánh xạ theo tên.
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
# FRUIT (cam) giờ dùng cho ánh đèn lồng + hoa trong bồn; FOLIAGE cho lá bồn hoa.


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


def _perp(d):
    d = Vector(d).normalized()
    a = Vector((1, 0, 0)) if abs(d.x) < 0.9 else Vector((0, 1, 0))
    u = d.cross(a).normalized()
    return u, d.cross(u).normalized()


def box(bm, c, s, mi, rz=0.0, rot=None):
    r = bmesh.ops.create_cube(bm, size=1)
    R = rot.to_4x4() if rot is not None else Matrix.Rotation(rz, 4, "Z")
    m = Matrix.Translation(c) @ R @ Matrix.Diagonal((*s, 1))
    bmesh.ops.transform(bm, matrix=m, verts=r["verts"])
    _mi(r["verts"], mi)


def rod(bm, a, b, r, mi, seg=6, r2=None, cap=True):
    """Hình trụ (hoặc nón cụt) nối hai điểm a→b. cap=False bỏ hai nắp (dây, tay vịn nối liền → đỡ tam giác)."""
    a, b = Vector(a), Vector(b)
    d = b - a
    if d.length < 1e-5: return
    res = bmesh.ops.create_cone(bm, cap_ends=cap, cap_tris=False, segments=seg, radius1=r,
                                radius2=r if r2 is None else r2, depth=d.length)
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    m = Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=m, verts=res["verts"])
    _mi(res["verts"], mi)


def path(bm, pts, r, mi, seg=4):
    """Dây/nẹp liền theo một đường gấp khúc (không nắp giữa các đoạn)."""
    for a, b in zip(pts, pts[1:]): rod(bm, a, b, r, mi, seg=seg, cap=False)


def ball(bm, c, r, mi, s=(1, 1, 1), seg=12, rot=None):
    res = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(4, seg // 2), radius=r)
    R = rot.to_4x4() if rot is not None else Matrix()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ R @ Matrix.Diagonal((*s, 1)), verts=res["verts"])
    _mi(res["verts"], mi)


def disc(bm, c, r, normal, mi, seg=16, depth=0.05):
    rod(bm, Vector(c) - Vector(normal) * depth / 2, Vector(c) + Vector(normal) * depth / 2, r, mi, seg)


def lathe(bm, base, d, prof, mi, seg=8, mats=None, cap0=True, cap1=True):
    """Khối tiện quanh trục d: prof = [(bán kính, độ cao dọc trục)], mats = vật liệu từng dải."""
    base = Vector(base); d = Vector(d).normalized(); u, v = _perp(d)
    rings = []
    for r, h in prof:
        c = base + d * h
        if r < 1e-6: rings.append([bm.verts.new(c)])
        else: rings.append([bm.verts.new(c + (u * math.cos(2 * math.pi * k / seg) + v * math.sin(2 * math.pi * k / seg)) * r) for k in range(seg)])
    for i, (a, b) in enumerate(zip(rings, rings[1:])):
        m = mats[i] if mats else mi
        for k in range(seg):
            k1 = (k + 1) % seg
            if len(a) == 1 and len(b) == 1: continue
            if len(a) == 1: f = bm.faces.new((a[0], b[k1], b[k]))
            elif len(b) == 1: f = bm.faces.new((a[k], a[k1], b[0]))
            else: f = bm.faces.new((a[k], a[k1], b[k1], b[k]))
            f.material_index = m
    if cap0 and len(rings[0]) > 2: bm.faces.new(list(reversed(rings[0]))).material_index = mats[0] if mats else mi
    if cap1 and len(rings[-1]) > 2: bm.faces.new(rings[-1]).material_index = mats[-1] if mats else mi


def torus(bm, c, n, R, r, mi, segM=12, segm=4, sx=1.0, sy=1.0):
    """Vòng xuyến (cuộn dây, vành bánh lái, mắt xích) nằm trong mặt phẳng vuông góc n; sx/sy kéo dẹt."""
    c = Vector(c); n = Vector(n).normalized(); u, v = _perp(n)
    rings = []
    for i in range(segM):
        a = 2 * math.pi * i / segM
        dirv = u * math.cos(a) * sx + v * math.sin(a) * sy
        cc = c + dirv * R
        dn = dirv.normalized()
        rings.append([bm.verts.new(cc + (dn * math.cos(2 * math.pi * k / segm) + n * math.sin(2 * math.pi * k / segm)) * r) for k in range(segm)])
    for i in range(segM):
        a, b = rings[i], rings[(i + 1) % segM]
        for k in range(segm):
            k1 = (k + 1) % segm
            bm.faces.new((a[k], b[k], b[k1], a[k1])).material_index = mi


def slab(bm, pts, thick, mi):
    """Tấm phẳng có độ dày theo đa giác lồi pts (vây, chân chèo, lưỡi neo)."""
    pts = [Vector(p) for p in pts]
    n = (pts[1] - pts[0]).cross(pts[2] - pts[0]).normalized() * thick / 2
    top = [bm.verts.new(p + n) for p in pts]
    bot = [bm.verts.new(p - n) for p in pts]
    bm.faces.new(top).material_index = mi
    bm.faces.new(list(reversed(bot))).material_index = mi
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((top[j], top[i], bot[i], bot[j])).material_index = mi


def plate(bm, c, n, s, mi):
    """Mảnh vuông 1 mặt (2 tam giác) — đầu đinh tán, rất rẻ."""
    c = Vector(c); n = Vector(n).normalized(); u, v = _perp(n)
    vs = [bm.verts.new(c + (u * x + v * y) * s / 2) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = bm.faces.new(vs)
    f.normal_update()
    if f.normal.dot(n) < 0: f.normal_flip()
    f.material_index = mi


def obj_from(name, bm, mats, parent, coll):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    # UV chiếu hộp theo pháp tuyến mặt, mỗi ô texture (gỗ, ván, vải) phủ φ² = 2,618 m → mật độ đều trên mọi tàu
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
    # chỉ gắn vật liệu thật sự dùng → FBX/Unity ít ô vật liệu hơn
    used = sorted({pg.material_index for pg in me.polygons})
    remap = {old: i for i, old in enumerate(used)}
    for m in used: me.materials.append(mats[m])
    for pg in me.polygons: pg.material_index = remap[pg.material_index]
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


# ───────────────────────────── đường cong thân tàu (giữ nguyên — va chạm/cân bằng dùng L, B, fb)
def half_width(t, B):
    if t < 0.382: return B / 2 * math.sin(math.pi / 2 * t / 0.382) ** 0.618
    if t > 0.786: return B / 2 * (1 - ((t - 0.786) / 0.214) ** 2 * 0.382)
    return B / 2


def sheer(t, fb):
    s = fb
    if t < 0.236: s += fb * 0.618 * (1 - t / 0.236) ** 1.5
    if t > 0.764: s += fb * 0.382 * ((t - 0.764) / 0.236) ** 1.5
    return s


def rake(t, z, L, fb):
    """Độ vát mũi: phần trên của mũi chồm về trước (sống mũi cong kiểu galleon), đáy giữ nguyên.
    Chỉ tác động t < 0,18 → không đụng pháo mạn, cột, ca-bin. Trả về độ dời theo Y (âm = về mũi)."""
    u = max(0.0, 1 - t / 0.18)
    zz = min(1.3, max(0.0, (z + fb * 0.382) / (fb * 2.0)))
    return -L * 0.075 * u * u * zz ** 1.5


NSTRAKE = 4   # số hàng ván chồng mí giữa nẹp mạn và mớn nước


def strake_z(sh, fb):
    """Cao độ mép trên các hàng ván (từ dưới nẹp xuống mớn nước)."""
    z0, z1 = sh - fb * 0.17, fb * 0.1
    return [z0 + (z1 - z0) * k / NSTRAKE for k in range(NSTRAKE + 1)]


def belly(z, sh, fb):
    """Hệ số bầu thân theo cao độ (giống thân cũ: phình nhẹ ở 0,45·fb)."""
    ks = [(sh - fb * 0.17, 1.02), (fb * 0.45, 1.03), (fb * 0.1, 0.99), (-fb * 0.12, 0.97)]
    if z >= ks[0][0]: return ks[0][1]
    for (za, fa), (zb, fbb) in zip(ks, ks[1:]):
        if za >= z >= zb:
            u = (za - z) / max(za - zb, 1e-6)
            return fa + (fbb - fa) * u
    return ks[-1][1]


def hull_side(w, sh, fb, rail, kl, sc):
    """Mặt cắt nửa thân: [(x, z, vật liệu của mặt nối tới điểm sau)].
    Từ trong ra ngoài: mạn chắn sóng trắng → nẹp mạn màu đội → 4 hàng ván chồng mí → mớn nước → đáy."""
    top = sh + rail
    wale = fb * 0.045 * sc
    lip = fb * 0.024 * sc
    # mạn chắn sóng: nửa trên trắng, nửa dưới sơn màu đội (dải sơn kiểu galleon) → nẹp mạn trên
    P = [(w * 0.90, sh, TRIM), (w * 0.90, top, TRIM), (w * 1.03, top, TRIM), (w * 1.026, sh + rail * 0.55, FLAG),
         (w * 1.02, sh - fb * 0.04, BOTTOM),
         (w * 1.02 + wale, sh - fb * 0.06, BOTTOM), (w * 1.02 + wale, sh - fb * 0.15, BOTTOM)]
    zs = strake_z(sh, fb)
    for k in range(NSTRAKE):
        P.append((w * belly(zs[k], sh, fb), zs[k] - (fb * 0.02 if k == 0 else 0), WOOD))   # mép trên hàng ván
        if k == 1:   # nẹp mạn dưới (gỗ sẫm, dày) thay cho mí ván thứ hai
            xb = w * belly(zs[2], sh, fb)
            P.append((xb + wale * 1.2, zs[2] + fb * 0.05, BOTTOM))
            P.append((xb + wale * 1.2, zs[2] - fb * 0.01, BOTTOM))
        elif k < NSTRAKE - 1:
            P.append((w * belly(zs[k + 1], sh, fb) + lip, zs[k + 1] + fb * 0.012, WOOD))  # mí ván chìa ra
    P += [(w * 0.99, fb * 0.1, WATERLINE), (w * 0.97, -fb * 0.12, BOTTOM), (w * 0.78, kl * 0.62, BOTTOM),
          (w * 0.38, kl, BOTTOM), (0, kl * 1.05, None)]
    return P


def hull(bm, L, B, fb, dr, rail, N=26):
    rings = []
    mats = None
    for i in range(N + 1):
        t = i / N
        y = -L / 2 + t * L
        w = max(half_width(t, B), 0.05)
        sh = sheer(t, fb)
        kl = -dr * (0.382 + 0.618 * min(1, t / 0.146) ** 0.618)   # đáy mũi vát tròn lên
        side = hull_side(w, sh, fb, rail, kl, min(1.0, w / (B / 2)))
        mats = [m for _, _, m in side[:-1]]
        prof = [(-x, z) for x, z, _ in side] + [(x, z) for x, z, _ in reversed(side[:-1])]
        rings.append([bm.verts.new((x, y + rake(t, z, L, fb), z)) for x, z in prof])
    n = len(rings[0]); m = len(mats)
    for a, b in zip(rings, rings[1:]):
        for k in range(n - 1):
            j = k if k < m else n - 2 - k
            bm.faces.new((a[k], a[k + 1], b[k + 1], b[k])).material_index = mats[j]
        bm.faces.new((a[n - 1], a[0], b[0], b[n - 1])).material_index = DECK
    bm.faces.new(rings[0]).material_index = WOOD
    bm.faces.new(list(reversed(rings[-1]))).material_index = WOOD
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)


def baluster(bm, x, y, z0, h, r, mi=TRIM):
    """Chấn song tiện: chân – bầu – eo – cổ (5 vòng, 5 cạnh)."""
    lathe(bm, (x, y, z0), (0, 0, 1), [(r * 1.0, 0), (r * 1.25, h * 0.146), (r * 0.62, h * 0.382),
                                      (r * 1.0, h * 0.618), (r * 0.7, h)], mi, seg=4, cap0=False, cap1=False)


# ───────────────────────────── buồm
def sail_square(bm, cx, cy, z0, w, h, billow, emblem):
    """Buồm vuông căng gió về phía mũi (-Y): mép trên buộc vào trục ngang (không phồng), bụng phồng ở
    1/3 dưới; cứ 2 cột lùi một chút → đường may nổi giữa các tấm vải; viền dây quanh mép; hàng dây cuốn buồm."""
    cols, rows = 10, 7
    seam = h * 0.0062

    def P(c, r):
        u = r / rows
        bu = math.sin(math.pi * (0.25 + 0.75 * u))       # 0,71 ở chân → 1 ở 1/3 → 0 ở mép trên
        bh = 0.382 + 0.618 * math.sin(math.pi * c / cols)
        y = cy - billow * 1.3 * bu * bh + (seam if c % 2 else 0) * (1 - u * 0.618)
        # kiểu galleon (theo ảnh tham khảo Gemini): hình thang hẹp dần lên trên, hai mép lõm nhẹ,
        # chân buồm cong vồng lên ở giữa (roach), bụng phồng sâu
        wu = w * (0.82 + 0.18 * (1 - u)) * (1 - 0.05 * math.sin(math.pi * u))
        lift = (1 - u) ** 2 * h * 0.1 * math.sin(math.pi * c / cols)
        return Vector((cx + (c / cols - 0.5) * wu, y, z0 + u * h + lift))
    g = [[bm.verts.new(P(c, r)) for c in range(cols + 1)] for r in range(rows + 1)]
    for r in range(rows):
        for c in range(cols):
            bm.faces.new((g[r][c], g[r][c + 1], g[r + 1][c + 1], g[r + 1][c])).material_index = SAIL
    # viền dây (chân + hai mép), lấy thưa để rẻ
    rr = max(0.02, h * 0.009)
    path(bm, [P(c, 0) + Vector((0, -0.02, 0)) for c in range(0, cols + 1, 3)], rr, ROPE, seg=3)
    for c in (0, cols):
        path(bm, [P(c, r) + Vector((0, -0.02, 0)) for r in range(0, rows + 1, 2)], rr, ROPE, seg=3)
    # hàng dây cuốn buồm (reef) ở 0,786 chiều cao
    ur = 0.786
    for c in range(1, cols, 2):
        pr = P(c, rows * ur) + Vector((0, -0.03, 0))
        rod(bm, pr + Vector((0, 0, h * 0.03)), pr - Vector((0, 0, h * 0.04)), rr * 0.8, ROPE, seg=3, cap=False)
    if emblem:
        # biểu tượng "mặt trời biển" riêng của game: vòng tròn + 10 tia (màu đội)
        rr2 = min(w, h) * 0.2
        u = 0.52
        zc = z0 + h * u
        yc = cy - billow * 1.3 * math.sin(math.pi * (0.25 + 0.75 * u)) - 0.05
        # vành tròn phẳng (1 dải 20 ô) + 10 tia hình thoi phẳng — vật liệu cờ hai mặt
        ring = [(bm.verts.new((cx + math.cos(a) * rr2 * 0.6, yc, zc + math.sin(a) * rr2 * 0.6)),
                 bm.verts.new((cx + math.cos(a) * rr2, yc, zc + math.sin(a) * rr2)))
                for a in (2 * math.pi * k / 20 for k in range(20))]
        for k in range(20):
            (a0, b0), (a1, b1) = ring[k], ring[(k + 1) % 20]
            bm.faces.new((a0, a1, b1, b0)).material_index = FLAG
        for k in range(10):
            a = k * math.pi / 5
            ca, sa = math.cos(a), math.sin(a)
            pts = [(1.2, 0), (1.5, 0.16), (1.8, 0), (1.5, -0.16)]
            vs = [bm.verts.new((cx + (ca * rr - sa * tt) * rr2, yc, zc + (sa * rr + ca * tt) * rr2)) for rr, tt in pts]
            bm.faces.new(vs).material_index = FLAG


def sail_tri(bm, a, b, c, stripes, bulge_dir, bulge, plain=False):
    """Buồm tam giác (cột sau / buồm mũi) chia sọc màu đội xen trắng, phồng nhẹ, viền dây."""
    a, b, c = Vector(a), Vector(b), Vector(c)
    for k in range(stripes):
        u0, u1 = k / stripes, (k + 1) / stripes
        p0, p1 = a.lerp(b, u0), a.lerp(b, u1)
        q0, q1 = a.lerp(c, u0), a.lerp(c, u1)
        m0 = Vector(bulge_dir) * bulge * math.sin(math.pi * u0)
        m1 = Vector(bulge_dir) * bulge * math.sin(math.pi * u1)
        mid0 = (p0 + q0) / 2 + m0; mid1 = (p1 + q1) / 2 + m1
        mt = SAIL if plain or k % 2 else STRIPE
        if k == 0:   # đỉnh là tam giác
            bm.faces.new([bm.verts.new(x) for x in (p0, p1, mid1)]).material_index = mt
            bm.faces.new([bm.verts.new(x) for x in (p0, mid1, q1)]).material_index = mt
            continue
        bm.faces.new([bm.verts.new(x) for x in (p0, p1, mid1, mid0)]).material_index = mt
        bm.faces.new([bm.verts.new(x) for x in (mid0, mid1, q1, q0)]).material_index = mt
    rr = (b - a).length * 0.006
    path(bm, [a, b, c, a], rr, ROPE, seg=3)


def pennant(bm, base, length, h, axis=(1, 0, 0)):
    """Cờ đuôi nheo đuôi én, gợn sóng (màu đội)."""
    base = Vector(base); ax = Vector(axis).normalized()
    n = 6
    for k in range(n):
        u0, u1 = k / n, (k + 1) / n
        w0, w1 = h * (1 - u0 * 0.786), h * (1 - u1 * 0.786)
        y0, y1 = math.sin(u0 * math.pi * 2.2) * h * 0.4, math.sin(u1 * math.pi * 2.2) * h * 0.4
        a0 = base + ax * length * u0 + Vector((0, y0, 0)); a1 = base + ax * length * u1 + Vector((0, y1, 0))
        if k < n - 1:
            vs = [bm.verts.new(a0 + Vector((0, 0, -w0 / 2))), bm.verts.new(a1 + Vector((0, 0, -w1 / 2))),
                  bm.verts.new(a1 + Vector((0, 0, w1 / 2))), bm.verts.new(a0 + Vector((0, 0, w0 / 2)))]
            bm.faces.new(vs).material_index = FLAG
        else:   # đuôi én: hai mũi nhọn
            for s in (-1, 1):
                vs = [bm.verts.new(a0 + Vector((0, 0, s * w0 / 2))), bm.verts.new(a0),
                      bm.verts.new(a1 + Vector((0, 0, s * w1 * 0.9)))]
                bm.faces.new(vs).material_index = FLAG


# ───────────────────────────── tượng mũi (thú riêng của game, khối tròn mềm)
def figurehead(bm, kind, r, base, tail=None):
    """Tượng chạm gắn ở đầu mỏ mũi (dưới cột mũi), cưỡi trên cuộn sóng mạ vàng, mặt hướng trước–lên.
    Trả về điểm cao nhất để cột mũi tránh."""
    d = Vector((0, -1, 0.38)).normalized()           # hướng thân tượng
    base = Vector(base)
    # đế cuộn sóng mạ vàng: vòng cổ + hai cuộn sóng hai bên
    torus(bm, base + d * r * 0.25, d, r * (1.0 if kind == "cavoi" else 0.72), r * 0.12, BRONZE, segM=10, segm=3)
    for s in (-1, 1):
        ball(bm, base + Vector((s * r * 0.5, r * 0.3, -r * 0.55)), r * 0.34, BRONZE, s=(0.5, 1.2, 0.8), seg=6)

    def eye(c, rr):
        ball(bm, c, rr, EYEW, seg=8)
        ball(bm, c + Vector((0, -rr * 0.55, rr * 0.08)), rr * 0.5, EYEB, seg=6)

    if kind == "caheo":
        # cá heo: thân thuôn + trán tròn + mỏ dài, vây lưng cong, hai vây ngực, bụng trắng
        Ld = r * 3.4
        lathe(bm, base, d, [(r * 0.3, 0), (r * 0.72, Ld * 0.2), (r * 0.8, Ld * 0.42), (r * 0.72, Ld * 0.62),
                            (r * 0.5, Ld * 0.78), (r * 0.26, Ld * 0.88), (r * 0.2, Ld * 1.0), (0, Ld * 1.04)], FIGURE, seg=12, cap0=False)
        head = base + d * Ld * 0.66
        ball(bm, head + Vector((0, r * 0.08, r * 0.3)), r * 0.52, FIGURE, s=(1, 1.1, 0.9), seg=12)   # trán (melon)
        lathe(bm, base + d * Ld * 0.25 + Vector((0, 0, -r * 0.42)), d, [(0, 0), (r * 0.45, Ld * 0.1), (r * 0.42, Ld * 0.4), (0, Ld * 0.6)],
              TRIM, seg=8, cap0=False)   # bụng trắng
        up = Vector((0, 0.38, 1)).normalized()
        fb0 = base + d * Ld * 0.3 + up * r * 0.7
        slab(bm, [fb0 - d * r * 0.1, fb0 + d * r * 0.6, fb0 - d * r * 0.5 + up * r * 0.85], r * 0.14, FIGURE)  # vây lưng
        for s in (-1, 1):
            p0 = base + d * Ld * 0.4 + Vector((s * r * 0.6, 0, -r * 0.25))
            slab(bm, [p0, p0 + d * r * 0.5, p0 + Vector((s * r * 0.85, r * 0.5, -r * 0.45))], r * 0.1, FIGURE)
            eye(head + Vector((s * r * 0.5, -r * 0.18, r * 0.12)), r * 0.2)
        top = head + Vector((0, 0, r * 0.75))
    elif kind == "cavoi":
        # cá voi: đầu tròn to, rãnh bụng trắng, miệng cười, vây nhỏ, tia nước phun trên đỉnh
        Ld = r * 2.7
        lathe(bm, base, d, [(r * 0.55, 0), (r * 1.0, Ld * 0.18), (r * 1.15, Ld * 0.42), (r * 1.08, Ld * 0.66),
                            (r * 0.82, Ld * 0.86), (r * 0.42, Ld * 0.97), (0, Ld * 1.0)], FIGURE, seg=14, cap0=False)
        for k in range(3):   # rãnh bụng
            off = (k - 1) * r * 0.26
            path(bm, [base + d * Ld * u + Vector((off, 0, -r * (1.05 - 0.9 * (u - 0.45) ** 2))) for u in (0.2, 0.45, 0.7, 0.88)],
                 r * 0.05, TRIM, seg=4)
        # điểm trên mặt thân: u = vị trí dọc trục, rad = bán kính tại đó, th = góc quanh trục tính từ đỉnh
        ux = Vector((1, 0, 0)); upd = d.cross(ux).normalized()   # hướng "lên" vuông góc trục
        if upd.z < 0: upd = -upd
        surf = lambda u, rad, th: base + d * Ld * u + (upd * math.cos(th) + ux * math.sin(th)) * rad
        for s in (-1, 1):
            eye(surf(0.74, r * 1.0, s * 1.05), r * 0.24)
            # vây ngực tròn dẹt chìa xuống–sau
            ball(bm, surf(0.4, r * 1.12, s * 2.0), r * 0.42, FIGURE, s=(0.3, 1.0, 0.55), seg=8,
                 rot=Matrix.Rotation(s * 0.5, 3, "Y") @ Matrix.Rotation(0.6, 3, "X"))
        path(bm, [surf(0.88, r * 0.84, math.pi + th) for th in (-1.05, -0.5, 0, 0.5, 1.05)], r * 0.045, EYEB, seg=4)  # miệng cười
        for s in (-1, 1):   # má hồng
            ball(bm, surf(0.8, r * 0.93, s * 1.75), r * 0.13, FRUIT, s=(1, 1, 0.5), seg=6)
        sp = base + d * Ld * 0.55 + Vector((0, 0, r * 1.15))
        rod(bm, sp, sp + Vector((0, 0, r * 0.62)), r * 0.09, GLASS, seg=6, r2=r * 0.14)
        for k in range(5):   # tia nước rẽ hai bên như đài phun
            a = k * 2 * math.pi / 5
            ball(bm, sp + Vector((math.cos(a) * r * 0.32, math.sin(a) * r * 0.32, r * (0.62 + 0.1 * (k % 2)))), r * 0.13, GLASS, seg=8)
        ball(bm, sp + Vector((0, 0, r * 0.78)), r * 0.17, GLASS, seg=8)
        top = sp + Vector((0, 0, r * 0.95))
    else:
        # rùa biển: mai tròn ốp lên mũi (vảy mai màu gỗ sẫm), cổ vươn, đầu tròn mỏ ngắn, hai chân chèo trước xòe
        Rm = Matrix.Rotation(-0.38, 3, "X")
        mai = base + d * r * 0.55
        ball(bm, mai, r * 1.05, WOOD, s=(1.0, 1.15, 0.62), seg=14, rot=Rm)
        for k in range(7):   # vảy mai
            a = k * 2 * math.pi / 6
            off = Vector((0, 0, 0)) if k == 6 else Vector((math.cos(a) * r * 0.55, math.sin(a) * r * 0.6, 0))
            ball(bm, mai + Rm @ (off + Vector((0, 0, r * (0.62 if k == 6 else 0.5)))), r * 0.33,
                 BOTTOM, s=(1, 1, 0.32), seg=6, rot=Rm)
        neck0 = mai + d * r * 0.9
        rod(bm, neck0, neck0 + d * r * 0.9, r * 0.36, FIGURE, seg=10, r2=r * 0.32, cap=False)
        head = neck0 + d * r * 1.25
        ball(bm, head, r * 0.55, FIGURE, s=(0.95, 1.15, 0.92), seg=12)
        ball(bm, head + d * r * 0.5 + Vector((0, 0, -r * 0.08)), r * 0.24, BRONZE, s=(1, 1, 0.7), seg=8)  # mỏ
        for s in (-1, 1):
            eye(head + Vector((s * r * 0.42, -r * 0.22, r * 0.2)), r * 0.17)
            # chân chèo trước: elip dẹt dài, xòe ra–xuống–sau dọc mạn mũi
            ball(bm, mai + Vector((s * r * 1.25, r * 0.35, -r * 0.45)), r * 0.78, FIGURE, s=(0.85, 0.42, 0.16), seg=10,
                 rot=Matrix.Rotation(s * 0.62, 3, "Y") @ Matrix.Rotation(-s * 0.5, 3, "Z"))
        top = head + Vector((0, 0, r * 0.55))
    if tail is not None:   # thân thú kéo dài ôm dọc mỏ mũi về phía sống mũi + vây đuôi xòe áp vào thân tàu
        tail = Vector(tail); e = tail - base; ln = e.length
        lathe(bm, base + d * r * 0.2, e, [(r * 0.62, 0), (r * 0.5, ln * 0.4), (r * 0.26, ln * 0.85), (r * 0.12, ln)], FIGURE, seg=8, cap0=False)
        for s in (-1, 1):
            slab(bm, [tail, tail + Vector((s * r * 0.9, r * 0.15, r * 0.5)), tail + Vector((s * r * 0.75, r * 0.5, -r * 0.1))], r * 0.1, FIGURE)
    return top


# ───────────────────────────── đồ trên boong
def barrel(bm, c, r, h):
    lathe(bm, c, (0, 0, 1), [(r * 0.8, 0), (r * 0.84, h * 0.09), (r * 0.88, h * 0.15), (r, h * 0.5), (r * 0.88, h * 0.85),
                             (r * 0.84, h * 0.91), (r * 0.8, h)], WOOD, seg=8, mats=[IRON, WOOD, WOOD, WOOD, WOOD, IRON])


def crate(bm, c, s):
    box(bm, c, (s, s, s), WOOD)
    for k in (1,):
        box(bm, Vector(c) + Vector((0, 0, k * s * 0.4)), (s * 1.04, s * 1.04, s * 0.12), BOTTOM)   # đai ván
    box(bm, Vector(c) + Vector((0, -s * 0.51, 0)), (s * 0.12, 0.02, s * 1.1), BOTTOM, rot=Matrix.Rotation(0.785, 3, "Y"))


def coil(bm, c, R, r):
    for k in range(2):
        torus(bm, Vector(c) + Vector((0, 0, r * (1 + 1.6 * k))), (0, 0, 1), R * (1 - 0.146 * k), r, ROPE, segM=10, segm=3)


def lantern(bm, top, h):
    """Đèn lồng sáu cạnh: chóp đồng, thân kính ánh cam, đế đồng, quai sắt."""
    top = Vector(top)
    lathe(bm, top - Vector((0, 0, h)), (0, 0, 1), [(0, 0), (h * 0.3, h * 0.12), (h * 0.3, h * 0.2), (h * 0.36, h * 0.24),
                                                     (h * 0.36, h * 0.7), (h * 0.42, h * 0.74), (h * 0.12, h * 0.95), (0, h)],
          BRONZE, seg=6, mats=[BRONZE, BRONZE, BRONZE, FRUIT, BRONZE, BRONZE, BRONZE])
    torus(bm, top + Vector((0, 0, h * 0.1)), (1, 0, 0), h * 0.12, h * 0.03, IRON, segM=6, segm=3)


def anchor(bm, c, s):
    """Mỏ neo: thân, thanh ngang gỗ, vòng, cung đáy, hai lưỡi tam giác. Nằm trong mặt phẳng YZ, áp mạn tàu."""
    c = Vector(c)
    up = Vector((0, 0, 1)); fw = Vector((0, 1, 0))
    rod(bm, c + up * s * 0.62, c - up * s * 0.5, s * 0.06, IRON, seg=6)
    rod(bm, c + up * s * 0.5 + fw * s * 0.4, c + up * s * 0.5 - fw * s * 0.4, s * 0.05, WOOD, seg=6)
    torus(bm, c + up * s * 0.72, (1, 0, 0), s * 0.1, s * 0.025, IRON, segM=8, segm=3)
    arc = [c - up * s * 0.5 + fw * math.sin(a) * s * 0.42 + up * (1 - math.cos(a)) * s * 0.42 for a in (-1.2, -0.6, 0, 0.6, 1.2)]
    path(bm, arc, s * 0.05, IRON, seg=6)
    for e, sg in ((arc[0], -1), (arc[-1], 1)):
        slab(bm, [e, e + fw * sg * s * 0.06 - up * s * 0.2, e + fw * sg * s * 0.24 + up * s * 0.1], s * 0.04, IRON)
    return c + up * s * 0.72


def chain(bm, a, b, sag, link):
    """Xích: mắt dẹt xoay xen kẽ 90°, võng xuống giữa."""
    a, b = Vector(a), Vector(b)
    n = max(4, int((b - a).length / (link * 1.4)))
    pts = [a.lerp(b, k / n) - Vector((0, 0, math.sin(math.pi * k / n) * sag)) for k in range(n + 1)]
    for k, (p, q) in enumerate(zip(pts, pts[1:])):
        d = (q - p).normalized()
        side = d.cross(Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))).normalized()
        nn = side if k % 2 else d.cross(side).normalized()     # pháp tuyến mặt mắt xích ⟂ d
        u, v = _perp(nn)
        # kéo dài mắt xích dọc d
        su, sv = abs(u.dot(d)), abs(v.dot(d))
        torus(bm, (p + q) / 2, nn, link * 0.5, link * 0.13, IRON, segM=6, segm=3, sx=1.0 + 0.6 * su, sy=1.0 + 0.6 * sv)


def window(bm, c, n, w, h, frame=TRIM):
    """Cửa sổ chữ nhật có khung + song chữ thập (kính hơi lõm)."""
    c = Vector(c); n = Vector(n).normalized()
    if abs(n.x) > 0.5:   # mặt hướng ±X → rộng theo Y
        sw, sd = Vector((0, 1, 0)), Vector((1, 0, 0))
    else:
        sw, sd = Vector((1, 0, 0)), Vector((0, 1, 0))
    t = min(w, h) * 0.146
    ab = lambda v: Vector((abs(v.x), abs(v.y), abs(v.z)))
    # khung = tấm trắng to hơn nằm sau, kính nhỏ hơn nổi trước, song chữ thập nổi trước nữa (4 khối)
    box(bm, c, ab(sw * (w + 2 * t) + sd * 0.06 + Vector((0, 0, h + 2 * t))), frame)
    box(bm, c + n * 0.03, ab(sw * w + sd * 0.06 + Vector((0, 0, h))), GLASS)
    box(bm, c + n * 0.06, ab(sw * t * 0.5 + sd * 0.06 + Vector((0, 0, h))), frame)
    box(bm, c + n * 0.06, ab(sw * w + sd * 0.06 + Vector((0, 0, t * 0.5))), frame)


# ───────────────────────────── dựng một tàu
def build(ten, p):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    coll = bpy.data.collections.new(ten + "_Ship")
    sc.collection.children.link(coll)
    M = make_materials(ten, p)
    phan = {}   # tên bộ phận → số tam giác (để cân ngân sách)

    L = p["L"]; B = L / PHI ** 2.4; fb = L / PHI ** 4.5; dr = fb * 0.618; rail = fb * 0.236
    Y = lambda t: -L / 2 + t * L
    root = bpy.data.objects.new(ten + "_Root", None)
    coll.objects.link(root)
    co = L / 22
    pho_t = list(p["pho"])
    hr = rail * 2.2

    def done(name, bm):
        o = obj_from(name, bm, M, root, coll)
        phan[name.replace(ten + "_", "")] = sum(len(pg.vertices) - 2 for pg in o.data.polygons)
        return o

    # ── thân: ván chồng mí, nẹp mạn màu đội, đinh tán đồng trên nẹp, đinh sắt trên ván
    Yr = lambda t, z: Y(t) + rake(t, z, L, fb)     # Y có tính độ vát mũi
    bm = bmesh.new(); hull(bm, L, B, fb, dr, rail)
    for i in range(3, 30):
        t = i / 30
        if not 0.1 < t < 0.94: continue
        w = half_width(t, B); sh = sheer(t, fb); sc_ = min(1.0, w / (B / 2))
        zs = strake_z(sh, fb)
        for s in (-1, 1):
            nrm = Vector((s, 0, 0))
            zr = sh - fb * 0.105
            plate(bm, (s * (w * 1.02 + fb * 0.045 * sc_ + 0.012), Yr(t, zr), zr), nrm, fb * 0.034, BRONZE)
            if i % 2 and not any(abs(t - tp) < 0.03 for tp in pho_t):   # hoa thoi mạ vàng trên dải sơn
                zd = sh + rail * 0.27; xd = s * (w * 1.024 + 0.015); dd = rail * 0.2
                vs = [bm.verts.new((xd, Yr(t, zd) + a, zd + b)) for a, b in ((-dd, 0), (0, -dd * 0.618), (dd, 0), (0, dd * 0.618))]
                f = bm.faces.new(vs); f.normal_update()
                if f.normal.x * s < 0: f.normal_flip()
                f.material_index = BRONZE
            if i % 2 == 0:
                for k in (0, 2, 3):
                    zm = (zs[k] + zs[k + 1]) / 2
                    x = w * belly(zm, sh, fb) + fb * 0.024 * sc_ * 0.5 + 0.012
                    plate(bm, (s * x, Yr(t, zm), zm), nrm, fb * 0.024, IRON)
    # sống mũi (cutwater) gỗ sẫm chạy theo đường mũi vát
    kl0 = -dr * 0.382
    path(bm, [(0, Yr(0, z) - fb * 0.03, z) for z in (kl0 * 1.05, 0, fb * 0.5, fb, sheer(0, fb) + rail)], fb * 0.075, BOTTOM, seg=4)
    # ô cửa tròn viền đồng dọc mạn (giữa các cửa pháo + phía đuôi)
    tpo = [(a + b) / 2 for a, b in zip(pho_t, pho_t[1:])] + [pho_t[0] - 0.07, pho_t[-1] + 0.075, 0.8, 0.88]
    for t in tpo:
        w = half_width(t, B); sh = sheer(t, fb); zs = strake_z(sh, fb)
        zc = (zs[0] + zs[1]) / 2; rp = fb * 0.085
        for s in (-1, 1):
            x = s * (w * belly(zc, sh, fb) + fb * 0.03)
            ring = [(bm.verts.new((x, Yr(t, zc) + math.cos(a) * rp * 0.66, zc + math.sin(a) * rp * 0.66)),
                     bm.verts.new((x, Yr(t, zc) + math.cos(a) * rp, zc + math.sin(a) * rp))) for a in (math.pi * k / 4 for k in range(8))]
            fs = [bm.faces.new((ring[k][0], ring[(k + 1) % 8][0], ring[(k + 1) % 8][1], ring[k][1])) for k in range(8)]
            fg = bm.faces.new([r0 for r0, _ in ring])
            for f in fs + [fg]:
                f.normal_update()
                if f.normal.x * s < 0: f.normal_flip()
                f.material_index = BRONZE
            fg.material_index = GLASS
    # bệ dây chằng (channel) + bản sắt giữ (chainplate) dưới mỗi cột
    for tm in p["masts"]:
        w = half_width(tm, B); sh = sheer(tm, fb)
        for s in (-1, 1):
            xc = s * (w * 1.03 + fb * 0.07)
            box(bm, (xc, Y(tm), sh + rail * 0.5), (fb * 0.16, L * 0.1, fb * 0.05), BOTTOM)
            for dy in (-0.04, 0.0, 0.04):
                rod(bm, (xc, Y(tm + dy), sh + rail * 0.5), (s * (w * 1.02 + fb * 0.05), Y(tm + dy), sh - fb * 0.14), fb * 0.02, IRON, seg=3, cap=False)
    # bậc thang gỗ lên tàu ở mạn (sau cột chính, tránh cửa pháo)
    tl = p["masts"][0] + 0.085
    while any(abs(tl - tp) < 0.04 for tp in pho_t): tl += 0.02
    w = half_width(tl, B); sh = sheer(tl, fb)
    for k in range(5):
        z = fb * 0.18 + (sh - fb * 0.38) * k / 4
        for s in (-1, 1):
            box(bm, (s * (w * belly(z, sh, fb) + fb * 0.06), Y(tl), z), (fb * 0.08, L * 0.024, fb * 0.035), TRIM)
    done(ten + "_Hull", bm)

    # ── lan can tiện + tay vịn; chừa chỗ cửa pháo
    bm = bmesh.new()
    for i in range(1, 25):
        t = i / 26
        if t > 0.72: break
        w = half_width(t, B); z = sheer(t, fb)
        if any(abs(t - tp) < 0.028 for tp in pho_t): continue
        for s in (-1, 1):
            baluster(bm, s * w * 0.965, Yr(t, z), z, hr, L * 0.0048)
    for s in (-1, 1):
        path(bm, [(s * half_width(i / 26, B) * 0.965, Yr(i / 26, sheer(i / 26, fb)), sheer(i / 26, fb) + hr) for i in range(0, 20)], L * 0.0068, TRIM, seg=5)
    done(ten + "_Rail", bm)

    # ── cửa pháo trên mạn chắn sóng: lỗ tối + khung + nắp bản lề vén lên trên nòng + 2 bản lề sắt
    bm = bmesh.new()
    for t in pho_t:
        w = half_width(t, B); sh = sheer(t, fb)
        for s in (-1, 1):
            x = s * w * 1.03
            zc = sh + 0.55 * co
            box(bm, (x, Y(t), zc), (0.16, co * 0.74, co * 0.62), IRON)
            box(bm, (x + s * 0.03, Y(t), zc - co * 0.34), (0.14, co * 0.92, co * 0.09), TRIM)   # bậu dưới
            hinge = Vector((x + s * 0.06, Y(t), zc + co * 0.38))
            # vén nắp ra ngoài–lên ~117° quanh trục Y (bản lề ở mép trên): (0,0,-a) quay -s·θ → x = s·a·sinθ
            R = Matrix.Rotation(-s * 2.05, 3, "Y")
            box(bm, hinge + R @ Vector((0, 0, -co * 0.35)), (0.1, co * 0.82, co * 0.7), WOOD, rot=R)
            for k in (-1, 1):
                box(bm, hinge + R @ Vector((s * 0.06, k * co * 0.24, -co * 0.3)), (0.04, co * 0.09, co * 0.6), IRON, rot=R)
    done(ten + "_GunPorts", bm)

    # ── tượng mũi + dải đồng chạm nối vào sống mũi
    zb = sheer(0, fb)
    # mỏ mũi (beakhead) kiểu galleon: tấm gỗ chìa ra trước từ sống mũi, hai nẹp má mạ vàng mỗi bên
    # ôm từ mạn vào đầu mỏ, tay vịn trắng phía trên; tượng chạm nhỏ gọn gắn ở đầu mỏ, dưới cột mũi
    stemTop = Vector((0, Yr(0, zb), zb))
    K = stemTop + Vector((0, -L * 0.062, fb * 0.1))
    bm = bmesh.new()
    slab(bm, [(0, Yr(0, fb * 0.55), fb * 0.55), K + Vector((0, 0, -fb * 0.16)), K, stemTop + Vector((0, 0, -fb * 0.05))], fb * 0.12, WOOD)
    for s in (-1, 1):
        for zo in (-0.12, -0.5):
            pts = [(s * (half_width(tt, B) * 1.05 + fb * 0.03), Yr(tt, sheer(tt, fb) + zo * fb), sheer(tt, fb) + zo * fb) for tt in (0.11, 0.07, 0.035, 0.008)]
            pts.append(K + Vector((s * fb * 0.07, 0, zo * fb * 0.3)))
            path(bm, pts, L * 0.0055, BRONZE, seg=4)
        hrl = [(s * half_width(tt, B) * 0.97, Yr(tt, sheer(tt, fb)), sheer(tt, fb) + rail) for tt in (0.05, 0.02)]
        hrl.append(K + Vector((s * fb * 0.08, 0, fb * 0.22)))
        path(bm, hrl, L * 0.0048, TRIM, seg=4)
        rod(bm, hrl[1], Vector(hrl[1]) - Vector((0, 0, rail + fb * 0.1)), L * 0.004, TRIM, seg=4, cap=False)
    rF = B * 0.13
    ftop = figurehead(bm, p["linh"], rF, K + Vector((0, rF * 0.15, rF * 0.1)),
                      tail=None if p["linh"] == "rua" else stemTop + Vector((0, fb * 0.02, -fb * 0.3)))
    done(ten + "_Figurehead", bm)

    # ── cột mũi (bowsprit) ngóc 0,618 rad, luôn vượt qua đỉnh tượng; dây néo
    bm = bmesh.new()
    ang = 0.618
    dvec = Vector((0, -math.cos(ang), math.sin(ang)))
    heel = Vector((0, Yr(0.06, sheer(0.06, fb)), sheer(0.06, fb) + rail * 0.6))
    s_at = (ftop.y - heel.y) / dvec.y            # quãng dọc cột tới ngang đỉnh tượng
    z_at = heel.z + dvec.z * s_at
    if z_at < ftop.z + L * 0.012: heel.z += ftop.z + L * 0.012 - z_at
    blen = max(L * 0.3, s_at + L * 0.1)
    tip = heel + dvec * blen
    rod(bm, heel, tip, L * 0.01, WOOD, seg=8, r2=L * 0.006)
    for u in (0.3, 0.62):
        disc(bm, heel + dvec * blen * u, L * 0.0115, dvec, IRON, seg=8, depth=L * 0.006)
    ys = heel + dvec * blen * 0.72 - Vector((0, 0, L * 0.012))                                       # trục buồm mũi (spritsail yard)
    rod(bm, ys - Vector((B * 0.32, 0, 0)), ys + Vector((B * 0.32, 0, 0)), L * 0.005, WOOD, seg=5, r2=L * 0.0035)
    mtop = Vector((0, Y(p["masts"][0]), fb + L * 0.68 * 0.86))
    path(bm, [tip, mtop], L * 0.0026, ROPE, seg=3)                                                   # dây néo mũi
    path(bm, [tip, tip - Vector((0, 0, L * 0.05)), Vector((0, Yr(0, fb * 0.5) - fb * 0.05, fb * 0.5))], L * 0.0022, ROPE, seg=3)  # dây dưới cột mũi
    for s in (-1, 1):
        path(bm, [ys + Vector((s * B * 0.32, 0, 0)), (s * half_width(0.1, B), Yr(0.1, sheer(0.1, fb)), sheer(0.1, fb) + hr)], L * 0.0018, ROPE, seg=3)
    done(ten + "_Bowsprit", bm)

    bm = bmesh.new()
    for j in range(p["jib"]):
        a = tip.lerp(heel, 0.0 if j == 0 else 0.3) + Vector((0, 0, L * 0.004))   # chân trước
        b = tip.lerp(mtop, 0.5 if j == 0 else 0.62)                               # đỉnh trên dây néo
        c = heel.lerp(tip, 0.36 - 0.2 * j) + Vector((0, 0, L * 0.03))            # góc sau
        sail_tri(bm, b, a, c, 4, (1, 0, 0), L * 0.016, plain=True)
    if len(p["masts"]) > 1:   # buồm tam giác giữa hai cột (staysail), vải mộc
        yq = Y(p["masts"][1]) - B * 0.34
        sail_tri(bm, (0, yq, fb + L * 0.68 * 0.86 * 0.8), (0, Y(p["masts"][0]) + L * 0.02, fb + L * 0.68 * 0.24),
                 (0, yq, fb + L * 0.68 * 0.86 * 0.44), 3, (1, 0, 0), L * 0.012, plain=True)
    done(ten + "_Sail_Jib", bm)

    # ── tầng đuôi (1–2 tầng) + cửa sổ đuôi + nẹp, cầu thang
    bm = bmesh.new()
    t0, t1 = 0.74, 0.95
    zt = sheer(0.85, fb) + fb * 0.618
    wst = half_width(0.95, B) * 1.9
    box(bm, (0, (Y(t0) + Y(t1)) / 2, (fb + zt) / 2), (wst, Y(t1) - Y(t0), zt - fb), WOOD)
    box(bm, (0, (Y(t0) + Y(t1)) / 2, zt + 0.02), (wst * 1.02, Y(t1) - Y(t0), 0.08), DECK)
    box(bm, (0, (Y(t0) + Y(t1)) / 2, zt - fb * 0.04), (wst * 1.05, (Y(t1) - Y(t0)) * 1.01, fb * 0.08), FLAG)   # nẹp màu đội
    cs = p["cuaSo"]; ch0 = zt - fb
    for k in range(cs):   # cửa sổ đuôi hàng dưới
        x = (k - (cs - 1) / 2) * wst / (cs + 0.618)
        window(bm, (x, Y(t1) + 0.04, fb + ch0 * 0.5), (0, 1, 0), wst / (cs + 0.618) * 0.618, ch0 * 0.42)
    # vòm mạ vàng trên hàng cửa sổ đuôi + buồng hông đuôi (quarter gallery) hai bên
    path(bm, [(math.cos(a) * wst * 0.46, Y(t1) + 0.07, fb + ch0 * 0.8 + math.sin(a) * ch0 * 0.13) for a in (math.pi * k / 6 for k in range(7))],
         L * 0.004, BRONZE, seg=4)
    for s in (-1, 1):
        qx = s * half_width(0.9, B) * 1.0; qy = Y(0.895); qz = sheer(0.9, fb) + fb * 0.12
        box(bm, (qx, qy, qz), (fb * 0.3, L * 0.07, fb * 0.5), CABIN)
        box(bm, (qx, qy, qz + fb * 0.29), (fb * 0.37, L * 0.078, fb * 0.08), TRIM)
        box(bm, (qx, qy, qz - fb * 0.31), (fb * 0.2, L * 0.058, fb * 0.12), BOTTOM)
        window(bm, (qx + s * fb * 0.16, qy, qz), (s, 0, 0), L * 0.04, fb * 0.28)
    zp = zt
    if p["tangDuoi"] >= 2:   # tầng thượng đuôi (chỉ tàu lớn)
        tp0 = 0.86; hp = fb * 0.618
        zp = zt + hp
        box(bm, (0, (Y(tp0) + Y(t1)) / 2, zt + hp / 2), (wst * 0.86, Y(t1) - Y(tp0), hp), CABIN)
        box(bm, (0, (Y(tp0) + Y(t1)) / 2, zp + 0.03), (wst * 0.9, (Y(t1) - Y(tp0)) * 1.02, 0.1), DECK)
        for k in range(3):
            x = (k - 1) * wst * 0.86 / 3.618
            window(bm, (x, Y(t1) + 0.04, zt + hp * 0.52), (0, 1, 0), wst * 0.86 / 3.618 * 0.618, hp * 0.46)
            window(bm, (x, Y(tp0) - 0.04, zt + hp * 0.52), (0, -1, 0), wst * 0.86 / 3.618 * 0.618, hp * 0.46)
        wpp = wst * 0.9   # lan can tầng thượng: cột thẳng + tay vịn
        for i in range(7):
            u = i / 6
            for s in (-1, 1):
                yy = Y(tp0) + u * (Y(t1) - Y(tp0))
                rod(bm, (s * wpp / 2, yy, zp), (s * wpp / 2, yy, zp + hr * 0.8), L * 0.0035, TRIM, seg=4, cap=False)
        path(bm, [(x, y, zp + hr * 0.8) for x, y in ((-wpp / 2, Y(tp0)), (-wpp / 2, Y(t1)), (wpp / 2, Y(t1)), (wpp / 2, Y(tp0)))],
             L * 0.005, TRIM, seg=5)
    # lan can tiện tầng đuôi (hai bên + sau)
    nb = 9
    for i in range(nb):
        u = i / (nb - 1)
        for s in (-1, 1):
            baluster(bm, s * wst / 2, Y(t0) + u * (Y(t1) - Y(t0)), zt, hr, L * 0.0042)
        if p["tangDuoi"] < 2:
            baluster(bm, -wst / 2 + u * wst, Y(t1), zt, hr, L * 0.0042)
    for s in (-1, 1):
        rod(bm, (s * wst / 2, Y(t0), zt + hr), (s * wst / 2, Y(t1), zt + hr), L * 0.006, TRIM, cap=False)
    if p["tangDuoi"] < 2:
        rod(bm, (-wst / 2, Y(t1), zt + hr), (wst / 2, Y(t1), zt + hr), L * 0.006, TRIM, cap=False)
    for s in (-1, 1):   # cầu thang hai bên ca-bin
        x = s * B * 0.34
        n = 6
        for k in range(n):
            u = (k + 0.5) / n
            box(bm, (x, Y(t0) - (1 - u) * L * 0.12, fb + u * (zt - fb)), (B * 0.12, L * 0.12 / n, 0.08), DECK)
        rod(bm, (x + s * B * 0.065, Y(t0) - L * 0.12, fb + rail * 2), (x + s * B * 0.065, Y(t0), zt + rail * 2), L * 0.004, TRIM)
    done(ten + "_Sterncastle", bm)

    # ── bánh lái nước (rudder) sau đuôi + bản lề sắt
    bm = bmesh.new()
    ry = Y(1.0)                       # áp sát vách đuôi (chồng vào thân 0,04·fb)
    hz = sheer(1, fb) * 0.618
    box(bm, (0, ry + fb * 0.14, (hz - dr) / 2), (fb * 0.1, fb * 0.36, hz + dr), WOOD)
    for k in range(3):
        z = -dr * 0.6 + k * (hz + dr * 0.6) / 2.618
        box(bm, (0, ry + fb * 0.06, z), (fb * 0.14, fb * 0.26, fb * 0.04), IRON)
    done(ten + "_Rudder", bm)

    # ── đèn lồng đuôi
    bm = bmesh.new()
    hl = fb * 0.42
    lx = [0] if p["den"] == 1 else [-wst * 0.42, wst * 0.42] if p["den"] == 2 else [-wst * 0.4, 0, wst * 0.4]
    zl = (zp + hr * 0.8) if p["tangDuoi"] >= 2 else (zt + hr)
    for x in lx:
        base = Vector((x, Y(t1), zl))
        rod(bm, base, base + Vector((0, hl * 0.55, hl * 0.25)), hl * 0.05, IRON, seg=4)     # tay đỡ chìa ra sau
        lantern(bm, base + Vector((0, hl * 0.62, hl * 0.25)), hl)
    done(ten + "_Lantern", bm)

    # ── ca-bin: tường màu lớp, góc trắng, cửa có khung + ô tròn, cửa sổ khung, bồn hoa, mái viền + giếng trời
    bm = bmesh.new()
    cy0, cy1 = Y(0.58), Y(t0)
    cw = B * 0.5; ch = zt - fb
    box(bm, (0, (cy0 + cy1) / 2, fb + ch / 2), (cw, cy1 - cy0, ch), CABIN)
    for sx in (-1, 1):
        box(bm, (sx * cw / 2, cy0, fb + ch / 2), (ch * 0.09, ch * 0.09, ch), TRIM)
    box(bm, (0, (cy0 + cy1) / 2, zt - ch * 0.03), (cw * 1.06, (cy1 - cy0) * 1.02, ch * 0.09), TRIM)   # viền mái
    nwin = 2 if L < 30 else 3
    for k in range(nwin):
        yk = cy0 + (k + 0.5) * (cy1 - cy0) / nwin
        for s in (-1, 1):
            window(bm, (s * (cw / 2 + 0.02), yk, fb + ch * 0.58), (s, 0, 0), (cy1 - cy0) / nwin * 0.5, ch * 0.36)
            bx = Vector((s * (cw / 2 + ch * 0.09), yk, fb + ch * 0.32))   # bồn hoa dưới cửa sổ
            box(bm, bx, (ch * 0.16, (cy1 - cy0) / nwin * 0.56, ch * 0.12), WOOD)
            ball(bm, bx + Vector((0, 0, ch * 0.08)), ch * 0.07, FOLIAGE, s=(1, (cy1 - cy0) / nwin * 3.6 / ch, 0.8), seg=6)
            for f in range(3):
                pf = bx + Vector((s * ch * 0.03, ((f - 1) * 0.36) * (cy1 - cy0) / nwin * 0.5, ch * 0.15))
                ball(bm, pf, ch * 0.035, FRUIT if f != 1 else EYEW, seg=4)
    box(bm, (0, cy0 - 0.02, fb + ch * 0.4), (cw * 0.3, 0.08, ch * 0.72), WOOD)          # cửa
    for k in (-1, 1):
        box(bm, (k * cw * 0.16, cy0 - 0.06, fb + ch * 0.4), (ch * 0.06, 0.06, ch * 0.78), TRIM)
    box(bm, (0, cy0 - 0.06, fb + ch * 0.79), (cw * 0.36, 0.06, ch * 0.06), TRIM)
    disc(bm, (0, cy0 - 0.08, fb + ch * 0.56), ch * 0.08, (0, 1, 0), GLASS, seg=10, depth=0.04)
    torus(bm, (0, cy0 - 0.1, fb + ch * 0.56), (0, 1, 0), ch * 0.085, ch * 0.015, BRONZE, segM=10, segm=3)
    ball(bm, (cw * 0.1, cy0 - 0.12, fb + ch * 0.36), ch * 0.025, BRONZE, seg=6)
    sk = Vector((0, (cy0 + cy1) / 2, zt + ch * 0.12))   # giếng trời trên mái
    box(bm, sk, (cw * 0.382, (cy1 - cy0) * 0.382, ch * 0.22), WOOD)
    for s in (-1, 1):
        box(bm, sk + Vector((s * cw * 0.09, 0, ch * 0.14)), (cw * 0.2, (cy1 - cy0) * 0.36, ch * 0.03), GLASS, rot=Matrix.Rotation(s * 0.38, 3, "Y"))
    done(ten + "_Cabin", bm)

    # ── nắp hầm lưới gỗ có gờ
    bm = bmesh.new()
    hy0 = Y(p["masts"][0] - 0.07)
    box(bm, (0, hy0, fb + 0.06), (B * 0.24, B * 0.24, 0.14), TRIM)
    for k in range(5):
        u = (k - 2) / 5 * B * 0.22
        box(bm, (u, hy0, fb + 0.15), (B * 0.02, B * 0.22, 0.04), BOTTOM)
        box(bm, (0, hy0 + u, fb + 0.15), (B * 0.22, B * 0.02, 0.04), BOTTOM)
    done(ten + "_Hatch", bm)

    # ── thùng gỗ, hòm hàng, cuộn dây, tời neo (capstan)
    bm = bmesh.new()
    rb = B * 0.055; hb = rb * 2.618
    for k in range(p["thung"]):
        s = -1 if k % 2 == 0 else 1
        row = k // 2
        barrel(bm, (s * (cw * 0.36 + row * rb * 2.2), cy0 - rb * 1.4, fb), rb, hb)
    if p["thung"] >= 3:   # một thùng nằm ngang
        lathe(bm, (cw * 0.3 - hb / 2, cy0 - rb * 3.8, fb + rb * 0.9), (1, 0, 0),
              [(rb * 0.8, 0), (rb, hb / 2), (rb * 0.8, hb)], WOOD, seg=8)
    gap = (p["masts"][0] + p["masts"][1]) / 2 if len(p["masts"]) > 1 else 0.24
    sz = B * 0.1
    for k in range(p["hop"]):
        g = gap + (k - (p["hop"] - 1) / 2) * 0.03
        crate(bm, (((k % 2) - 0.5) * sz * 1.2, Y(g), fb + sz / 2), sz)
    if p["hop"] >= 3:
        crate(bm, (-sz * 0.6, Y(gap), fb + sz * 1.5), sz * 0.85)
    for j in range(min(p["cuon"], len(p["masts"]))):   # cuộn dây quanh chân cột
        coil(bm, (0, Y(p["masts"][j]), fb), L * 0.024, L * 0.004)
    if len(p["masts"]) > 1:   # tời neo
        cyc = Y(0.535)
        lathe(bm, (0, cyc, fb), (0, 0, 1), [(B * 0.07, 0), (B * 0.07, fb * 0.08), (B * 0.045, fb * 0.12), (B * 0.04, fb * 0.3),
                                            (B * 0.06, fb * 0.34), (B * 0.06, fb * 0.4)], WOOD, seg=8,
              mats=[WOOD, IRON, WOOD, WOOD, BRONZE])
        for k in range(4):
            a = k * math.pi / 2
            rod(bm, (0, cyc, fb * 1.37), (math.cos(a) * B * 0.15, cyc + math.sin(a) * B * 0.15, fb * 1.37), B * 0.008, WOOD, seg=4)
    done(ten + "_Cargo", bm)

    # ── bánh lái nhiều căm: vành gỗ + vành đồng, căm tiện thò ra làm tay cầm, trụ đỡ
    bm = bmesh.new()
    wy, wz, wr = Y(0.81), zt + fb * 0.5, fb * 0.32
    box(bm, (0, wy + wr * 0.4, (zt + wz) / 2), (wr * 0.36, wr * 0.36, wz - zt), WOOD)
    box(bm, (0, wy + wr * 0.4, zt + 0.04), (wr * 0.6, wr * 0.6, 0.08), BRONZE)
    torus(bm, (0, wy, wz), (0, 1, 0), wr, wr * 0.065, WOOD, segM=12, segm=3)
    torus(bm, (0, wy, wz), (0, 1, 0), wr * 0.5, wr * 0.04, BRONZE, segM=10, segm=3)
    nc = p["cam"]
    for k in range(nc):
        a = k * 2 * math.pi / nc
        dv = Vector((math.cos(a), 0, math.sin(a)))
        rod(bm, Vector((0, wy, wz)) + dv * wr * 0.12, Vector((0, wy, wz)) + dv * wr * 1.02, wr * 0.035, WOOD, seg=4, cap=False)
        lathe(bm, Vector((0, wy, wz)) + dv * wr * 1.02, dv, [(wr * 0.05, 0), (wr * 0.08, wr * 0.12), (wr * 0.05, wr * 0.24), (0, wr * 0.3)],
              WOOD, seg=4, cap0=False)
    disc(bm, (0, wy, wz), wr * 0.16, (0, 1, 0), BRONZE, seg=10, depth=wr * 0.3)
    done(ten + "_SteeringWheel", bm)

    # ── mỏ neo + xích + lỗ xích đồng (mạn trái; tàu lớn cả hai mạn)
    bm = bmesh.new()
    for s in ((1,) if p["neo"] == 1 else (1, -1)):
        ax, ay = s * half_width(0.14, B) * 1.08, Y(0.14)
        ring = anchor(bm, (ax, ay, fb * 0.62), fb * 0.82)
        hawse = Vector((s * half_width(0.06, B) * 1.07, Yr(0.06, sheer(0.06, fb) - fb * 0.25), sheer(0.06, fb) - fb * 0.25))
        disc(bm, hawse, fb * 0.07, (s, -0.3, 0), BRONZE, seg=10, depth=fb * 0.05)
        chain(bm, ring, hawse, fb * 0.22, fb * 0.13)
    done(ten + "_Anchor", bm)

    # ── cột buồm chính, buồm vuông nhiều tầng, đài canh, cờ, dây chằng + thang dây, ròng rọc, dây kéo trục
    H = L * 0.68
    flag_pos = None
    tiers = {2: [(0.2, 0.36, 1.0), (0.6, 0.22, 0.786)],
             3: [(0.2, 0.3, 1.0), (0.53, 0.185, 0.786), (0.745, 0.115, 0.618)]}[p["tang"]]
    for j, tm in enumerate(p["masts"]):
        y = Y(tm); z0 = fb
        cao = H * (1.0 if j == 0 else 0.86)
        bm = bmesh.new()
        rod(bm, (0, y, z0), (0, y, z0 + cao), L * 0.012, WOOD, seg=10, r2=L * 0.008)
        for k in range(3):
            disc(bm, (0, y, z0 + cao * (0.1 + 0.12 * k)), L * 0.014, (0, 0, 1), IRON, seg=10, depth=0.12)
        w = B * 1.3
        for (a, hh, wk) in tiers:
            zy = z0 + cao * (a + hh)
            hw = w * wk * 0.56
            rod(bm, (-hw, y - 0.25, zy), (hw, y - 0.25, zy), L * 0.007, WOOD, seg=6, r2=L * 0.0045)
            for s in (-1, 1):   # ròng rọc ở đầu trục
                ball(bm, (s * hw * 0.94, y - 0.25, zy - L * 0.006), L * 0.006, WOOD, s=(0.7, 0.7, 1.2), seg=4)
            if a < 0.3:   # dây kéo trục buồm thấp về phía đuôi
                for s in (-1, 1):
                    tb = min(tm + 0.16, 0.72)
                    path(bm, [(s * hw * 0.94, y - 0.25, zy - L * 0.01), (s * half_width(tb, B) * 0.965, Y(tb), sheer(tb, fb) + hr)], L * 0.0018, ROPE, seg=3)
        if p["tang"] == 3:   # sàn đài giữa cột
            disc(bm, (0, y, z0 + cao * 0.515), B * 0.12, (0, 0, 1), WOOD, seg=10, depth=0.1)
        done(f"{ten}_Mast_Main_{j}", bm)
        bm = bmesh.new()
        for ti, (a, hh, wk) in enumerate(tiers):
            sail_square(bm, 0, y - 0.3, z0 + cao * a, w * wk, cao * hh, B * (0.2 if ti == 0 else 0.13 if ti == 1 else 0.09), emblem=(ti == 0 and j == 0))
        done(f"{ten}_Sail_Main_{j}", bm)
        if j == 0:
            bm = bmesh.new()
            lathe(bm, (0, y, z0 + cao * 0.9), (0, 0, 1), [(L * 0.03, 0), (L * 0.042, cao * 0.03), (L * 0.046, cao * 0.06), (L * 0.05, cao * 0.065)],
                  WOOD, seg=12, mats=[WOOD, WOOD, TRIM])
            for k in range(8):
                a = k * math.pi / 4
                rod(bm, (math.cos(a) * L * 0.046, y + math.sin(a) * L * 0.046, z0 + cao * 0.96),
                    (math.cos(a) * L * 0.046, y + math.sin(a) * L * 0.046, z0 + cao * 0.99), L * 0.002, TRIM, seg=3, cap=False)
            path(bm, [(math.cos(k * math.pi / 4) * L * 0.046, y + math.sin(k * math.pi / 4) * L * 0.046, z0 + cao * 0.99) for k in range(9)],
                 L * 0.0026, TRIM, seg=3)
            done(ten + "_CrowNest", bm)
            flag_pos = Vector((L * 0.035, y, z0 + cao + fb * 0.3))
            bm = bmesh.new()
            for k in range(4):  # cờ vẫy (màu đội)
                x0, x1 = k * L * 0.018, (k + 1) * L * 0.018
                vs = [bm.verts.new((x0, y + math.sin(k) * 0.15, z0 + cao - fb * 0.1)), bm.verts.new((x1, y + math.sin(k + 1) * 0.15, z0 + cao - fb * 0.1)),
                      bm.verts.new((x1, y + math.sin(k + 1) * 0.15, z0 + cao + fb * 0.6)), bm.verts.new((x0, y + math.sin(k) * 0.15, z0 + cao + fb * 0.6))]
                bm.faces.new(vs).material_index = FLAG
            ball(bm, (0, y, z0 + cao + fb * 0.66), L * 0.01, BRONZE, seg=8)
            rod(bm, (0, y, z0 + cao), (0, y, z0 + cao + fb * 0.62), L * 0.004, WOOD, seg=5)
            done(ten + "_Flag", bm)
        else:
            bm = bmesh.new()
            ball(bm, (0, y, z0 + cao + L * 0.006), L * 0.009, BRONZE, seg=8)
            pennant(bm, (0, y, z0 + cao - fb * 0.05), L * 0.1, fb * 0.2)
            done(f"{ten}_Pennant_{j}", bm)
        # dây chằng 3 sợi mỗi mạn + thang dây (ratline) + quả ròng rọc chết (deadeye) ở mạn
        bm = bmesh.new()
        top = Vector((0, y, z0 + cao * 0.5))
        for s in (-1, 1):
            feet = []
            for dy in (-0.04, 0.0, 0.04):
                t = tm + dy
                f = Vector((s * half_width(t, B) * 1.04, Y(t), sheer(t, fb) + rail * 0.6))
                feet.append(f)
                path(bm, [top, f], L * 0.0022, ROPE, seg=3)
                disc(bm, f, L * 0.006, (s, 0, 0), WOOD, seg=6, depth=L * 0.003)
            for r in range(1, 9):
                u = r / 9.5
                path(bm, [ft.lerp(top, u) for ft in feet], L * 0.0014, ROPE, seg=3)
        path(bm, [Vector((0, y, z0 + cao * 0.92)), top], L * 0.0018, ROPE, seg=3)
        done(f"{ten}_Rigging_{j}", bm)
    if len(p["masts"]) > 1:   # dây néo giữa hai cột
        bm = bmesh.new()
        path(bm, [(0, Y(p["masts"][1]), fb + H * 0.86 * 0.92), (0, Y(p["masts"][0]), fb + H * 0.5)], L * 0.0022, ROPE, seg=3)
        done(ten + "_Rigging_Stay", bm)

    # ── cột sau + buồm tam giác sọc + cờ đuôi nheo
    bm = bmesh.new()
    ym = Y(p["mizzen"]); zm = zp; hm = H * 0.62 - (zp - zt)
    rod(bm, (0, ym, zm), (0, ym, zm + hm), L * 0.009, WOOD, seg=8)
    top, foot, boomEnd = (0, ym - 0.2, zm + hm * 0.98), (0, ym - 0.2, zm + hm * 0.16), (B * 0.5, ym - L * 0.2, zm + hm * 0.55)
    rod(bm, top, boomEnd, L * 0.006, WOOD)
    ball(bm, (0, ym, zm + hm + L * 0.005), L * 0.008, BRONZE, seg=8)
    pennant(bm, (0, ym, zm + hm - fb * 0.05), L * 0.08, fb * 0.16)
    path(bm, [(0, ym, zm + hm * 0.95), (0, Y(t1) + L * 0.01, zl - hr * 0.1)], L * 0.002, ROPE, seg=3)
    done(ten + "_Mast_Mizzen", bm)
    bm = bmesh.new(); sail_tri(bm, top, boomEnd, foot, 8, (0, -1, 0), 0.6)
    done(ten + "_Sail_Mizzen", bm)

    # ───── pháo (bệ xoay + nòng ngóc + đầu nòng) và socket — GIỮ NGUYÊN vị trí/hướng/số lượng
    mounts = []   # (vị trí bệ, yaw nghỉ độ, socket)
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
        box(bmT, (0, 0.2 * co, 0.46 * co), (0.86 * co, 0.7 * co, 0.14 * co), WOOD)          # bậc má pháo
        for sx in (-1, 1):
            for sy in (-1, 1):
                disc(bmT, (sx * 0.55 * co, sy * 0.42 * co, 0.18 * co), 0.2 * co, (1, 0, 0), BRONZE, seg=8, depth=0.1 * co)
        cann = obj_from(f"Cannon_{i}", bmT, M, root, coll)
        cann.location = pos
        cann.rotation_euler = (0, 0, math.radians(yaw))   # nòng mặc định chỉ về -Y; yaw quay sang mạn
        bmN = bmesh.new()
        rod(bmN, (0, 0.35 * co, 0), (0, -dai + 0.35 * co, 0), 0.2 * co, IRON, seg=10, r2=0.15 * co)
        rod(bmN, (0, -dai + 0.45 * co, 0), (0, -dai + 0.25 * co, 0), 0.21 * co, BRONZE, seg=10)
        for u in (0.25, 0.55):   # đai nòng (vòng hở nắp → rẻ)
            yy = 0.35 * co - dai * u
            rod(bmN, (0, yy + 0.04 * co, 0), (0, yy - 0.04 * co, 0), (0.2 - 0.05 * u) * co + 0.02 * co, BRONZE, seg=10, cap=False)
        ball(bmN, (0, 0.38 * co, 0), 0.2 * co, IRON, seg=8)
        barrel_o = obj_from(f"Cannon_{i}_Barrel", bmN, M, cann, coll)
        barrel_o.location = (0, 0, 0.55 * co)
        muz = empty(f"Cannon_{i}_Muzzle", (0, -dai + 0.3 * co, 0), barrel_o, coll, 0.2)
        bpy.context.view_layer.update()
        empty(sock, muz.matrix_world.translation, root, coll, 0.3)

    empty("socket_camera_follow", (0, Y(0.9), zt + L * 0.3), root, coll)
    empty("socket_mast_flag", flag_pos, root, coll)
    empty("socket_wake_particles", (0, Y(1.0), 0), root, coll)

    # thống kê tam giác
    bpy.context.view_layer.update()
    tris = sum(sum(len(pg.vertices) - 2 for pg in o.data.polygons) for o in coll.objects if o.type == "MESH")

    # .blend giữ bản tách từng bộ phận (để sửa); FBX cho game gộp mọi phần đứng yên thành 1 lưới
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
    nvl = len(than.data.materials)
    allmats = {m.name for o in coll.objects if o.type == "MESH" for m in o.data.materials}

    # ảnh xem trước: 3/4 và ngang mạn, nền trời
    try: sc.render.engine = "BLENDER_EEVEE_NEXT"
    except TypeError: sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 1280, 1040
    sc.view_settings.view_transform = "Standard"
    wld = bpy.data.worlds.new("w"); sc.world = wld
    try:
        wld.use_nodes = True
        bg = wld.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.62, 0.82, 0.95, 1); bg.inputs[1].default_value = 1.0
    except Exception: pass
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sun.data.energy = 3.6
    sun.rotation_euler = (0.75, 0.15, -0.7); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"
    for ten_anh, d, sc_, ctr in (("34", Vector((-0.8, -0.62, 0.42)), 1.32, Vector((0, -L * 0.04, L * 0.33))),
                                 ("ngang", Vector((1, 0, 0.06)), 1.5, Vector((0, -L * 0.09, L * 0.33)))):
        cam.data.ortho_scale = L * sc_
        d = d.normalized()
        cam.location = ctr + d * L * 3
        cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(XEM, f"{ten}_{ten_anh}.png")
        bpy.ops.render.render(write_still=True)
    print("TAU", ten, "L", L, "B", round(B, 2), "fb", round(fb, 2), "tris", tris, "phao", len(mounts),
          "vatlieu_body", nvl, "vatlieu_tong", len(allmats), "->", fbx)
    print("  PHAN", ", ".join(f"{k}:{v}" for k, v in sorted(phan.items(), key=lambda kv: -kv[1])))


CHON = os.environ.get("TAU_CHON")   # chạy thử 1 tàu: TAU_CHON=KhuTruc
for k, v in LOP.items():
    if CHON and k != CHON: continue
    build(k, v)
