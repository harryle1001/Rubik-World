# bike_lib.py — thư viện dựng vỏ xe đạp bằng hình học (Blender 5.3, chạy -b). Dựng TAY từ concept, không AI ảnh→3D.
# Toạ độ viết theo HỆ XE trong game (m, Y lên, đầu xe +Z, bên xích = −X); khi tạo lưới đổi sang Blender (x, −z, y) để
# glTF (+Y up) xuất ra đúng hệ xe. Mỗi node (frame/steer/wheel0..2/crank/stand) là 1 object, gốc toạ độ = gốc xe.
# 1 vật liệu/xe: atlas bảng màu 1024 px (ô 64 px), vài ô có vân (gỗ, xích, băng quấn, da, vải) chiếu UV theo hộp bao chi tiết.
import bpy, bmesh, math, os, sys, json
import numpy as np
from mathutils import Vector, Matrix, Euler

PHI = 1.61803
CELL, ATLAS = 64, 1024
NC = ATLAS // CELL  # 16 ô mỗi hàng


def V(*a):
    return Vector(a[0]) if len(a) == 1 else Vector(a)


def g2b(p):
    return (p[0], -p[2], p[1])


def hexrgb(h):
    h = h.lstrip('#')
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


# ------------------------------------------------------------------ atlas bảng màu
class Atlas:
    """Ô màu phẳng + ô có vân. key → (ô, kiểu). Vẽ bằng numpy rồi lưu PNG."""
    def __init__(self, colors):
        self.keys = {}
        self.img = np.ones((ATLAS, ATLAS, 3), np.float32)
        rng = np.random.default_rng(7)
        for i, (k, spec) in enumerate(colors.items()):
            col, kind = (spec, 'flat') if isinstance(spec, str) else spec
            cx, cy = i % NC, i // NC
            self.keys[k] = (cx, cy, kind)
            c = np.array(hexrgb(col), np.float32)
            y0, x0 = cy * CELL, cx * CELL
            t = np.ones((CELL, CELL, 1), np.float32)
            yy, xx = np.mgrid[0:CELL, 0:CELL] / CELL
            if kind == 'wood':      # vân gỗ chạy theo u (ngang ô)
                g = 0.88 + 0.08 * np.sin(yy * 38 + np.sin(xx * 6) * 1.6) + 0.05 * rng.standard_normal((CELL, CELL)) * 0.4
                t = g[..., None]
            elif kind == 'chain':   # mắt xích theo u
                g = np.where((np.floor(xx * 16) % 2 == 0) & (np.abs(yy - 0.5) < 0.3), 1.25, 0.8)
                t = g[..., None]
            elif kind == 'tape':    # băng quấn ghi đông chéo
                g = 0.85 + 0.15 * (np.sin((xx * 2 + yy) * 40) > 0)
                t = g[..., None]
            elif kind == 'leather':
                g = 0.92 + 0.1 * (1 - yy) + 0.03 * rng.standard_normal((CELL, CELL))
                t = g[..., None]
            elif kind == 'canvas':
                g = 0.94 + 0.04 * ((np.floor(xx * 32) + np.floor(yy * 32)) % 2) + 0.02 * np.sin(yy * 20)
                t = g[..., None]
            elif kind == 'grad':    # sơn bóng: sáng nhẹ giữa ô
                g = 0.95 + 0.1 * np.exp(-((yy - 0.35) ** 2) / 0.05)
                t = g[..., None]
            self.img[y0:y0 + CELL, x0:x0 + CELL] = np.clip(c * t, 0, 1)

    def uv(self, key, u=0.5, v=0.5):
        cx, cy, kind = self.keys[key]
        m = 4 / CELL  # chừa viền 4 px
        uu = (cx + m + (1 - 2 * m) * u) / NC
        vv = 1 - (cy + m + (1 - 2 * m) * v) / NC
        return (uu, vv)

    def textured(self, key):
        return self.keys[key][2] != 'flat'

    def save(self, path):
        img = bpy.data.images.new(os.path.basename(path), ATLAS, ATLAS, alpha=False)
        px = np.ones((ATLAS, ATLAS, 4), np.float32)
        px[..., :3] = self.img[::-1]   # Blender lưu từ dưới lên
        img.pixels.foreach_set(px.ravel())
        img.filepath_raw = path
        img.file_format = 'PNG'
        img.save()
        return img


# ------------------------------------------------------------------ lưới tích luỹ
class Part:
    """Tích luỹ đỉnh/mặt (hệ xe game) + khoá màu mỗi mặt + cờ mịn, rồi tạo object Blender."""
    def __init__(self, name, atlas):
        self.name, self.atlas = name, atlas
        self.v, self.f, self.fk, self.fs, self.fuv = [], [], [], [], []

    def _add(self, verts, faces, key, smooth, uvs=None):
        o = len(self.v)
        self.v += [tuple(p) for p in verts]
        for i, fc in enumerate(faces):
            self.f.append([o + j for j in fc]); self.fk.append(key); self.fs.append(smooth)
            self.fuv.append(uvs[i] if uvs else None)

    def tris(self):
        return sum(len(f) - 2 for f in self.f)

    def build(self, mat):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata([g2b(p) for p in self.v], [], self.f)
        me.update()
        uvl = me.uv_layers.new(name='UVMap')
        for pi, poly in enumerate(me.polygons):
            poly.use_smooth = self.fs[pi]
            key, fuv = self.fk[pi], self.fuv[pi]
            for li, lidx in enumerate(poly.loop_indices):
                uvl.data[lidx].uv = self.atlas.uv(key, *fuv[li]) if fuv else self.atlas.uv(key)
        me.materials.append(mat)
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def _texuv(verts, faces, tex):
    """UV chiếu hộp trong hộp bao chi tiết: trục dài nhất của mặt chiếu → u (vân gỗ chạy dọc tấm)."""
    if not tex:
        return None
    a = np.array([tuple(p) for p in verts]); lo, hi = a.min(0), a.max(0); span = np.maximum(hi - lo, 1e-6)
    out = []
    for fc in faces:
        p = [Vector(verts[j]) for j in fc]
        n = (p[1] - p[0]).cross(p[2] - p[0])
        ax = int(np.argmax(np.abs(np.array(n))))
        rest = [i for i in range(3) if i != ax]
        rest.sort(key=lambda i: -span[i])
        out.append([((verts[j][rest[0]] - lo[rest[0]]) / span[rest[0]], (verts[j][rest[1]] - lo[rest[1]]) / span[rest[1]]) for j in fc])
    return out


# ------------------------------------------------------------------ hình cơ bản
def catmull(pts, n=4):
    """Nội suy Catmull-Rom đi qua mọi điểm điều khiển (n đoạn con mỗi khúc)."""
    P = [V(p) for p in pts]
    if len(P) < 3 or n <= 1:
        return P
    out = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(P[-1])
    return out


def _frames(path, closed=False, up=None):
    T = []
    n = len(path)
    for i in range(n):
        if closed:
            d = path[(i + 1) % n] - path[i - 1]
        else:
            d = path[min(i + 1, n - 1)] - path[max(i - 1, 0)]
        T.append(d.normalized() if d.length > 1e-9 else Vector((0, 0, 1)))
    ref = V(up) if up else (Vector((1, 0, 0)) if abs(T[0].x) < 0.9 else Vector((0, 1, 0)))
    N = (ref - T[0] * ref.dot(T[0])).normalized()
    F = []
    for i in range(n):
        if i:
            N = (N - T[i] * N.dot(T[i]))
            N = N.normalized() if N.length > 1e-9 else F[-1][0]
        F.append((N.copy(), T[i].cross(N).normalized()))
    return F


def sweep(P, path, profile, key, closed=False, closed_prof=True, smooth=True, caps=False, frames=None, up=None, scale=None, tex=False):
    """Quét mặt cắt 2D (n,b) dọc đường path. scale: list hệ số bán kính từng điểm."""
    path = [V(p) for p in path]
    fr = frames or _frames(path, closed, up)
    verts, faces = [], []
    m = len(profile)
    for i, p in enumerate(path):
        s = scale[i] if scale else 1.0
        Nn, Bb = fr[i]
        for (a, b) in profile:
            verts.append(p + Nn * (a * s) + Bb * (b * s))
    rings = len(path)
    segs = rings if closed else rings - 1
    pm = m if closed_prof else m - 1
    for i in range(segs):
        i2 = (i + 1) % rings
        for j in range(pm):
            j2 = (j + 1) % m
            faces.append([i * m + j, i * m + j2, i2 * m + j2, i2 * m + j])
    if caps and not closed:
        for idx, i in ((0, 0), (1, rings - 1)):
            c = len(verts); verts.append(path[i])
            for j in range(m):
                j2 = (j + 1) % m
                faces.append([c, i * m + j2, i * m + j] if idx == 0 else [c, i * m + j, i * m + j2])
    P._add(verts, faces, key, smooth, _texuv(verts, faces, tex))


def circ(r, n, rb=None, a0=0.0):
    rb = r if rb is None else rb
    return [(r * math.cos(a0 + 2 * math.pi * k / n), rb * math.sin(a0 + 2 * math.pi * k / n)) for k in range(n)]


def tube(P, pts, r, key, seg=6, sub=3, caps=False, up=None, scale=None):
    path = catmull(pts, sub) if len(pts) > 2 else [V(p) for p in pts]
    if scale and len(scale) != len(path):   # nội suy hệ số theo chiều dài
        scale = [scale[0] + (scale[-1] - scale[0]) * i / (len(path) - 1) for i in range(len(path))]
    sweep(P, path, circ(r, seg, a0=math.pi / seg), key, caps=caps, up=up, scale=scale)


def rod(P, a, b, r, key, seg=3):
    sweep(P, [V(a), V(b)], circ(r, seg), key, smooth=seg > 3)


def box(P, c, size, key, rot=(0, 0, 0), tex=False, taper=1.0):
    sx, sy, sz = [s / 2 for s in size]
    R = Euler(rot, 'XYZ').to_matrix()
    pts = []
    for z in (-sz, sz):
        k = taper if z > 0 else 1.0
        for (x, y) in ((-sx, -sy), (sx, -sy), (sx, sy), (-sx, sy)):
            pts.append(V(c) + R @ Vector((x * k, y * k, z)))
    faces = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
    P._add(pts, faces, key, False, _texuv(pts, faces, tex))


def cyl(P, a, b, r, key, seg=8, caps=True, r2=None, smooth=True):
    a, b = V(a), V(b)
    scale = None if r2 is None else [1.0, r2 / r]
    sweep(P, [a, b], circ(r, seg), key, caps=caps, smooth=smooth, scale=scale)


def ellipsoid(P, c, rx, ry, rz, key, nu=8, nv=5, rot=(0, 0, 0), cut=None):
    """cut: bỏ phần z > cut*rz (ví dụ chao đèn mở phía trước)."""
    R = Euler(rot, 'XYZ').to_matrix()
    verts, faces = [], []
    rows = []
    for i in range(nv + 1):
        th = math.pi * i / nv
        ring = []
        for j in range(nu):
            ph = 2 * math.pi * j / nu
            p = Vector((rx * math.sin(th) * math.cos(ph), ry * math.sin(th) * math.sin(ph), rz * math.cos(th)))
            ring.append(len(verts)); verts.append(V(c) + R @ p)
        rows.append(ring)
    for i in range(nv):
        for j in range(nu):
            j2 = (j + 1) % nu
            faces.append([rows[i][j], rows[i][j2], rows[i + 1][j2], rows[i + 1][j]])
    P._add(verts, faces, key, True)


def arc(c, R, a0, a1, n, x=0.0):
    """Cung trong mặt phẳng y-z quanh trục X (a=0 hướng +Z đầu xe, a=90° hướng lên)."""
    c = V(c)
    return [c + Vector((x, R * math.sin(a0 + (a1 - a0) * k / n), R * math.cos(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]


def arc_frames(c, pts):
    c = V(c)
    out = []
    for p in pts:
        d = p - c; d.x = 0
        out.append((d.normalized(), Vector((1, 0, 0))))
    return out


def ring_x(P, c, R, prof, key, n=24, a0=0.0, a1=2 * math.pi, closed=True, smooth=True, closed_prof=True, tex=False):
    pts = arc(c, R, 0, 2 * math.pi * (n - 1) / n, n - 1) if closed else arc(c, R, a0, a1, n)
    sweep(P, pts, prof, key, closed=closed, closed_prof=closed_prof, smooth=smooth, frames=arc_frames(c, pts), tex=tex)


def helix(P, base, r, h, turns, key, wire=0.004, n=8):
    pts = []
    N = int(turns * n)
    for k in range(N + 1):
        a = 2 * math.pi * k / n
        pts.append(V(base) + Vector((r * math.cos(a), h * k / N, r * math.sin(a))))
    sweep(P, pts, circ(wire, 3), key, smooth=False)


def loft(P, secs, key, n=10, ex=2.5, flat_bottom=False, caps=True, tex=False, plane="xy"):
    """secs: [(tâm, nửa rộng x, nửa cao y)] dọc trục; mặt cắt siêu elip (ex) — yên xe, vỏ ghế."""
    verts, faces = [], []
    for (c, rx, ry) in secs:
        for j in range(n):
            a = 2 * math.pi * j / n
            ca, sa = math.cos(a), math.sin(a)
            x = rx * math.copysign(abs(ca) ** (2 / ex), ca)
            y = ry * math.copysign(abs(sa) ** (2 / ex), sa)
            if flat_bottom and y < 0:
                y *= 0.35
            verts.append(V(c) + (Vector((x, y, 0)) if plane == 'xy' else Vector((x, 0, y))))
    m = len(secs)
    for i in range(m - 1):
        for j in range(n):
            j2 = (j + 1) % n
            faces.append([i * n + j, i * n + j2, (i + 1) * n + j2, (i + 1) * n + j])
    if caps:
        faces.append(list(range(n))[::-1])
        faces.append([(m - 1) * n + j for j in range(n)])
    P._add(verts, faces, key, True, _texuv(verts, faces, tex))


def toothed(P, c, R, teeth, depth, thick, key, rin=None, x=0.0):
    """Đĩa răng (vành có răng) trong mặt phẳng y-z, dày theo X."""
    c = V(c)
    rin = rin if rin is not None else R * 0.78
    n = teeth * 2
    outer = []
    for k in range(n):
        a = 2 * math.pi * k / n
        rr = R + (depth if k % 2 == 0 else 0)
        outer.append((rr * math.sin(a), rr * math.cos(a)))
    inner = [(rin * math.sin(2 * math.pi * k / n), rin * math.cos(2 * math.pi * k / n)) for k in range(n)]
    verts = []
    for xo in (-thick / 2, thick / 2):
        for (y, z) in outer:
            verts.append(c + Vector((x + xo, y, z)))
        for (y, z) in inner:
            verts.append(c + Vector((x + xo, y, z)))
    faces = []
    A, B = 0, 2 * n  # mặt trái/phải: outer 0..n-1, inner n..2n-1
    for k in range(n):
        k2 = (k + 1) % n
        faces.append([A + k, A + k2, A + n + k2, A + n + k])
        faces.append([B + k, B + n + k, B + n + k2, B + k2])
        faces.append([A + k, B + k, B + k2, A + k2])
        faces.append([A + n + k, A + n + k2, B + n + k2, B + n + k])
    P._add(verts, faces, key, False)


# ------------------------------------------------------------------ cụm chi tiết xe đạp
def wheel(P, c, r, t, keys, spokes=28, seg=24, cog=False, rim_h=0.016, tire_w=None, hub_w=0.1, spoke_r=0.0036):
    """Bánh: lốp (mặt cắt elip) + vành chữ U + đùm 2 bích + nan chéo 2 bên (+ líp bên xích −X)."""
    c = V(c)
    tw = tire_w if tire_w else t * 0.9
    if 'wall' in keys:   # lốp 2 màu: mặt gai tối + hông lốp sáng (concept vẽ hông kem/xám)
        outer = [(t * math.cos(a), tw * math.sin(a)) for a in np.linspace(-1.75, 1.75, 4)]
        inner = [(t * math.cos(a), tw * math.sin(a)) for a in np.linspace(1.75, 2 * math.pi - 1.75, 3)]
        ring_x(P, c, r - 0.004, outer, keys['tire'], n=seg, closed_prof=False)
        ring_x(P, c, r - 0.004, inner, keys['wall'], n=seg, closed_prof=False)
    else:
        ring_x(P, c, r - 0.004, circ(t, 6, tw, a0=math.pi / 6), keys['tire'], n=seg)
    rimR = r - t * 0.9
    ring_x(P, c, rimR, [(-rim_h, -0.012), (0.004, -0.014), (0.004, 0.014), (-rim_h, 0.012)], keys['rim'], n=seg, smooth=False, closed_prof=False)
    cyl(P, c + Vector((-hub_w / 2, 0, 0)), c + Vector((hub_w / 2, 0, 0)), 0.018, keys['hub'], seg=6)
    for s in (-1, 1):
        cyl(P, c + Vector((s * hub_w * 0.36, 0, 0)), c + Vector((s * hub_w * 0.46, 0, 0)), 0.034, keys['hub'], seg=6)
    for k in range(spokes):
        a = 2 * math.pi * k / spokes
        s = 1 if k % 2 else -1
        a0 = a + s * 0.38 * (1 if (k // 2) % 2 else -1)
        hub = c + Vector((s * hub_w * 0.42, 0.03 * math.sin(a0), 0.03 * math.cos(a0)))
        tip = c + Vector((s * 0.003, (rimR - rim_h) * math.sin(a), (rimR - rim_h) * math.cos(a)))
        rod(P, hub, tip, spoke_r, keys['spoke'])
    cyl(P, c + Vector((-hub_w / 2 - 0.012, 0, 0)), c + Vector((hub_w / 2 + 0.012, 0, 0)), 0.007, keys['hub'], seg=6)  # trục
    if cog:
        toothed(P, c, 0.04, 7, 0.006, 0.012, keys['metal'], rin=0.016, x=-0.062)


def fender(P, c, R, w, a0, a1, key, n=14, stays=None, stay_key=None):
    """Chắn bùn: dải cong mặt cắt chữ U úp (rộng 2w) ôm lốp, từ góc a0 tới a1 (rad, 0=+Z, 90°=lên)."""
    prof = [(-0.012, -w), (-0.002, -w * 0.75), (0.004, -w * 0.3), (0.006, 0), (0.004, w * 0.3), (-0.002, w * 0.75), (-0.012, w)]
    pts = arc(c, R, a0, a1, n)
    sweep(P, pts, [(a, b) for (a, b) in prof], key, closed_prof=False, frames=arc_frames(c, pts))
    if stays:
        for a in stays:
            p = V(c) + Vector((0, R * math.sin(a), R * math.cos(a)))
            for s in (-1, 1):
                rod(P, V(c) + Vector((s * 0.058, 0, 0)), p + Vector((s * (w - 0.004), 0, 0)), 0.0042, stay_key or key)


def chain(P, ca, ra, cb, rb, key, x=-0.062):
    """Xích: bao lồi của đĩa (tâm ca, bk ra) và líp (cb, rb) trong mặt phẳng y-z — dải mắt xích kín."""
    ca, cb = V(ca), V(cb)
    pts = [(ca.z + ra * math.cos(a), ca.y + ra * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 24, endpoint=False)]
    pts += [(cb.z + rb * math.cos(a), cb.y + rb * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 12, endpoint=False)]
    pts = sorted(set(pts))
    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for q in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], q) <= 0: lo.pop()
        lo.append(q)
    for q in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], q) <= 0: up.pop()
        up.append(q)
    hull = lo[:-1] + up[:-1]
    loop = [Vector((x, y, z)) for (z, y) in hull]
    sweep(P, loop, [(-0.0045, -0.004), (0.0045, -0.004), (0.0045, 0.004), (-0.0045, 0.004)], key, closed=True, smooth=False, up=(1, 0, 0), tex=True)


def saddle(P, c, key, w=0.17, L=0.27, h=0.05, nose=0.05, rails_key=None, springs_key=None, spring_h=0.06, tilt=0.0):
    """Yên da: thân siêu elip phình sau thon mũi, mặt trên ở y = c.y + h/2 (khớp mốc yên)."""
    c = V(c)
    secs = []
    for k in range(7):
        t = k / 6
        z = c.z - L * 0.5 + L * t
        wx = (w / 2) * (1 - t) ** 0.35 * (1 - 0.55 * t) + (nose / 2) * t
        hy = h / 2 * (1 - 0.25 * t)
        yy = c.y - 0.004 * math.sin(t * math.pi) + tilt * (t - 0.5)
        secs.append((Vector((c.x, yy, z)), max(wx, nose / 2), hy))
    loft(P, secs, key, n=10, ex=3.0, flat_bottom=True, tex=True)
    if springs_key:
        for s in (-1, 1):
            helix(P, c + Vector((s * w * 0.3, -h / 2 - spring_h, -L * 0.28)), 0.016, spring_h, 3.0, springs_key, wire=0.0035, n=4)
    if rails_key:
        for s in (-1, 1):
            tube(P, [c + Vector((s * w * 0.3, -h / 2 - (spring_h if springs_key else 0.01), -L * 0.28)), c + Vector((s * 0.02, -h / 2 - 0.02, -0.02)), c + Vector((s * 0.012, -h / 2 - 0.005, L * 0.38))], 0.005, rails_key, seg=4, sub=3)


def lamp(P, c, keys, r=0.042, L=0.06, dirz=1.0, bracket_to=None):
    """Đèn pha tròn: thân côn + vành + kính vàng, hướng +Z (dirz=-1 hướng sau)."""
    c = V(c)
    cyl(P, c + Vector((0, 0, -dirz * L * 0.5)), c + Vector((0, 0, dirz * L * 0.45)), r * 0.72, keys['body'], seg=8, r2=r)
    cyl(P, c + Vector((0, 0, dirz * L * 0.45)), c + Vector((0, 0, dirz * L * 0.56)), r * 1.06, keys['rimc'], seg=8)
    cyl(P, c + Vector((0, 0, dirz * L * 0.56)), c + Vector((0, 0, dirz * L * 0.6)), r * 0.9, keys['lens'], seg=8)
    if bracket_to is not None:
        rod(P, c + Vector((0, -r * 0.6, 0)), bracket_to, 0.006, keys['rimc'], seg=4)


def bell(P, c, keys):
    c = V(c)
    ellipsoid(P, c + Vector((0, 0.012, 0)), 0.024, 0.016, 0.024, keys['bell'], nu=6, nv=3, rot=(math.pi / 2, 0, 0))
    cyl(P, c - Vector((0, 0.004, 0)), c + Vector((0, 0.008, 0)), 0.012, keys['bell'], seg=6)
    box(P, c + Vector((0.022, 0.012, 0)), (0.012, 0.006, 0.008), keys['bell'])


def city_bar(P, base, pivot, grips, keys, rise=0.07, lever=True, bell_side=1, cable_to=None, grip_len=0.115, bar_r=0.012, arch=0.042):
    """Ghi đông thành phố cong vểnh sau: pô-tăng từ base lên pivot, 2 nhánh cong vồng tới tay nắm (đúng mốc tay_nam)."""
    base, pivot = V(base), V(pivot)
    tube(P, [base, pivot], 0.0145, keys['metal'], seg=6)
    cyl(P, pivot + Vector((0, -0.012, 0)), pivot + Vector((0, 0.018, 0)), 0.02, keys['metal'], seg=8)  # đầu kẹp
    for g in grips:
        g = V(g); s = 1 if g.x > 0 else -1
        mid1 = pivot + Vector((s * 0.065, arch * 0.55, 0.014))
        mid2 = Vector((s * (abs(g.x) - 0.095), max(pivot.y, g.y) + arch, (pivot.z + g.z) / 2 + 0.022))
        gin = Vector((s * (abs(g.x) - grip_len * 0.52), g.y + 0.004, g.z + 0.014))
        tube(P, [pivot, mid1, mid2, gin], bar_r, keys['metal'], seg=6, sub=3)
        # tay nắm: tâm đúng mốc
        a, b = g + Vector((-s * grip_len / 2, 0, 0.006)), g + Vector((s * grip_len / 2, 0, -0.006))
        tube(P, [a, b], 0.018, keys['grip'], seg=6, caps=True)
        cyl(P, b, b + Vector((s * 0.008, 0, 0)), 0.02, keys['grip'], seg=6)
        if lever:   # tay phanh
            lb = gin + Vector((s * 0.0, -0.008, 0.02))
            tube(P, [lb, lb + Vector((s * 0.04, -0.02, 0.05)), lb + Vector((s * 0.1, -0.03, 0.055))], 0.0055, keys['metal'], seg=4, sub=2)
            box(P, gin + Vector((0, 0, 0.012)), (0.026, 0.02, 0.03), keys['metal'])
            if cable_to is not None:
                ct = V(cable_to)
                tube(P, [gin + Vector((0, -0.005, 0.015)), Vector((s * 0.065, gin.y - 0.035, gin.z + 0.035)), Vector((s * 0.025, (gin.y + ct.y) / 2, ct.z + 0.045)), ct + Vector((s * 0.015, 0, 0.02))], 0.0036, keys['cable'], seg=3, sub=2)
    if bell_side:
        g = V(grips[0] if (grips[0][0] > 0) == (bell_side > 0) else grips[1])
        s = 1 if g.x > 0 else -1
        bell(P, Vector((s * (abs(g.x) - 0.105), g.y + 0.035, g.z + 0.015)), keys)


def crankset(P, C, keys, ring_r=0.1, teeth=14, arm=0.17, pedal_x=0.15, ring_key='metal', double=False, spider=True, guard=False, ped_w=0.1):
    """Đùi đĩa: đĩa răng bên xích (−X) + chân nhện + 2 đùi ngược pha + bàn đạp phẳng có gai (khớp mốc chân: ±0.15, ±0.17)."""
    C = V(C)
    toothed(P, C, ring_r, teeth, 0.007, 0.007, keys[ring_key], rin=ring_r * 0.8, x=-0.065)
    if double:
        toothed(P, C, ring_r * 0.75, int(teeth * 0.7), 0.006, 0.006, keys[ring_key], rin=ring_r * 0.6, x=-0.054)
    if spider:
        for k in range(5):
            a = 2 * math.pi * k / 5
            box(P, C + Vector((-0.063, ring_r * 0.45 * math.sin(a), ring_r * 0.45 * math.cos(a))), (0.008, 0.018, ring_r * 0.85), keys[ring_key], rot=(-a, 0, 0))
    cyl(P, C + Vector((-0.075, 0, 0)), C + Vector((0.075, 0, 0)), 0.014, keys['metal'], seg=6)
    for s in (-1, 1):   # +X đùi hướng +Z ; −X đùi hướng −Z
        a = C + Vector((s * 0.08, 0, 0)); b = C + Vector((s * 0.085, 0, s * arm))
        tube(P, [a, b], 0.011, keys['crank'], seg=6, scale=[1.25, 0.85])
        cyl(P, b + Vector((-s * 0.004, 0, 0)), b + Vector((s * 0.03, 0, 0)), 0.006, keys['metal'], seg=6)
        pc = C + Vector((s * pedal_x, 0, s * arm))
        box(P, pc, (ped_w, 0.022, 0.07), keys['pedal'])
        for zz in (-0.032, 0.032):
            box(P, pc + Vector((0, 0.004, zz)), (ped_w, 0.03, 0.008), keys['crank'])
        box(P, pc + Vector((0, 0, s * 0.036)), (ped_w * 0.5, 0.012, 0.004), keys['reflect'])


def side_stand(P, C, keys, foot_x=0.10, foot_z=-0.24):
    """Chân chống bên (+X) DỰNG đúng code: trục (0.07, C.y−0.04, C.z−0.12) → bàn chân chạm đất y=0.0."""
    C = V(C)
    piv = Vector((0.07, C.y - 0.04, C.z - 0.12))
    foot = Vector((foot_x, 0.014, C.z + foot_z))
    box(P, piv, (0.026, 0.036, 0.045), keys['metal'])
    tube(P, [piv, piv + (foot - piv) * 0.5 + Vector((0.004, 0, 0)), foot], 0.0105, keys['metal'], seg=6, sub=2, scale=[1.2, 0.85])
    box(P, foot + Vector((0.002, -0.008, 0)), (0.042, 0.012, 0.065), keys['dark'])
    return piv


def center_stand(P, piv, fz, keys, spread=0.13):
    """Chân chống giữa 2 càng (bakfiets/mamachari), trục ở piv, bàn chân thanh ngang chạm đất y=0.0."""
    piv = V(piv); sy = piv.y
    for s in (-1, 1):
        tube(P, [piv + Vector((s * (spread * 0.77), 0, 0)), piv + Vector((s * (spread * 0.92), -sy * 0.55, fz * 0.6)), piv + Vector((s * spread, -sy + 0.012, fz))], 0.011, keys['dark'], seg=6, sub=2)
        box(P, piv + Vector((s * spread, -sy + 0.006, fz)), (0.03, 0.012, 0.06), keys['dark'])
    rod(P, piv + Vector((-spread, -sy + 0.03, fz)), piv + Vector((spread, -sy + 0.03, fz)), 0.009, keys['dark'], seg=6)
    cyl(P, piv + Vector((-spread * 0.85, 0, 0)), piv + Vector((spread * 0.85, 0, 0)), 0.016, keys['metal'], seg=8)


def rack(P, z0, z1, y, A, keys, key='frame', w=0.085, spring=False, stay_to=None, slats=3):
    """Baga sau: 2 thanh dọc + thanh ngang + chân chống xuống trục sau + giằng về cọc yên."""
    A = V(A)
    for s in (-1, 1):
        tube(P, [(s * w, y, z0), (s * w, y, z1)], 0.0085, keys[key], seg=4)
        tube(P, [(s * w, y, z0 + 0.03), (s * (w - 0.006), (y + A.y) / 2, A.z - 0.03), (s * 0.058, A.y, A.z)], 0.007, keys[key], seg=4, sub=2)
        tube(P, [(s * w, y, z1 - 0.04), (s * (w - 0.004), y - 0.03, z1 - 0.01), (s * 0.03, stay_to[1] if stay_to else 0.73, stay_to[2] if stay_to else -0.22)], 0.006, keys[key], seg=4, sub=2)
    for k in range(slats):
        z = z0 + (z1 - z0) * k / (slats - 1)
        tube(P, [(-w, y, z), (w, y, z)], 0.007, keys[key], seg=4)
    tube(P, [(-w, y, z0), (-w * 0.9, y - 0.004, z0 - 0.012), (w * 0.9, y - 0.004, z0 - 0.012), (w, y, z0)], 0.007, keys[key], seg=4, sub=2)
    if spring:
        tube(P, [(-w * 0.7, y + 0.012, z0 + 0.02), (0, y + 0.016, z0 + 0.03), (0, y + 0.014, z1 - 0.03)], 0.006, keys['metal'], seg=4, sub=2)


def taillight(P, c, keys, dirz=-1):
    c = V(c)
    box(P, c, (0.034, 0.05, 0.024), keys['red'])
    box(P, c + Vector((0, 0, -dirz * 0.016)), (0.026, 0.03, 0.02), keys['dark'])


# ------------------------------------------------------------------ dựng, kiểm, xuất, render
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(atlas_img, name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = False
    nt = m.node_tree
    b = nt.nodes.get('Principled BSDF')
    b.inputs['Roughness'].default_value = 0.82
    if 'Specular IOR Level' in b.inputs:
        b.inputs['Specular IOR Level'].default_value = 0.15
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = atlas_img; t.interpolation = 'Linear'
    nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m


def _compute_combined_vis(objs):
    """Tính che khuất BVH 6 hướng trên toàn bộ xe gộp chung rồi ghi c3d_vis_0 / c3d_vis_1 cho từng object."""
    sys.path.insert(0, 'E:/CLAUDE CODE/concept3d')
    import c3d
    from mathutils.bvhtree import BVHTree
    verts_all, polys_all, off = [], [], 0
    for o in objs:
        me = o.data; mw = o.matrix_world
        verts_all.extend([mw @ v.co for v in me.vertices])
        for p in me.polygons:
            polys_all.append(tuple(off + vi for vi in p.vertices))
        off += len(me.vertices)
    bvh = BVHTree.FromPolygons(verts_all, polys_all)
    lo = Vector((min(v.x for v in verts_all), min(v.y for v in verts_all), min(v.z for v in verts_all)))
    hi = Vector((max(v.x for v in verts_all), max(v.y for v in verts_all), max(v.z for v in verts_all)))
    eps = max(1e-3, (hi - lo).length * 1e-4)
    dirs = [Vector(c3d.VIEWS[v]['axis']) for v in c3d.VIEW_ORDER]
    for o in objs:
        me = o.data; mw = o.matrix_world
        nmat = mw.to_3x3().inverted_safe().transposed()
        for an in ('c3d_vis_0', 'c3d_vis_1'):
            if an in me.color_attributes:
                me.color_attributes.remove(me.color_attributes[an])
        a0 = me.color_attributes.new('c3d_vis_0', 'FLOAT_COLOR', 'CORNER')
        a1 = me.color_attributes.new('c3d_vis_1', 'FLOAT_COLOR', 'CORNER')
        b0 = np.ones((len(me.loops), 4), np.float32)
        b1 = np.ones((len(me.loops), 4), np.float32)
        vw = [mw @ v.co for v in me.vertices]
        for poly in me.polygons:
            nw = (nmat @ poly.normal).normalized()
            fc = mw @ poly.center
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index
                pt = vw[vi].lerp(fc, 0.12) + nw * eps
                vis = []
                for d in dirs:
                    if nw.dot(d) <= 1e-4:
                        vis.append(0.0); continue
                    _, _, hit_idx, hit_dist = bvh.ray_cast(pt, d)
                    vis.append(0.0 if (hit_idx is not None and hit_dist > eps * 0.5) else 1.0)
                b0[li, 0], b0[li, 1], b0[li, 2] = vis[0], vis[1], vis[2]
                b1[li, 0], b1[li, 1], b1[li, 2] = vis[3], vis[4], vis[5]
        a0.data.foreach_set('color', b0.ravel())
        a1.data.foreach_set('color', b1.ravel())
    return lo, hi


def _tag_flow_mask(parts, flow_keys, tube_keys=None):
    """Đánh dấu mức pha texture Flow (0.28 mảng lớn không bị che, 0.12 ống mảnh/mảng có lưới che) để giữ Atlas sạch đẹp."""
    if tube_keys is None:
        tube_keys = {'frame', 'body', 'white', 'fork', 'seat', 'guard'}
    for p in parts:
        ob = bpy.data.objects.get(p.name)
        if not ob:
            continue
        me = ob.data
        ca = me.color_attributes.new('c3d_flow_ok', 'FLOAT_COLOR', 'CORNER')
        buf = np.zeros((len(me.loops), 4), np.float32)
        if ob.name in ('frame', 'steer'):
            for pi, poly in enumerate(me.polygons):
                k = p.fk[pi]
                v = 0.06 if k in tube_keys else (0.25 if k in flow_keys else 0.0)
                for li in poly.loop_indices:
                    buf[li, 0] = buf[li, 1] = buf[li, 2] = v; buf[li, 3] = 1.0
        ca.data.foreach_set('color', buf.ravel())


def _dilate_fg(src_png, dst_png, tol=0.085, tol_int=0.055, iters=32):
    """Lấp toàn bộ nền kem #efe3c8 (cả viền ngoài lẫn khoang rỗng bên trong) bằng màu vật gần nhất để chiếu không dính vệt kem."""
    from PIL import Image
    im = Image.open(src_png).convert('RGB')
    a = np.asarray(im).astype(np.float32) / 255.0
    H, W = a.shape[:2]
    b = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = np.median(b, axis=0)
    dist = np.linalg.norm(a - bg, axis=2)
    near_bg = dist <= tol
    # Flood-fill nền từ viền ảnh + loại luôn khoang kem chuẩn bên trong
    vis = dist <= tol_int
    from collections import deque
    q = deque()
    for x in range(W):
        if near_bg[0, x] and not vis[0, x]: vis[0, x] = True; q.append((0, x))
        if near_bg[H - 1, x] and not vis[H - 1, x]: vis[H - 1, x] = True; q.append((H - 1, x))
    for y in range(1, H - 1):
        if near_bg[y, 0] and not vis[y, 0]: vis[y, 0] = True; q.append((y, 0))
        if near_bg[y, W - 1] and not vis[y, W - 1]: vis[y, W - 1] = True; q.append((y, W - 1))
    while q:
        y, x = q.popleft()
        for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= yy < H and 0 <= xx < W and near_bg[yy, xx] and not vis[yy, xx]:
                vis[yy, xx] = True; q.append((yy, xx))
    fg = ~vis
    # Co 2px vào lõi vật để đường viền đen truyện tranh không bị nở loang thành vệt đen
    fg_core = fg.copy()
    for _ in range(2):
        p = np.pad(fg_core, 1)
        fg_core = fg_core & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    out = a.copy()
    valid = fg_core.copy()
    for _ in range(iters):
        if valid.all():
            break
        acc = np.zeros_like(out)
        cnt = np.zeros((H, W), np.float32)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            sy0, sy1 = max(0, -dy), min(H, H - dy)
            sx0, sx1 = max(0, -dx), min(W, W - dx)
            dy0, dy1 = max(0, dy), min(H, H + dy)
            dx0, dx1 = max(0, dx), min(W, W + dx)
            m = valid[sy0:sy1, sx0:sx1]
            acc[dy0:dy1, dx0:dx1] += out[sy0:sy1, sx0:sx1] * m[..., None]
            cnt[dy0:dy1, dx0:dx1] += m
        fill = (~valid) & (cnt > 0)
        if not fill.any():
            break
        out[fill] = acc[fill] / cnt[fill, None]
        valid |= fill
    Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(dst_png)
    return dst_png


def project_and_bake_bike(objs, parts, base_img, concepts, out_png, mat_name, size=1024, flow_keys=None):
    """Chiếu 4 góc Flow (front/left/top/back) theo bbox toàn xe + che khuất BVH, trộn với Atlas ở chi tiết mảnh, nướng ra 1 UV 1024px."""
    sys.path.insert(0, 'E:/CLAUDE CODE/concept3d')
    import c3d
    concepts = c3d.norm_views(concepts)
    # Tạo bản ảnh đã nở màu vật ra nền để chiếu lên ống mảnh không dính viền kem
    dil_dir = os.path.join(os.path.dirname(out_png), '_proj_src')
    os.makedirs(dil_dir, exist_ok=True)
    proj_concepts = {g: _dilate_fg(p, os.path.join(dil_dir, f'{g}.png')) for g, p in concepts.items()}
    if flow_keys is None:
        flow_keys = {'frame', 'wood', 'wood2', 'woodf', 'cushion', 'canvas', 'seat', 'orange', 'saddle', 'body', 'guard', 'strap', 'white', 'fork'}
    lo, hi = _compute_combined_vis(objs)
    _tag_flow_mask(parts, flow_keys)
    span = np.maximum(np.array([hi.x - lo.x, hi.y - lo.y, hi.z - lo.z], np.float32), 1e-4)

    # Tạo UV chung c3d_bake cho toàn bộ object trong 1 lần Smart UV Project
    for o in objs:
        uv = o.data.uv_layers.get('c3d_bake') or o.data.uv_layers.new(name='c3d_bake')
        o.data.uv_layers.active = uv
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.005)
    bpy.ops.object.mode_set(mode='OBJECT')

    # Vật liệu chiếu Flow cho frame/steer (dùng Object coords chuẩn hoá theo bbox toàn xe)
    mat_proj = bpy.data.materials.new('c3d_bike_proj')
    mat_proj.use_nodes = True
    nt = mat_proj.node_tree; N, L = nt.nodes, nt.links; N.clear()
    out = N.new('ShaderNodeOutputMaterial')
    bsdf = N.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = 0.85
    if 'Specular IOR Level' in bsdf.inputs:
        bsdf.inputs['Specular IOR Level'].default_value = 0.15
    L.new(bsdf.outputs[0], out.inputs[0])

    tc = N.new('ShaderNodeTexCoord')
    sub_lo = N.new('ShaderNodeVectorMath'); sub_lo.operation = 'SUBTRACT'
    sub_lo.inputs[1].default_value = (float(lo.x), float(lo.y), float(lo.z))
    L.new(tc.outputs['Object'], sub_lo.inputs[0])
    div_sp = N.new('ShaderNodeVectorMath'); div_sp.operation = 'DIVIDE'
    div_sp.inputs[1].default_value = (float(span[0]), float(span[1]), float(span[2]))
    L.new(sub_lo.outputs[0], div_sp.inputs[0])
    sep_g = N.new('ShaderNodeSeparateXYZ'); L.new(div_sp.outputs[0], sep_g.inputs[0])
    geo = N.new('ShaderNodeNewGeometry')
    sep_n = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sep_n.inputs[0])

    att0 = N.new('ShaderNodeAttribute'); att0.attribute_name = 'c3d_vis_0'
    sep0 = N.new('ShaderNodeSeparateColor'); L.new(att0.outputs['Color'], sep0.inputs[0])
    att1 = N.new('ShaderNodeAttribute'); att1.attribute_name = 'c3d_vis_1'
    sep1 = N.new('ShaderNodeSeparateColor'); L.new(att1.outputs['Color'], sep1.inputs[0])
    vis_socks = {'front': sep0.outputs[0], 'back': sep0.outputs[1], 'right': sep0.outputs[2],
                 'left': sep1.outputs[0], 'top': sep1.outputs[1], 'bottom': sep1.outputs[2]}

    def mnode(op, a, b=None):
        m = N.new('ShaderNodeMath'); m.operation = op
        for i, x in enumerate((a, b)):
            if x is None: continue
            if isinstance(x, (int, float)): m.inputs[i].default_value = x
            else: L.new(x, m.inputs[i])
        return m.outputs[0]

    crops, acc_c, acc_w = {}, None, None
    for view, v in c3d.VIEWS.items():
        src = view if view in concepts else (c3d.OPP[view] if c3d.OPP[view] in concepts else None)
        if src is None:
            continue
        spec = c3d.VIEWS[src]
        cr = crops.setdefault(src, c3d._crop_norm(concepts[src]))
        gu = sep_g.outputs['xyz'.index(spec['u'][0])]
        gv = sep_g.outputs['xyz'.index(spec['v'][0])]
        u = mnode('MULTIPLY_ADD', gu, -cr['du'] if spec['u'][1] else cr['du'])
        u_nd = u.node; u_nd.inputs[2].default_value = cr['u0'] + (cr['du'] if spec['u'][1] else 0)
        vv = mnode('MULTIPLY_ADD', gv, -cr['dv'] if spec['v'][1] else cr['dv'])
        v_nd = vv.node; v_nd.inputs[2].default_value = cr['v0'] + (cr['dv'] if spec['v'][1] else 0)
        comb = N.new('ShaderNodeCombineXYZ'); L.new(u, comb.inputs[0]); L.new(vv, comb.inputs[1])
        tex = N.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(proj_concepts[src], check_existing=True); tex.extension = 'EXTEND'
        L.new(comb.outputs[0], tex.inputs[0])
        ax, sg = v['n']
        nd = mnode('MULTIPLY', sep_n.outputs['xyz'.index(ax)], float(sg))
        nw = mnode('POWER', mnode('MAXIMUM', nd, 0.0), 8.0)
        if src == view and view in vis_socks:
            nw = mnode('MULTIPLY', nw, vis_socks[view])
        w = mnode('ADD', nw, 1e-4)
        sc_ = N.new('ShaderNodeVectorMath'); sc_.operation = 'SCALE'
        L.new(tex.outputs['Color'], sc_.inputs[0]); L.new(w, sc_.inputs['Scale'])
        if acc_c is None:
            acc_c, acc_w = sc_.outputs[0], w
        else:
            ad = N.new('ShaderNodeVectorMath'); ad.operation = 'ADD'
            L.new(acc_c, ad.inputs[0]); L.new(sc_.outputs[0], ad.inputs[1])
            acc_c, acc_w = ad.outputs[0], mnode('ADD', acc_w, w)
    inv = mnode('DIVIDE', 1.0, acc_w)
    proj_rgb = N.new('ShaderNodeVectorMath'); proj_rgb.operation = 'SCALE'
    L.new(acc_c, proj_rgb.inputs[0]); L.new(inv, proj_rgb.inputs['Scale'])

    uv_base = N.new('ShaderNodeUVMap'); uv_base.uv_map = 'UVMap'
    tex_base = N.new('ShaderNodeTexImage'); tex_base.image = base_img; tex_base.interpolation = 'Closest'
    L.new(uv_base.outputs[0], tex_base.inputs[0])
    att_ok = N.new('ShaderNodeAttribute'); att_ok.attribute_name = 'c3d_flow_ok'
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    L.new(att_ok.outputs['Fac'], mix.inputs['Factor']); L.new(tex_base.outputs['Color'], mix.inputs['A']); L.new(proj_rgb.outputs[0], mix.inputs['B'])
    L.new(mix.outputs['Result'], bsdf.inputs['Base Color'])

    # Vật liệu base cho bánh / đùi đĩa / chân chống (sử dụng UVMap Atlas)
    mat_base = bpy.data.materials.new('c3d_bike_base')
    mat_base.use_nodes = True
    ntb = mat_base.node_tree; Nb, Lb = ntb.nodes, ntb.links; Nb.clear()
    outb = Nb.new('ShaderNodeOutputMaterial')
    bsdfb = Nb.new('ShaderNodeBsdfPrincipled')
    bsdfb.inputs['Roughness'].default_value = 0.85
    if 'Specular IOR Level' in bsdfb.inputs:
        bsdfb.inputs['Specular IOR Level'].default_value = 0.15
    Lb.new(bsdfb.outputs[0], outb.inputs[0])
    uvb = Nb.new('ShaderNodeUVMap'); uvb.uv_map = 'UVMap'
    txb = Nb.new('ShaderNodeTexImage'); txb.image = base_img; txb.interpolation = 'Closest'
    Lb.new(uvb.outputs[0], txb.inputs[0]); Lb.new(txb.outputs['Color'], bsdfb.inputs['Base Color'])

    for o in objs:
        o.data.materials.clear()
        o.data.materials.append(mat_proj if o.name in ('frame', 'steer') else mat_base)

    # Nướng toàn bộ xe vào 1 ảnh atlas 1024 px trên GPU
    sc = bpy.context.scene
    c3d.gpu(sc, 16)
    iname = os.path.splitext(os.path.basename(out_png))[0]
    if bpy.data.images.get(iname):
        bpy.data.images.remove(bpy.data.images[iname])
    bake_img = bpy.data.images.new(iname, size, size, alpha=False)
    for m in (mat_proj, mat_base):
        tn = m.node_tree.nodes.new('ShaderNodeTexImage')
        tn.image = bake_img
        m.node_tree.nodes.active = tn
    sc.render.bake.margin = 6
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, use_clear=True)
    bake_img.filepath_raw = os.path.abspath(out_png)
    bake_img.file_format = 'PNG'
    bake_img.save()

    # Nén PNG bảng màu 256 màu để GLB Draco luôn ≤ 300 KB mà vẫn nét ở 1024 px
    from PIL import Image
    qim = Image.open(out_png).convert('RGB').quantize(colors=256, method=Image.Quantize.MEDIANCUT)
    qim.save(out_png, optimize=True)
    bake_img.reload()
    bake_img.pack()

    # Gán 1 vật liệu duy nhất cho cả xe, bỏ UVMap cũ và chỉ giữ c3d_bake
    final_mat = material(bake_img, mat_name)
    for o in objs:
        me = o.data
        me.materials.clear()
        me.materials.append(final_mat)
        if 'UVMap' in me.uv_layers:
            me.uv_layers.remove(me.uv_layers['UVMap'])
        for an in ('c3d_vis_0', 'c3d_vis_1', 'c3d_flow_ok'):
            if an in me.color_attributes:
                me.color_attributes.remove(me.color_attributes[an])
    return out_png


def finish(parts, atlas, anchors, nn, outdir, glb_path, budget=5000, concept_dir=None):
    """Tạo object, chiếu + nướng Flow (nếu có concept 4 góc), kiểm mốc + ngân sách, xuất GLB Draco, lưu .blend."""
    os.makedirs(outdir, exist_ok=True)
    base_png = os.path.join(outdir, f'atlas-base-{nn}.png')
    img = atlas.save(base_png)
    img.pack()
    mat = material(img, f'xe{nn}')
    objs, info = [], {'nodes': {}}
    for p in parts:
        if not p.f:
            continue
        o = p.build(mat); objs.append(o)
        info['nodes'][p.name] = p.tris()
    info['tris'] = sum(info['nodes'].values())
    info['budget_ok'] = info['tris'] <= budget
    if concept_dir and os.path.isdir(concept_dir):
        concepts = {
            'front': os.path.join(concept_dir, 'front.png'),
            'left': os.path.join(concept_dir, 'right.png'),
            'top': os.path.join(concept_dir, 'top.png'),
            'back': os.path.join(concept_dir, 'back.png'),
        }
        if all(os.path.isfile(v) for v in concepts.values()):
            project_and_bake_bike(objs, parts, img, concepts, os.path.join(outdir, f'atlas-{nn}.png'), f'xe{nn}', size=1024)
            info['flow_baked'] = True
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    os.makedirs(os.path.dirname(glb_path), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=glb_path, export_format='GLB', use_selection=True, export_yup=True,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
                              export_draco_position_quantization=14, export_draco_normal_quantization=10,
                              export_draco_texcoord_quantization=12, export_image_format='JPEG', export_jpeg_quality=88)
    info['glb_kb'] = round(os.path.getsize(glb_path) / 1024, 1)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(outdir, f'xe-{nn}.blend'), compress=True)
    return objs, info


def _key_pts(part, key):
    idx = {j for f, kk in zip(part.f, part.fk) if kk == key for j in f}
    return np.array([part.v[j] for j in sorted(idx)]) if idx else None


def check_anchors(pb, A):
    """Đo mốc trên lưới thật (hệ xe), sai số mét: tâm bánh (y,z), bán kính ngoài lốp, tâm tay nắm, mặt yên, tâm đùi đĩa,
    tâm bàn đạp (mốc chân ±0.15,±0.17), chân chống chạm đất, trục lái (tâm kẹp ghi đông)."""
    r = {}
    for w in A['banh']:
        p = pb[w['node']]; a = np.array(p.v); lo, hi = a.min(0), a.max(0); c = (lo + hi) / 2
        t = _key_pts(p, 'tire')
        r[w['node'] + '.tam_yz'] = round(float(np.linalg.norm(c[1:] - np.array(w['tam'][1:]))), 4)
        r[w['node'] + '.r_ngoai_lop'] = round(float((t[:, 1].max() - t[:, 1].min()) / 2), 4)
    st = pb.get('steer')
    for g in A['tay_nam']:
        pts = _key_pts(st, 'grip') if _key_pts(st, 'grip') is not None else _key_pts(st, 'tape')
        side = pts[np.sign(pts[:, 0]) == np.sign(g[0])]
        if 'tape' in st.fk and _key_pts(st, 'grip') is None:   # ghi đông băng quấn: khoảng cách từ mốc tới lưới gần nhất
            d = float(np.min(np.linalg.norm(side - np.array(g), axis=1)))
            r['tay_nam%+.0f' % np.sign(g[0])] = round(max(0.0, d - 0.012), 4)
        else:
            c = (side.min(0) + side.max(0)) / 2
            c[0] = (side[:, 0].min() + side[:, 0].max()) / 2
            r['tay_nam%+.0f' % np.sign(g[0])] = round(float(np.linalg.norm(c - np.array(g))), 4)
    sp = _key_pts(pb['frame'], 'saddle')
    r['yen_mat_tren_lech'] = round(float(sp[:, 1].max() - (A['yen'][1] + 0.023)), 4)
    r['yen_tam_z_lech'] = round(float((sp[:, 2].min() + sp[:, 2].max()) / 2 - A['yen'][2]), 4)
    cp = _key_pts(pb['crank'], 'pedal')
    C = np.array(A['dui_dia'])
    for s in (-1, 1):
        q = cp[np.sign(cp[:, 0]) == s]; c = (q.min(0) + q.max(0)) / 2
        r['ban_dap%+d' % s] = round(float(np.linalg.norm(c - (C + np.array([s * 0.15, 0, s * 0.17])))), 4)
    if 'stand' in pb and pb['stand'].v:
        a = np.array(pb['stand'].v); r['chan_chong_cham_dat_y'] = round(float(a[:, 1].min()), 4)
    return r


def setup_render(res=(1280, 720), samples=96, bg='#efe3c8'):
    sc = bpy.context.scene
    sys.path.insert(0, 'E:/CLAUDE CODE/concept3d')
    import c3d
    dev = c3d.gpu(sc, samples)
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    w = bpy.data.worlds.new('w'); w.use_nodes = True
    bgn = w.node_tree.nodes['Background']; bgn.inputs[0].default_value = (*[x ** 2.2 for x in hexrgb(bg)], 1); bgn.inputs[1].default_value = 0.9
    sc.world = w
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.6; sun.angle = 0.25
    so = bpy.data.objects.new('sun', sun); so.rotation_euler = (math.radians(50), math.radians(-12), math.radians(-55))
    sc.collection.objects.link(so)
    # sàn kem nhận bóng
    me = bpy.data.meshes.new('san'); me.from_pydata([(-6, -6, 0), (6, -6, 0), (6, 6, 0), (-6, 6, 0)], [], [[0, 1, 2, 3]])
    fl = bpy.data.objects.new('san', me); sc.collection.objects.link(fl)
    fm = bpy.data.materials.new('san'); fm.use_nodes = True
    fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*[x ** 2.2 for x in hexrgb(bg)], 1)
    fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
    me.materials.append(fm)
    fl.is_shadow_catcher = False
    return dev


def render_cam(path, eye, target, lens=50, ortho=None):
    sc = bpy.context.scene
    cd = bpy.data.cameras.new('cam')
    if ortho:
        cd.type = 'ORTHO'; cd.ortho_scale = ortho
    else:
        cd.lens = lens
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam)
    cam.location = g2b(eye)
    d = Vector(g2b(target)) - Vector(g2b(eye))
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.render.filepath = path
    sc.render.image_settings.file_format = 'PNG'
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)


def fill_holes(mask):
    """Lấp lỗ kín (khoảng giữa nan hoa…) như concept_mask làm với ảnh concept: loang nền từ viền."""
    H, W = mask.shape
    bgm = ~mask
    vis = np.zeros_like(mask)
    from collections import deque
    q = deque()
    for x in range(W):
        for y in (0, H - 1):
            if bgm[y, x] and not vis[y, x]:
                vis[y, x] = True; q.append((y, x))
    for y in range(H):
        for x in (0, W - 1):
            if bgm[y, x] and not vis[y, x]:
                vis[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= yy < H and 0 <= xx < W and bgm[yy, xx] and not vis[yy, xx]:
                vis[yy, xx] = True; q.append((yy, xx))
    return ~vis


def match_side(objs, concept_png, outdir, res=512):
    """So bóng + màu góc nhìn ngang bên xích (camera −X = góc 'left' của concept3d) với concept Flow gốc.
    Lấp lỗ kín trên ảnh render y như concept_mask lấp trên ảnh concept (khe nan hoa) để so công bằng."""
    sys.path.insert(0, 'E:/CLAUDE CODE/concept3d')
    import c3d
    rp = c3d.render_view(objs, 'left', os.path.join(outdir, 'render-side.png'), res)
    ca, ra = c3d.load_rgba(concept_png), c3d.load_rgba(rp)
    cmask = c3d.concept_mask(ca)
    bgc = np.median(np.concatenate([ca[0, :, :3], ca[-1, :, :3]]), axis=0)   # ghép render lên nền concept (khe nan thấy nền như concept)
    al = ra[..., 3:4]; ra = ra.copy(); ra[..., :3] = ra[..., :3] * al + bgc * (1 - al)
    rmask_raw = ra[..., 3] > 0.5
    rmask = fill_holes(rmask_raw)
    iou, de, sheet = c3d.compare(ca, cmask, ra, rmask)
    d, h, m = c3d.diem(iou, de)
    sheet = c3d._annotate_sheet(sheet, 'side', d, h, m, iou, de)
    c3d.save_rgba(sheet, os.path.join(outdir, 'so-side.png'))
    iou0, de0, _ = c3d.compare(ca, cmask, ra, rmask_raw)
    d0 = c3d.diem(iou0, de0)[0]
    return dict(iou=round(iou, 4), de=round(de, 2), hinh=h, mau=m, diem=d, diem_khong_lap_lo=d0)


def standard_main(build, nn):
    """Chạy: blender -b --python build_NN.py -- <repo> <thư mục kết quả> [--render]"""
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    repo = argv[0] if argv else 'E:/CLAUDE CODE/Rubik-World-xe-00-06'
    out = argv[1] if len(argv) > 1 else os.path.join(repo, 'blender/bikes/out')
    do_render = '--render' in argv
    A = json.load(open(os.path.join(repo, 'docs/bike-anchors/anchors.json'), encoding='utf8'))[nn]
    reset()
    parts, atlas, meta = build(A)
    pb = {p.name: p for p in parts}
    od = os.path.join(out, f'xe-{nn}'); os.makedirs(od, exist_ok=True)
    c4_dir = os.path.join(out, 'concept', nn)
    glb = os.path.join(repo, f'client/assets/models/bikes/{nn}.glb')
    objs, info = finish(parts, atlas, A, nn, od, glb, concept_dir=c4_dir)
    info['moc'] = meta.get('moc', {})
    info['moc_do'] = check_anchors(pb, A)
    if do_render:
        if os.path.isdir(c4_dir):
            sys.path.insert(0, 'E:/CLAUDE CODE/concept3d')
            import c3d
            concepts = {
                'front': os.path.join(c4_dir, 'front.png'),
                'left': os.path.join(c4_dir, 'right.png'),
                'top': os.path.join(c4_dir, 'top.png'),
                'back': os.path.join(c4_dir, 'back.png'),
            }
            if all(os.path.isfile(v) for v in concepts.values()):
                m4 = c3d.match(objs, concepts, od, res=512)
                info['match_4goc'] = {
                    'diem': m4['diem'], 'dat': m4['dat'],
                    'views': {g: {'diem': v['diem'], 'iou': v['iou'], 'de': v['de']} for g, v in m4['views'].items()},
                }
        concept = os.path.join(out, 'concept', f'side-{nn}.png')
        if os.path.isfile(concept):
            info['match'] = match_side(objs, concept, od)
        dev = setup_render()
        info['gpu'] = dev
        bb = np.array([v for p in parts for v in p.v]); lo, hi = bb.min(0), bb.max(0); c = (lo + hi) / 2
        sy, sz = hi[1] - lo[1], hi[2] - lo[2]
        d1 = max(3.6 * sy, 1.95 * sz)
        render_cam(os.path.join(od, 'ngang.png'), (-d1, c[1], c[2]), (0, c[1], c[2]), lens=60)
        dv = Vector((-1.0, 0.42, 0.95)).normalized(); d2 = max(3.3 * sy, 1.55 * sz)
        render_cam(os.path.join(od, 'ba-phan-tu.png'), tuple(Vector(c) + dv * d2), tuple(c), lens=50)
    json.dump(info, open(os.path.join(od, 'info.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('BIKE-INFO', json.dumps(info, ensure_ascii=False))


def _hull(pts):
    pts = sorted(set(pts))
    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for q in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], q) <= 0: lo.pop()
        lo.append(q)
    for q in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], q) <= 0: up.pop()
        up.append(q)
    return lo[:-1] + up[:-1]


def slab(P, loop_zy, x0, x1, key, smooth_side=False):
    """Khối dẹt theo X (x0 < x1) từ đa giác lồi (z,y) CCW: mọi mặt pháp tuyến hướng ra ngoài."""
    n = len(loop_zy)
    verts = [Vector((x0, y, z)) for (z, y) in loop_zy] + [Vector((x1, y, z)) for (z, y) in loop_zy]
    faces = [list(range(n)), [n + j for j in range(n)][::-1]]
    for j in range(n):
        j2 = (j + 1) % n
        faces.append([j, n + j, n + j2, j2])
    P._add(verts, faces, key, smooth_side)


def chaincase(P, C, rc, A, ra, key, x0=-0.095, x1=-0.04, n1=20, n2=12):
    """Vỏ xích kín (omafiets, khung đen…): bao lồi đĩa + líp, dày theo X."""
    C, A = V(C), V(A)
    pts = [(C.z + rc * math.cos(a), C.y + rc * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n1, endpoint=False)]
    pts += [(A.z + ra * math.cos(a), A.y + ra * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n2, endpoint=False)]
    slab(P, _hull(pts), x0, x1, key)


def sector(P, c, r0, r1, a0, a1, x, key, n=8):
    """Tấm hình quạt mỏng dày 4mm 2 mặt kín quanh tâm c trong mặt phẳng y-z ở x, pháp tuyến chuẩn cho Three.js."""
    c = V(c)
    dx = 0.002
    v_f, v_b = [], []
    for a in np.linspace(a0, a1, n):
        y1, z1 = c.y + r1 * math.sin(a), c.z + r1 * math.cos(a)
        y0, z0 = c.y + r0 * math.sin(a), c.z + r0 * math.cos(a)
        v_f += [Vector((x + dx, y1, z1)), Vector((x + dx, y0, z0))]
        v_b += [Vector((x - dx, y1, z1)), Vector((x - dx, y0, z0))]
    m = len(v_f)
    faces = []
    for k in range(n - 1):
        i = 2 * k
        faces.append([i, i + 2, i + 3, i + 1])                     # mặt +X hướng +X
        faces.append([m + i, m + i + 1, m + i + 3, m + i + 2])     # mặt -X hướng -X
    P._add(v_f + v_b, faces, key, False)


def stripe(P, a, b, key, x, w=0.004, th=0.002):
    """Chỉ trang trí mảnh (sọc vàng) dán trên mặt phẳng X."""
    a, b = V(a), V(b)
    d = b - a
    ang = math.atan2(-d.y, d.z)
    box(P, (a + b) / 2 + Vector((x - a.x, 0, 0)), (th, w, d.length), key, rot=(ang, 0, 0))
