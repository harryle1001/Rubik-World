"""Sinh vật biển hoạt hình low-poly cho "Pháo Hạm" — cùng phong cách tàu (mắt to, màu tươi). Thiết kế RIÊNG.
Dựng bằng mã (bmesh), xuất FBX cho Unity. Mọi số theo φ = 1.61803. Bảng hình dáng GIỐNG HỆT
Assets/PhaoHam/Scripts/SinhVatHinh.cs (sửa một bên thì sửa cả bên kia; game tự dựng lưới bằng C# khi thiếu FBX).

    blender -b --python sinhvat.py -- <thu_muc_ra> [--xem]
    (hoặc: pip install bpy==5.3.0 && python sinhvat.py -- <thu_muc_ra>)

Xuất ra <thu_muc_ra>/SV_<Loai>.fbx → chép vào Assets/Resources/SinhVat/ rồi chạy menu "Pháo Hạm/Dựng lại".
Mỗi file:
  SV_<Loai>          thân + vây + mắt (một lưới), gốc (0,0,0) = tâm thân, dài L mét, mũi hướng +Z Unity (−Y Blender)
  SV_<Loai>_Ham      hàm dưới (chỉ cá mập, megalodon), gốc = bản lề — Unity xoay quanh trục X để há miệng
Màu nằm trong vertex color "Col" (tuyến tính) — Unity dùng shader PhaoHam/SinhVat (màu đỉnh + uốn thân khi bơi).
Vật liệu Mat_SV_* chỉ để xem trong Blender; Unity thay bằng SinhVat.mat.
"""
import bpy, bmesh, sys, os, math
from mathutils import Vector

PHI = 1.61803
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = next((a for a in ARGS if not a.startswith("--")), ".")
XEM = "--xem" in ARGS
os.makedirs(OUT, exist_ok=True)


def C(r, g, b): return (r, g, b)


# ───────────────────────────── bảng hình dáng (phần của chiều dài L) — khớp SinhVatHinh.Bang
BANG = {
    "CaMap": dict(L=6.854,
        rong=[0, .07, .10, .11, .10, .08, .055, .035, .02], cao=[0, .08, .12, .13, .12, .09, .06, .04, .025],
        tamY=[-.01, 0, .01, .01, .005, 0, 0, 0, 0], lung=C(.42, .55, .70), bung=C(.96, .96, .94), duoiNgang=False, coHam=True, coMa=False,
        vayLungCao=.2, vayLungT=.36, vayLungDai=.16, vayLungNghieng=.1, vayNgucDai=.2, vayNgucT=.3,
        duoiRong=.32, matT=.12, matCo=.045, matGoc=20),
    "CaHeo": dict(L=4.236,
        rong=[.012, .03, .09, .11, .10, .08, .05, .03, .015], cao=[.012, .035, .11, .13, .12, .09, .055, .03, .015],
        tamY=[-.03, -.02, 0, .01, .01, 0, 0, 0, 0], lung=C(.38, .62, .92), bung=C(.93, .96, 1), duoiNgang=True, coHam=False, coMa=True,
        vayLungCao=.12, vayLungT=.44, vayLungDai=.14, vayLungNghieng=.1, vayNgucDai=.14, vayNgucT=.3,
        duoiRong=.32, matT=.2, matCo=.05, matGoc=15),
    "CaVoiXanh": dict(L=26,
        rong=[.03, .075, .095, .10, .095, .08, .055, .03, .012], cao=[.025, .06, .08, .085, .08, .068, .048, .028, .012],
        tamY=[-.01, 0, 0, 0, 0, 0, 0, 0, 0], lung=C(.36, .52, .78), bung=C(.80, .88, .97), duoiNgang=True, coHam=False, coMa=False,
        vayLungCao=.03, vayLungT=.72, vayLungDai=.05, vayLungNghieng=.02, vayNgucDai=.16, vayNgucT=.28,
        duoiRong=.26, matT=.2, matCo=.022, matGoc=-15),
    "CaVoiTrang": dict(L=4.236,
        rong=[.04, .11, .13, .135, .125, .10, .065, .035, .015], cao=[.05, .13, .14, .14, .13, .10, .065, .035, .015],
        tamY=[0, .02, .01, 0, 0, 0, 0, 0, 0], lung=C(.95, .97, 1), bung=C(.86, .92, .98), duoiNgang=True, coHam=False, coMa=True,
        vayLungCao=.025, vayLungT=.5, vayLungDai=.14, vayLungNghieng=0, vayNgucDai=.13, vayNgucT=.3,
        duoiRong=.3, matT=.18, matCo=.045, matGoc=15),
    "CaNhaTang": dict(L=16,
        rong=[.07, .095, .10, .10, .095, .08, .055, .03, .012], cao=[.10, .12, .12, .115, .10, .08, .055, .03, .012],
        tamY=[.02, .02, .01, 0, 0, 0, 0, 0, 0], lung=C(.40, .42, .52), bung=C(.62, .64, .72), duoiNgang=True, coHam=False, coMa=False,
        vayLungCao=.035, vayLungT=.62, vayLungDai=.08, vayLungNghieng=.01, vayNgucDai=.08, vayNgucT=.32,
        duoiRong=.28, matT=.3, matCo=.024, matGoc=-10),
    "Megalodon": dict(L=26,
        rong=[0, .09, .13, .14, .13, .10, .07, .04, .02], cao=[0, .10, .15, .16, .14, .11, .07, .045, .025],
        tamY=[-.01, 0, .01, .01, .005, 0, 0, 0, 0], lung=C(.30, .36, .46), bung=C(.94, .93, .90), duoiNgang=False, coHam=True, coMa=False,
        vayLungCao=.17, vayLungT=.36, vayLungDai=.16, vayLungNghieng=.1, vayNgucDai=.2, vayNgucT=.3,
        duoiRong=.3, matT=.11, matCo=.03, matGoc=20),
}
MA = (1.0, 0.62, 0.70)
HAM_T = 0.2
TRANG, DEN, RANG, MIENG = (1, 1, 1), (0.05, 0.05, 0.08), (1, 0.98, 0.92), (0.62, 0.14, 0.18)

# vật liệu chỉ để xem trong Blender (Unity dùng vertex color)
MAT_DEF = [("Mat_SV_Than", (0.5, 0.6, 0.8)), ("Mat_Eye_White", TRANG), ("Mat_Eye_Black", DEN), ("Mat_SV_Rang", RANG), ("Mat_SV_Mieng", MIENG)]
THAN, MAT_TRANG, MAT_DEN, MAT_RANG, MAT_MIENG = range(len(MAT_DEF))


def lin(c): return tuple(x ** 2.2 for x in c)
def lerp(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))
def smooth(t): t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)


def mau(a, t):
    x = max(0.0, min(1.0, t)) * (len(a) - 1)
    i = min(int(x), len(a) - 2)
    u = smooth(x - i)
    return a[i] + (a[i + 1] - a[i]) * u


def U(x, y, z):
    """Tọa độ Unity (x phải, y lên, z = mũi) → Blender (mũi −Y, lên +Z) — giống quy ước tau.py."""
    return Vector((-x, -z, y))


def diem_than(d, t, a):
    L = d["L"]
    return Vector((mau(d["rong"], t) * math.cos(a) * L, (mau(d["tamY"], t) + mau(d["cao"], t) * math.sin(a)) * L, L * 0.5 - t * L))


class Luoi:
    """Gom đỉnh (tọa độ Unity) + màu + tam giác, rồi đổ vào bmesh."""
    def __init__(self): self.v, self.c, self.f = [], [], []   # f: (i, j, k, mat)

    def dinh(self, p, col): self.v.append(Vector(p)); self.c.append(col); return len(self.v) - 1
    def tam(self, a, b, d, m=THAN): self.f.append((a, b, d, m))
    def tam_phang(self, a, b, d, col, m=THAN): self.tam(self.dinh(a, col), self.dinh(b, col), self.dinh(d, col), m)

    def tam_ra(self, a, b, d, tam, col):
        if (b - a).cross(d - a).dot((a + b + d) / 3 - tam) < 0: b, d = d, b   # chiều quấn kiểu Unity (đảo lại khi vào Blender)
        self.tam_phang(a, b, d, col)

    def vay(self, g1, g2, ngon, phap, day, col):
        o = phap.normalized() * day * 0.5; tam = (g1 + g2 + ngon) / 3
        a1, b1, c1, a2, b2, c2 = g1 + o, g2 + o, ngon + o * 0.236, g1 - o, g2 - o, ngon - o * 0.236
        self.tam_ra(a1, b1, c1, tam, col); self.tam_ra(a2, c2, b2, tam, col)
        for p, q, r, s in ((a1, a2, b2, b1), (b1, b2, c2, c1), (c1, c2, a2, a1)):
            self.tam_ra(p, q, r, tam, col); self.tam_ra(p, r, s, tam, col)

    def hai_mat(self, a, b, d, e, col, m=THAN):
        for q in ((a, b, d), (a, d, e), (a, d, b), (a, e, d)): self.tam_phang(*q, col, m)

    def cau(self, tam, r, col, m, kinh=10, vi=6):
        g = len(self.v)
        for i in range(vi + 1):
            ph = math.pi * i / vi
            for j in range(kinh):
                th = 2 * math.pi * j / kinh
                self.dinh(tam + r * Vector((math.sin(ph) * math.cos(th), math.cos(ph), math.sin(ph) * math.sin(th))), col)
        for i in range(vi):
            for j in range(kinh):
                a = g + i * kinh + j; b = g + i * kinh + (j + 1) % kinh
                self.tam(a, b, a + kinh, m); self.tam(b, b + kinh, a + kinh, m)


def dung(d):
    L = d["L"]; g = Luoi()
    N, M = 21, 12
    ma_p = diem_than(d, d["matT"] + 0.05, -0.45); ma_t = Vector((-ma_p.x, ma_p.y, ma_p.z))
    for i in range(N):
        t = i / (N - 1)
        for j in range(M):
            a = 2 * math.pi * j / M
            p = diem_than(d, t, a)
            col = lerp(d["bung"], d["lung"], smooth((math.sin(a) + 0.35) / 0.65))
            if d["coMa"]:
                k = min((p - ma_p).length, (p - ma_t).length) / (0.06 * L)
                if k < 1: col = lerp(MA, col, k * k)
            g.dinh(p, col)
    for i in range(N - 1):
        for j in range(M):
            a = i * M + j; b = i * M + (j + 1) % M
            g.tam(a, a + M, b); g.tam(b, a + M, b + M)
    mui = g.dinh((0, mau(d["tamY"], 0) * L, L * 0.5 + 0.01 * L), lerp(d["lung"], d["bung"], 0.5))
    duoi = g.dinh((0, mau(d["tamY"], 1) * L, -L * 0.5 - 0.005 * L), d["lung"])
    o = (N - 1) * M
    for j in range(M):
        g.tam(mui, j, (j + 1) % M); g.tam(duoi, o + (j + 1) % M, o + j)

    day = 0.012 * L
    up, fw, rt = Vector((0, 1, 0)), Vector((0, 0, 1)), Vector((1, 0, 0))
    t0, t1 = d["vayLungT"] - d["vayLungDai"] * 0.5, d["vayLungT"] + d["vayLungDai"] * 0.5
    g1 = diem_than(d, t0, math.pi / 2) - up * 0.01 * L; g2 = diem_than(d, t1, math.pi / 2) - up * 0.01 * L
    g.vay(g1, g2, diem_than(d, t1 + d["vayLungNghieng"], math.pi / 2) + up * d["vayLungCao"] * L, rt, day, d["lung"])
    for ben in (1, -1):
        t, ln = d["vayNgucT"], d["vayNgucDai"] * L
        a1 = diem_than(d, t - 0.03, -0.5); a2 = diem_than(d, t + 0.04, -0.5)
        a1.x *= ben * 0.9; a2.x *= ben * 0.9
        ngon = (a1 + a2) * 0.5 + Vector((ben * ln * 0.8, -ln * 0.45, -ln * 0.55))
        g.vay(a1, a2, ngon, (a2 - a1).cross(ngon - a1), day, lerp(d["lung"], d["bung"], 0.382))
    goc = Vector((0, mau(d["tamY"], 0.97) * L, L * 0.5 - 0.97 * L)); r = d["duoiRong"] * L
    if d["duoiNgang"]:
        for ben in (1, -1):
            g.vay(goc + fw * 0.03 * L, goc - fw * 0.03 * L, goc + Vector((ben * r * 0.5, 0, -r * 0.42)), up, day, d["lung"])
    else:
        g.vay(goc + fw * 0.04 * L, goc - fw * 0.02 * L, goc + Vector((0, r * 0.62, -r * 0.5)), rt, day, d["lung"])
        g.vay(goc + fw * 0.03 * L, goc - fw * 0.02 * L, goc + Vector((0, -r * 0.38, -r * 0.3)), rt, day, lerp(d["lung"], d["bung"], 0.5))
    for ben in (1, -1):
        p = diem_than(d, d["matT"], math.radians(d["matGoc"])); p.x *= ben
        ra = Vector((ben, 0.2, 0.25)).normalized(); rr = d["matCo"] * L
        g.cau(p + ra * rr * 0.25, rr, TRANG, MAT_TRANG)
        g.cau(p + ra * rr * 0.72 + fw * rr * 0.1, rr * 0.618, DEN, MAT_DEN)
        g.cau(p + ra * rr * 1.2 + Vector((0, rr * 0.25, rr * 0.2)), rr * 0.236, TRANG, MAT_TRANG, 6, 4)

    ham, ban_le = None, Vector()
    if d["coHam"]:
        for k in range(7):
            t = 0.05 + k * 0.022
            for ben in (1, -1):
                p = diem_than(d, t, -1.2); p.x *= ben; rr = 0.012 * L
                g.tam_phang(p + fw * rr, p - fw * rr, p - up * rr * 2.2, RANG, MAT_RANG)
                g.tam_phang(p - fw * rr, p + fw * rr, p - up * rr * 2.2, RANG, MAT_RANG)
        ban_le = diem_than(d, HAM_T, -math.pi / 2) + up * 0.03 * L
        h = Luoi(); S = 5; vong = []
        for i in range(S):
            t = HAM_T + (0.06 - HAM_T) * i / (S - 1)
            rr = mau(d["rong"], t) * L * 0.86
            sau = mau(d["cao"], HAM_T) * L * (0.42 + (0.16 - 0.42) * i / (S - 1))
            z = (L * 0.5 - t * L) - ban_le.z
            vong.append([h.dinh((rr, 0, z), MIENG), h.dinh((rr * 0.8, -sau * 0.62, z), d["bung"]), h.dinh((0, -sau, z), d["bung"]),
                         h.dinh((-rr * 0.8, -sau * 0.62, z), d["bung"]), h.dinh((-rr, 0, z), MIENG)])
        for i in range(S - 1):
            for j in range(4):
                h.tam(vong[i][j], vong[i + 1][j], vong[i][j + 1]); h.tam(vong[i][j + 1], vong[i + 1][j], vong[i + 1][j + 1])
            h.hai_mat(h.v[vong[i][0]], h.v[vong[i + 1][0]], h.v[vong[i + 1][4]], h.v[vong[i][4]], MIENG, MAT_MIENG)
        for j in range(1, 4):
            for i in (0, S - 1):
                a, b, c = h.v[vong[i][0]], h.v[vong[i][j]], h.v[vong[i][j + 1]]
                h.tam_phang(a, b, c, d["bung"]); h.tam_phang(a, c, b, d["bung"])
        for i in range(S - 1):
            for j in (0, 4):
                p = (h.v[vong[i][j]] + h.v[vong[i + 1][j]]) * 0.5; rr = 0.011 * L
                h.tam_phang(p + fw * rr, p - fw * rr, p + up * rr * 2, RANG, MAT_RANG)
                h.tam_phang(p - fw * rr, p + fw * rr, p + up * rr * 2, RANG, MAT_RANG)
        ham = h
    return g, ham, ban_le


def make_materials():
    out = []
    for name, rgb in MAT_DEF:
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True
        nodes = m.node_tree.nodes
        b = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Roughness"].default_value = 0.5
        # màu lấy từ vertex color "Col" (giống Unity)
        attr = nodes.new("ShaderNodeVertexColor"); attr.layer_name = "Col"
        m.node_tree.links.new(attr.outputs["Color"], b.inputs["Base Color"])
        m.diffuse_color = (*rgb, 1)
        out.append(m)
    return out


def to_object(name, luoi, mats, coll, parent=None, goc=Vector()):
    bm = bmesh.new()
    vs = [bm.verts.new(U(*(p - goc))) for p in luoi.v]
    bm.verts.ensure_lookup_table(); bm.verts.index_update()
    col = bm.loops.layers.float_color.new("Col")
    for a, b, c, m in luoi.f:
        try: f = bm.faces.new((vs[a], vs[c], vs[b]))   # đổi tay Unity → Blender (U() là phép đối xứng)
        except ValueError: continue   # mặt trùng (tam giác hai mặt) → bỏ bản sao
        f.material_index = m
        for lp in f.loops:
            lp[col] = (*lin(luoi.c[lp.vert.index]), 1)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    coll.objects.link(o)
    if parent is not None: o.parent = parent
    return o


def build(ten, d):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)
    sc = bpy.context.scene
    coll = sc.collection
    mats = make_materials()
    than, ham, ban_le = dung(d)
    o = to_object("SV_" + ten, than, mats, coll)
    if ham is not None:
        h = to_object("SV_" + ten + "_Ham", ham, mats, coll, o)
        h.location = U(*ban_le)
    tris = sum(len(ob.data.polygons) for ob in coll.objects if ob.type == "MESH")
    bpy.context.view_layer.update()
    fbx = os.path.join(OUT, f"SV_{ten}.fbx")
    bpy.ops.export_scene.fbx(filepath=fbx, use_selection=False, apply_scale_options="FBX_SCALE_ALL",
                             bake_space_transform=True, object_types={"MESH"}, colors_type="LINEAR",
                             mesh_smooth_type="FACE", add_leaf_bones=False, bake_anim=False)
    xs = [v.co for ob in coll.objects if ob.type == "MESH" for v in ob.data.vertices]
    dai = max(-v.y for v in xs) - min(-v.y for v in xs)
    print(f"SINHVAT {ten} L {d['L']} dai_thuc {dai:.2f} tris {tris} ham {'co' if ham else 'khong'} -> {fbx}")
    if XEM: xem(ten, d["L"])


def xem(ten, L):
    """Ảnh xem trước 3/4 (Cycles CPU, ít mẫu — chạy được cả không có GPU)."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 16
    sc.render.resolution_x, sc.render.resolution_y = 640, 400
    sc.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w"); sc.world = w
    try:
        w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.82, 0.95, 1)
    except Exception: pass
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sun.data.energy = 3.6
    sun.rotation_euler = (0.75, 0.15, -0.7); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"; cam.data.ortho_scale = L * 1.15
    ctr = Vector((0, 0, 0)); dv = Vector((-0.75, -0.5, 0.35)).normalized()
    cam.location = ctr + dv * L * 3
    cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(OUT, f"xem_SV_{ten}.png")
    bpy.ops.render.render(write_still=True)


for k, v in BANG.items():
    build(k, v)
