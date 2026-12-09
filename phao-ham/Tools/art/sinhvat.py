"""Sinh vật biển cho "Pháo Hạm" — giải phẫu SÁT THẬT, nhiều chi tiết (vây lưỡi liềm, khe mang, rãnh họng,
đốm da, nếp nhăn, lỗ thở…), dựng bằng mã (bmesh), xuất FBX cho Unity. Mọi số theo φ = 1.61803.

    blender -b --python sinhvat.py -- <thu_muc_ra> [--xem]
    (hoặc: pip install bpy==5.3.0 && python sinhvat.py -- <thu_muc_ra> [--xem])

Xuất <thu_muc_ra>/SV_<Loai>.fbx → chép vào Assets/Resources/SinhVat/ rồi chạy menu "Pháo Hạm/Dựng lại".
Mỗi file:
  SV_<Loai>          thân + vây + mắt + chi tiết (một lưới), gốc = tâm thân, dài L mét, mũi +Z Unity (−Y Blender)
  SV_<Loai>_Ham      hàm dưới (cá mập, megalodon), gốc = bản lề — Unity xoay quanh trục X để há miệng
Màu nằm trong vertex color "Col" (tuyến tính); Unity dùng shader PhaoHam/SinhVat (màu đỉnh + uốn thân + da ướt bóng)
và PhaoHam/SinhVatBong (bóng đen in hình con vật lướt dưới mặt biển). Vật liệu Mat_* chỉ để xem trong Blender.
Bản dựng lưới dự phòng bằng C# (SinhVatHinh.cs) đơn giản hơn — chỉ dùng khi thiếu FBX.
"""
import bpy, bmesh, sys, os, math, random
from mathutils import Vector

PHI = 1.61803
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = next((a for a in ARGS if not a.startswith("--")), ".")
XEM = "--xem" in ARGS
os.makedirs(OUT, exist_ok=True)

N_DOC, N_VONG = 44, 22          # số vòng dọc thân, số đỉnh mỗi vòng


def C(r, g, b): return (r, g, b)


# ───────────────────────────── vây: danh sách cặp (mép trước, mép sau) từ gốc → ngọn, đơn vị = L
#   x = lùi về đuôi tính từ điểm gốc, y = vươn ra khỏi thân
VAY_LUNG_CAMAP = [((0, 0), (.14, 0)), ((.025, .04), (.125, .03)), ((.05, .075), (.11, .06)), ((.075, .105), (.102, .09)),
                  ((.095, .125), (.108, .116)), ((.12, .136), (.12, .136))]
VAY_NGUC_CAMAP = [((0, 0), (.085, 0)), ((.02, .05), (.085, .04)), ((.05, .10), (.098, .08)), ((.09, .15), (.115, .13)),
                  ((.135, .185), (.135, .185))]
DUOI_TREN_CAMAP = [((-.015, 0), (.065, 0)), ((.03, .06), (.06, .04)), ((.07, .13), (.085, .10)), ((.115, .2), (.115, .2))]
DUOI_DUOI_CAMAP = [((0, 0), (.04, 0)), ((.03, .05), (.058, .035)), ((.085, .15), (.085, .15))]
VAY_NHO = [((0, 0), (.05, 0)), ((.015, .02), (.045, .015)), ((.04, .035), (.04, .035))]           # vây lưng 2, vây hậu môn, vây bụng
VAY_LUNG_CAHEO = [((0, 0), (.14, 0)), ((.03, .03), (.125, .025)), ((.06, .06), (.115, .05)), ((.09, .085), (.112, .075)),
                  ((.13, .10), (.13, .10))]
VAY_NGUC_CAHEO = [((0, 0), (.07, 0)), ((.02, .04), (.07, .03)), ((.05, .08), (.08, .06)), ((.1, .12), (.1, .12))]
DUOI_CAVOI = [((-.02, 0), (.03, 0)), ((0, .05), (.055, .03)), ((.03, .09), (.075, .055)), ((.07, .13), (.095, .085)),
              ((.115, .155), (.115, .155))]
GU_NHO = [((0, 0), (.08, 0)), ((.02, .02), (.06, .02)), ((.045, .03), (.045, .03))]                 # bướu lưng cá nhà táng
GO_LUNG = [((0, 0), (.24, 0)), ((.03, .012), (.2, .01)), ((.12, .016), (.12, .016))]               # gờ lưng cá voi trắng
VAY_NGUC_MAI = [((0, 0), (.08, 0)), ((-.005, .04), (.1, .045)), ((.01, .08), (.1, .085)), ((.06, .11), (.06, .11))]  # mái chèo


def nhan(v, k): return [((a[0] * k, a[1] * k), (b[0] * k, b[1] * k)) for a, b in v]
def nhan2(v, kx, ky): return [((a[0] * kx, a[1] * ky), (b[0] * kx, b[1] * ky)) for a, b in v]


# ───────────────────────────── bảng loài (phần của L). 13 điểm điều khiển t = 0 (mũi) … 1 (cuối cuống đuôi)
#   rong = nửa bề ngang · caoT/caoD = cao trên/dưới trục · tamY = trục · n = độ "vuông" của mặt cắt (2 = elip)
BANG = {
    "CaMap": dict(L=6.854, ten="Cá mập trắng",
        rong=[.004, .045, .075, .09, .095, .09, .08, .066, .05, .036, .025, .02, .015],
        caoT=[.004, .045, .075, .095, .10, .095, .085, .07, .055, .042, .032, .028, .02],
        caoD=[.004, .035, .065, .08, .085, .078, .065, .05, .038, .03, .026, .024, .018],
        tamY=[.012, .008, .004, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], n=[2.2] * 13,
        lung=C(.40, .45, .50), bung=C(.95, .95, .93), ranh=-0.12, ranhSong=.08, ranhMem=.05,
        mat=dict(t=.105, goc=12, r=.0085), coHam=True, duoiNgang=False,
        vay=[("lung", .34, 90, VAY_LUNG_CAMAP), ("ngucP", .26, -42, nhan(VAY_NGUC_CAMAP, .82)), ("lung", .79, 90, nhan(VAY_NHO, .55)),
             ("bung", .79, -90, nhan(VAY_NHO, .5)), ("bungP", .58, -70, nhan(VAY_NHO, .8)),
             ("duoiTren", .93, 0, DUOI_TREN_CAMAP), ("duoiDuoi", .93, 0, DUOI_DUOI_CAMAP), ("got", .9, 0, nhan2(VAY_NHO, 1.4, .5))],
        chiTiet=["mang5", "mui"]),
    "Megalodon": dict(L=26, ten="Megalodon",
        rong=[.004, .05, .085, .105, .11, .105, .093, .077, .058, .04, .028, .022, .016],
        caoT=[.004, .05, .085, .108, .115, .108, .096, .08, .062, .046, .034, .03, .021],
        caoD=[.004, .04, .075, .092, .098, .09, .075, .057, .043, .033, .028, .025, .019],
        tamY=[.012, .008, .004, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], n=[2.25] * 13,
        lung=C(.30, .33, .37), bung=C(.90, .89, .86), ranh=-0.1, ranhSong=.1, ranhMem=.06,
        mat=dict(t=.1, goc=12, r=.0075), coHam=True, duoiNgang=False,
        vay=[("lung", .33, 90, nhan2(VAY_LUNG_CAMAP, 1.05, .95)), ("ngucP", .26, -42, nhan(VAY_NGUC_CAMAP, .82)), ("lung", .79, 90, nhan(VAY_NHO, .5)),
             ("bung", .79, -90, nhan(VAY_NHO, .45)), ("bungP", .58, -70, nhan(VAY_NHO, .75)),
             ("duoiTren", .93, 0, nhan(DUOI_TREN_CAMAP, .95)), ("duoiDuoi", .93, 0, nhan(DUOI_DUOI_CAMAP, 1.05)),
             ("got", .9, 0, nhan2(VAY_NHO, 1.4, .55))],
        chiTiet=["mang5", "mui", "seo"]),
    "CaHeo": dict(L=4.236, ten="Cá heo mũi chai",
        rong=[.012, .022, .06, .083, .095, .093, .085, .07, .055, .038, .025, .016, .01],
        caoT=[.012, .026, .085, .105, .11, .108, .10, .088, .074, .062, .05, .036, .015],
        caoD=[.012, .028, .065, .088, .10, .10, .092, .078, .06, .045, .035, .028, .015],
        tamY=[-.03, -.026, -.006, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], n=[2.1] * 13,
        lung=C(.36, .40, .46), suon=C(.58, .62, .68), bung=C(.93, .92, .93), ranh=-0.3, ranhSong=.05, ranhMem=.12,
        aoChoang=True, mat=dict(t=.165, goc=-4, r=.011), coHam=False, duoiNgang=True,
        vay=[("lung", .42, 90, VAY_LUNG_CAHEO), ("ngucP", .27, -45, VAY_NGUC_CAHEO), ("duoiNgang", .955, 0, nhan(DUOI_CAVOI, .95))],
        chiTiet=["mieng_heo", "lothothe", "nep_mo"]),
    "CaVoiXanh": dict(L=26, ten="Cá voi xanh",
        rong=[.028, .062, .078, .084, .085, .082, .076, .066, .052, .036, .022, .014, .01],
        caoT=[.012, .028, .044, .055, .06, .062, .06, .055, .047, .038, .03, .022, .012],
        caoD=[.02, .048, .064, .07, .07, .066, .06, .05, .04, .03, .022, .016, .01],
        tamY=[0] * 13, n=[2.5, 2.5, 2.4] + [2.3] * 10,
        lung=C(.40, .48, .58), bung=C(.55, .62, .70), ranh=-0.55, ranhSong=.04, ranhMem=.3, dom=(C(.62, .68, .76), 90, .012),
        mat=dict(t=.21, goc=-38, r=.005), coHam=False, duoiNgang=True,
        vay=[("lung", .74, 90, nhan(VAY_LUNG_CAHEO, .28)), ("ngucP", .3, -50, nhan2(VAY_NGUC_CAHEO, .9, 1.1)),
             ("duoiNgang", .955, 0, nhan(DUOI_CAVOI, .85))],
        chiTiet=["ranh_hong", "mieng_voi", "lothodoi", "be_chan"]),
    "CaVoiTrang": dict(L=4.236, ten="Cá voi trắng (beluga)",
        rong=[.03, .085, .092, .1, .118, .125, .12, .105, .085, .06, .038, .022, .012],
        caoT=[.03, .11, .118, .108, .118, .125, .12, .105, .085, .062, .042, .028, .012],
        caoD=[.03, .07, .085, .095, .11, .12, .115, .1, .08, .058, .04, .025, .012],
        tamY=[-.02, .01, .012, .004, 0, 0, 0, 0, 0, 0, 0, 0, 0], n=[2.1] * 13,
        lung=C(.93, .93, .89), bung=C(.96, .96, .93), ranh=-0.4, ranhSong=0, ranhMem=.4,
        mat=dict(t=.14, goc=-8, r=.01), coHam=False, duoiNgang=True,
        vay=[("ngucP", .28, -50, VAY_NGUC_MAI), ("duoiNgang", .955, 0, nhan2(DUOI_CAVOI, .85, .95))],
        chiTiet=["mieng_heo", "lothothe", "nep_co", "go_lung"]),
    "CaNhaTang": dict(L=16, ten="Cá nhà táng",
        rong=[.072, .085, .088, .088, .082, .08, .076, .066, .052, .038, .026, .016, .01],
        caoT=[.09, .105, .108, .105, .095, .085, .078, .07, .058, .045, .034, .024, .012],
        caoD=[.05, .06, .065, .07, .075, .078, .075, .065, .052, .04, .03, .02, .012],
        tamY=[.03, .03, .025, .015, .005, 0, 0, 0, 0, 0, 0, 0, 0], n=[3.6, 3.3, 3.0, 2.6, 2.3] + [2.2] * 8,
        lung=C(.27, .27, .30), bung=C(.36, .36, .39), ranh=-0.6, ranhSong=0, ranhMem=.3,
        mat=dict(t=.31, goc=-40, r=.006), coHam=False, duoiNgang=True,
        vay=[("lung", .6, 90, GU_NHO), ("lung", .71, 90, nhan(GU_NHO, .45)), ("lung", .76, 90, nhan(GU_NHO, .4)),
             ("lung", .81, 90, nhan(GU_NHO, .35)), ("ngucP", .32, -55, nhan(VAY_NGUC_MAI, .7)), ("duoiNgang", .955, 0, nhan(DUOI_CAVOI, .9))],
        chiTiet=["ham_nha_tang", "lotho_trai", "nep_nhan"]),
}
TRANG, DEN, RANG, MIENG, NUOU = (1, 1, 1), (0.03, 0.03, 0.035), (0.96, 0.94, 0.86), (0.42, 0.10, 0.12), (0.78, 0.42, 0.44)
HAM_T0, HAM_T1 = 0.05, 0.19

MAT_DEF = [("Mat_SV_Than", (0.5, 0.6, 0.8)), ("Mat_Eye_Black", DEN), ("Mat_SV_Rang", RANG), ("Mat_SV_Mieng", MIENG)]
THAN, MAT_DEN, MAT_RANG, MAT_MIENG = range(len(MAT_DEF))


def lin(c): return tuple(x ** 2.2 for x in c)
def lerp(a, b, t): t = max(0.0, min(1.0, t)); return tuple(x + (y - x) * t for x, y in zip(a, b))
def smooth(t): t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)
def nhan_mau(c, k): return tuple(min(1, x * k) for x in c)


def mau(a, t):
    """Nội suy Catmull-Rom (mượt) qua các điểm điều khiển."""
    x = max(0.0, min(1.0, t)) * (len(a) - 1)
    i = min(int(x), len(a) - 2); u = x - i
    p0, p1, p2, p3 = a[max(i - 1, 0)], a[i], a[i + 1], a[min(i + 2, len(a) - 1)]
    return max(0.0, 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))


def U(x, y, z):
    """Tọa độ Unity (x phải, y lên, z = mũi) → Blender (mũi −Y, lên +Z) — giống quy ước tau.py."""
    return Vector((-x, -z, y))


def sieu(c, n):   # siêu elip: |c|^(2/n) giữ dấu
    return math.copysign(abs(c) ** (2.0 / n), c)


def diem_than(d, t, a, nong=0.0):
    """Điểm trên da ở vị trí t (0 mũi…1 đuôi), góc a (0 = bên phải, π/2 = lưng). `nong` đẩy ra ngoài theo pháp tuyến (phần L)."""
    L = d["L"]; n = mau(d["n"], t)
    c, s = math.cos(a), math.sin(a)
    x = mau(d["rong"], t) * sieu(c, n)
    y = mau(d["tamY"], t) + (mau(d["caoT"], t) if s > 0 else mau(d["caoD"], t)) * sieu(s, n)
    p = Vector((x * L, y * L, L * 0.5 - t * L))
    if nong:
        tam = Vector((0, mau(d["tamY"], t) * L, p.z))
        k = p - tam
        if k.length > 1e-6: p += k.normalized() * nong * L
    return p


class Luoi:
    """Gom đỉnh (tọa độ Unity) + màu + tam giác, rồi đổ vào bmesh."""
    def __init__(self): self.v, self.c, self.f = [], [], []   # f: (i, j, k, mat)

    def dinh(self, p, col): self.v.append(Vector(p)); self.c.append(col); return len(self.v) - 1
    def tam(self, a, b, d, m=THAN): self.f.append((a, b, d, m))
    def tam_phang(self, a, b, d, col, m=THAN): self.tam(self.dinh(a, col), self.dinh(b, col), self.dinh(d, col), m)

    def tam_ra(self, a, b, d, tam, col, m=THAN):
        if (b - a).cross(d - a).dot((a + b + d) / 3 - tam) < 0: b, d = d, b   # chiều quấn kiểu Unity
        self.tam_phang(a, b, d, col, m)

    def tu_giac_ra(self, a, b, c, e, tam, col, m=THAN):
        self.tam_ra(a, b, c, tam, col, m); self.tam_ra(a, c, e, tam, col, m)

    def cau(self, tam, r, col, m, kinh=10, vi=6, dep=(1, 1, 1)):
        g = len(self.v)
        for i in range(vi + 1):
            ph = math.pi * i / vi
            for j in range(kinh):
                th = 2 * math.pi * j / kinh
                q = Vector((math.sin(ph) * math.cos(th) * dep[0], math.cos(ph) * dep[1], math.sin(ph) * math.sin(th) * dep[2]))
                self.dinh(tam + r * q, col)
        for i in range(vi):
            for j in range(kinh):
                a = g + i * kinh + j; b = g + i * kinh + (j + 1) % kinh
                self.tam(a, b, a + kinh, m); self.tam(b, b + kinh, a + kinh, m)

    def vay(self, goc, X, Y, cap, L, day, col_goc, col_ngon):
        """Vây cong: dải thang từ gốc tới ngọn theo cặp (mép trước, mép sau); dày thuôn dần, mép mỏng như lưỡi dao."""
        Z = X.cross(Y).normalized()
        k = len(cap)
        P = lambda q: goc + X * (q[0] * L) + Y * (q[1] * L)
        tam = P(((cap[0][0][0] + cap[0][1][0]) / 2, (cap[-1][0][1]) * 0.4))
        tren, duoi = [], []
        for i, (a, b) in enumerate(cap):
            u = i / max(k - 1, 1)
            dd = day * L * (1 - 0.8 * u)
            col = lerp(col_goc, col_ngon, u)
            pa, pb = P(a), P(b)
            giua = (pa + pb) / 2
            tren.append((pa, giua + Z * dd * .5, pb, col)); duoi.append((pa, giua - Z * dd * .5, pb, col))
        for i in range(k - 1):
            for S in (tren, duoi):
                a0, m0, b0, c0 = S[i]; a1, m1, b1, c1 = S[i + 1]
                if (a1 - b1).length > 1e-6:
                    self.tu_giac_ra(a0, m0, m1, a1, tam, c0); self.tu_giac_ra(m0, b0, b1, m1, tam, c0)
                else:
                    self.tam_ra(a0, m0, a1, tam, c0); self.tam_ra(m0, b0, a1, tam, c0)

    def soc(self, d, duong, rong, nong, col, m=THAN):
        """Dải mảnh nằm sát da theo chuỗi (t, góc độ): khe mang, đường miệng, rãnh họng, nếp nhăn, sẹo."""
        L = d["L"]
        pts = [diem_than(d, t, math.radians(a), nong) for t, a in duong]
        tam_truc = lambda p, t: Vector((0, mau(d["tamY"], t) * L, p.z))
        for i in range(len(pts) - 1):
            p0, p1 = pts[i], pts[i + 1]
            t0, t1 = duong[i][0], duong[i + 1][0]
            n0 = (p0 - tam_truc(p0, t0)).normalized(); n1 = (p1 - tam_truc(p1, t1)).normalized()
            dir = (p1 - p0).normalized()
            b0 = dir.cross(n0).normalized() * rong * L * .5; b1 = dir.cross(n1).normalized() * rong * L * .5
            truc = (p0 + p1) / 2 - (n0 + n1) * L   # điểm "trong thân" để chọn chiều mặt
            self.tu_giac_ra(p0 - b0, p0 + b0, p1 + b1, p1 - b1, truc, col, m)


def mau_da(d, t, a, p, rnd_dom):
    """Màu da: lưng sẫm → bụng sáng (ranh giới lượn sóng), áo choàng cá heo, đốm cá voi xanh."""
    s = math.sin(a)
    ranh = d["ranh"] + d["ranhSong"] * math.sin(t * 25 + 1.3) * (1 if t > 0.1 else 0)
    k = smooth((s - ranh) / max(d["ranhMem"], 1e-3) * 0.5 + 0.5)
    col = lerp(d["bung"], d["lung"], k)
    if d.get("aoChoang"):   # cá heo: sườn xám nhạt ở giữa, áo choàng lưng sẫm hẹp dần về đuôi
        aoc = 0.35 + 0.35 * smooth((t - 0.2) / 0.5)
        col = lerp(d["bung"], d["suon"], smooth((s - ranh) / 0.15 + 0.5))
        col = lerp(col, d["lung"], smooth((s - aoc) / 0.2 + 0.5))
    if d.get("dom"):
        md, so, r = d["dom"]
        for q in rnd_dom:
            if (p - q).length < r * d["L"] * 1.0: col = lerp(col, md, 0.62)
    # bóng đục nhẹ theo chiều dài (da thật không đều màu)
    k2 = 1 + 0.04 * math.sin(t * 61 + a * 3) + 0.03 * math.sin(t * 17 - a * 5)
    return nhan_mau(col, k2)


def dung(d):
    L = d["L"]; g = Luoi(); rnd = random.Random(hash(d["ten"]) & 0xffff)
    rnd_dom = []
    if d.get("dom"):
        _, so, _ = d["dom"]
        for _ in range(so):
            t = rnd.uniform(0.1, 0.9); a = rnd.uniform(-0.6, math.pi + 0.6)
            rnd_dom.append(diem_than(d, t, a))
    # thân: vòng dày hơn ở đầu và đuôi
    ts = [(1 - math.cos(math.pi * i / (N_DOC - 1))) / 2 * 0.15 + (i / (N_DOC - 1)) * 0.85 for i in range(N_DOC)]
    for t in ts:
        for j in range(N_VONG):
            a = 2 * math.pi * j / N_VONG
            p = diem_than(d, t, a)
            g.dinh(p, mau_da(d, t, a, p, rnd_dom))
    M = N_VONG
    for i in range(N_DOC - 1):
        for j in range(M):
            a = i * M + j; b = i * M + (j + 1) % M
            g.tam(a, a + M, b); g.tam(b, a + M, b + M)
    mui = g.dinh((0, mau(d["tamY"], 0) * L, L * 0.5 + 0.004 * L), lerp(d["lung"], d["bung"], 0.5))
    duoi = g.dinh((0, mau(d["tamY"], 1) * L, -L * 0.5 - 0.002 * L), d["lung"])
    o = (N_DOC - 1) * M
    for j in range(M):
        g.tam(mui, j, (j + 1) % M); g.tam(duoi, o + (j + 1) % M, o + j)

    lung, bung = d["lung"], d["bung"]
    vay_mau = lerp(lung, bung, 0.12)
    day = 0.022
    for kieu, t, goc_do, cap in d["vay"]:
        if kieu in ("lung", "bung"):
            a = math.radians(goc_do)
            goc = diem_than(d, t, a, -0.006)
            Y = Vector((0, 1 if kieu == "lung" else -1, 0)); X = Vector((0, 0, -1))
            g.vay(goc, X, Y, cap, L, day, lung if kieu == "lung" else vay_mau, nhan_mau(lung, .85))
        elif kieu in ("ngucP", "bungP"):
            for ben in (1, -1):
                a = math.radians(goc_do)
                goc = diem_than(d, t, a, -0.004); goc.x *= ben
                ra = math.radians(-32 if kieu == "ngucP" else -55)
                Y = Vector((ben * math.cos(ra), math.sin(ra), -0.45)).normalized(); X = Vector((0, -0.25, -1)).normalized()
                g.vay(goc, X, Y, cap, L, day, vay_mau, nhan_mau(lung, .8))
        elif kieu in ("duoiTren", "duoiDuoi"):
            goc = Vector((0, mau(d["tamY"], t) * L, L * 0.5 - t * L))
            Y = Vector((0, 1 if kieu == "duoiTren" else -1, 0)); X = Vector((0, 0, -1))
            g.vay(goc, X, Y, cap, L, day * 1.2, lung, nhan_mau(lung, .8))
        elif kieu == "duoiNgang":
            goc = Vector((0, mau(d["tamY"], t) * L, L * 0.5 - t * L))
            for ben in (1, -1):
                g.vay(goc, Vector((0, 0, -1)), Vector((ben, 0, 0)), cap, L, day * .9, lung, nhan_mau(lung, .8))
        elif kieu == "got":   # gờ ngang ở cuống đuôi cá mập
            for ben in (1, -1):
                goc = diem_than(d, t, 0 if ben > 0 else math.pi, -0.003)
                g.vay(goc, Vector((0, 0, -1)), Vector((ben, 0, 0)), cap, L, day * .6, lung, lung)

    # mắt: nhãn cầu sẫm bóng, hơi lồi, có viền mí và đốm sáng nhỏ
    m = d["mat"]
    for ben in (1, -1):
        p = diem_than(d, m["t"], math.radians(m["goc"])); p.x *= ben
        nrm = (p - Vector((0, mau(d["tamY"], m["t"]) * L, p.z))).normalized()
        r = m["r"] * L
        g.cau(p + nrm * r * 0.1, r * 1.35, nhan_mau(lung, .7), THAN, 10, 6, (1, .8, 1))   # mí mắt
        g.cau(p + nrm * r * 0.55, r, DEN, MAT_DEN, 10, 6)
        g.cau(p + nrm * r * 1.3 + Vector((0, r * .35, r * .3)), r * 0.2, TRANG, MAT_DEN, 6, 4)

    ct = d["chiTiet"]; sam = nhan_mau(lung, .55); nong = 0.0025
    for ben in (1, -1):
        B = lambda a: a if ben > 0 else 180 - a
        if "mang5" in ct:     # 5 khe mang cong
            for k in range(5):
                t = 0.185 + k * 0.016
                g.soc(d, [(t + .004, B(-28)), (t, B(-10)), (t - .002, B(8)), (t + .002, B(22))], .0045, nong, sam)
        if "mui" in ct:       # lỗ mũi trước mõm
            g.soc(d, [(.03, B(-35)), (.04, B(-30))], .006, nong, DEN)
        if "seo" in ct:       # sẹo trắng trên sườn megalodon
            for k in range(4):
                t = rnd.uniform(.3, .7); a = rnd.uniform(-10, 50)
                g.soc(d, [(t, B(a)), (t + .02, B(a + rnd.uniform(-12, 12))), (t + .04, B(a + rnd.uniform(-18, 18)))], .0022, nong * .6, nhan_mau(lung, 1.35))
        if "mieng_heo" in ct:  # đường miệng cười từ mõm ra sau
            g.soc(d, [(.0, B(-60)), (.03, B(-40)), (.07, B(-32)), (.11, B(-26)), (.13, B(-18))], .004, nong, sam)
        if "nep_mo" in ct:     # nếp gấp giữa mõm và trán
            g.soc(d, [(.075, B(30)), (.08, B(60)), (.082, B(90))], .004, nong * .5, nhan_mau(lung, .8))
        if "nep_co" in ct:     # nếp cổ cá voi trắng
            for k in range(3):
                g.soc(d, [(.17 + k * .015, B(-40)), (.17 + k * .015, B(0)), (.17 + k * .015, B(40))], .003, nong, (.86, .86, .82))
        if "mieng_voi" in ct:  # đường miệng cá voi xanh cong xuống
            g.soc(d, [(.0, B(-20)), (.06, B(-12)), (.13, B(-12)), (.2, B(-22)), (.23, B(-35))], .003, nong, sam)
        if "be_chan" in ct:    # gờ chắn nước trước lỗ thở
            pass
        if "nep_nhan" in ct:   # da nhăn nheo cá nhà táng
            for k in range(26):
                t = rnd.uniform(.36, .88); a = rnd.uniform(-35, 70); dt = rnd.uniform(.02, .05)
                g.soc(d, [(t, B(a)), (t + dt * .5, B(a + rnd.uniform(-6, 6))), (t + dt, B(a + rnd.uniform(-8, 8)))], .0022, nong * .6,
                      nhan_mau(lung, rnd.choice((.86, 1.14))))
    if "ranh_hong" in ct:      # rãnh họng (nếp xếp) cá voi xanh: từ cằm tới rốn
        for k in range(17):
            a = -160 + k * 8.5
            g.soc(d, [(.02, a), (.12, a), (.25, a), (.38, a * .9 - 9), (.45, -90 + (a + 90) * .5)], .004, nong, nhan_mau(d["bung"], .72))
    if "go_lung" in ct:        # gờ lưng thấp chạy dọc (cá voi trắng không có vây lưng)
        g.soc(d, [(.42 + k * .03, 90) for k in range(9)], .014, .003, nhan_mau(lung, .93))
    if "lothothe" in ct:       # lỗ thở hình trăng lưỡi liềm
        g.soc(d, [(.155, 75), (.15, 90), (.155, 105)], .008, nong, DEN)
    if "lothodoi" in ct:       # hai lỗ thở + gờ chắn
        for a in (84, 96):
            g.soc(d, [(.15, a), (.165, a)], .005, nong, DEN)
        g.soc(d, [(.138, 70), (.135, 90), (.138, 110)], .012, nong * 3, nhan_mau(lung, 1.1))
    if "lotho_trai" in ct:     # cá nhà táng: lỗ thở chếch trái ở đỉnh trán
        g.soc(d, [(.01, 110), (.025, 115), (.035, 108)], .009, nong, DEN)
    if "ham_nha_tang" in ct:   # hàm dưới hẹp dài có răng, mép trắng
        for ben in (1, -1):
            pts = [(.04, -88), (.1, -86), (.18, -82), (.26, -78), (.3, -72)]
            g.soc(d, [(t, a if ben > 0 else -180 - a) for t, a in pts], .018, nong * 4, (.86, .86, .84))

    ham, ban_le = None, Vector()
    if d["coHam"]:
        # răng hàm trên: tam giác răng cưa hai hàng
        for k in range(11):
            t = HAM_T0 + 0.005 + k * (HAM_T1 - HAM_T0 - 0.01) / 10
            for ben in (1, -1):
                p = diem_than(d, t, math.radians(-62 if ben > 0 else -118), -0.002)
                r = (0.006 + 0.004 * math.sin(k / 10 * math.pi)) * L
                tam = p + Vector((0, r * 4, 0))
                g.tam_ra(p + Vector((0, 0, r)), p - Vector((0, 0, r)), p + Vector((0, -r * 2.4, 0)), tam, RANG, MAT_RANG)
                g.tam_ra(p - Vector((ben * r * .3, 0, r)), p + Vector((-ben * r * .3, 0, r)), p + Vector((-ben * r * .3, -r * 2.4, 0)),
                         p + Vector((ben * r * 4, 0, 0)), RANG, MAT_RANG)
        # vòm miệng (đỏ sẫm) dưới đầu, chỉ thấy khi há
        for k in range(6):
            t0 = HAM_T0 + k * (HAM_T1 - HAM_T0) / 6; t1 = t0 + (HAM_T1 - HAM_T0) / 6
            pa, pb = diem_than(d, t0, math.radians(-62), -0.004), diem_than(d, t0, math.radians(-118), -0.004)
            pc, pd = diem_than(d, t1, math.radians(-118), -0.004), diem_than(d, t1, math.radians(-62), -0.004)
            g.tu_giac_ra(pa, pb, pc, pd, (pa + pb) / 2 + Vector((0, L, 0)), MIENG, MAT_MIENG)
        # hàm dưới: khối cong trong hệ bản lề
        ban_le = diem_than(d, HAM_T1, -math.pi / 2) + Vector((0, 0.035 * L, 0))
        h = Luoi(); S = 8; vong = []
        for i in range(S):
            u = i / (S - 1)
            t = HAM_T1 + (HAM_T0 + 0.01 - HAM_T1) * u
            rr = mau(d["rong"], t) * L * 0.9
            sau = mau(d["caoD"], HAM_T1) * L * (0.55 - 0.35 * u)
            z = (L * 0.5 - t * L) - ban_le.z
            vong.append([h.dinh((rr, 0, z), NUOU), h.dinh((rr * .85, -sau * .6, z), d["bung"]), h.dinh((0, -sau, z), d["bung"]),
                         h.dinh((-rr * .85, -sau * .6, z), d["bung"]), h.dinh((-rr, 0, z), NUOU)])
        for i in range(S - 1):
            for j in range(4):
                h.tam(vong[i][j], vong[i + 1][j], vong[i][j + 1]); h.tam(vong[i][j + 1], vong[i + 1][j], vong[i + 1][j + 1])
            a, b, c, e = h.v[vong[i][0]], h.v[vong[i + 1][0]], h.v[vong[i + 1][4]], h.v[vong[i][4]]
            h.tu_giac_ra(a, b, c, e, (a + e) / 2 - Vector((0, L, 0)), MIENG, MAT_MIENG)   # lưỡi/lòng hàm nhìn lên
        for i in (0, S - 1):
            ctr = sum((h.v[x] for x in vong[i]), Vector()) / 5
            for j in range(4):
                a, b = h.v[vong[i][j]], h.v[vong[i][j + 1]]
                h.tam_phang(ctr, a, b, d["bung"]); h.tam_phang(ctr, b, a, d["bung"])
        for i in range(S - 1):
            for j in (0, 4):
                p = (h.v[vong[i][j]] + h.v[vong[i + 1][j]]) * 0.5; r = (0.005 + 0.003 * math.sin(i / (S - 1) * math.pi)) * L
                tam = p - Vector((0, r * 4, 0))
                h.tam_ra(p + Vector((0, 0, r)), p - Vector((0, 0, r)), p + Vector((0, r * 2.4, 0)), tam, RANG, MAT_RANG)
                h.tam_ra(p - Vector((0, 0, r)), p + Vector((0, 0, r)), p + Vector((0, r * 2.4, 0)), p + Vector((r * 4 * (1 if j == 0 else -1), 0, 0)), RANG, MAT_RANG)
        ham = h
    return g, ham, ban_le


def make_materials():
    out = []
    for name, rgb in MAT_DEF:
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True
        nodes = m.node_tree.nodes
        b = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Roughness"].default_value = 0.32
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
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 24
    sc.render.resolution_x, sc.render.resolution_y = 800, 400
    sc.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w"); sc.world = w
    try:
        w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.82, 0.95, 1)
    except Exception: pass
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sun.data.energy = 3.6
    sun.rotation_euler = (0.75, 0.15, -0.7); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = "ORTHO"; cam.data.ortho_scale = L * 1.12
    ctr = Vector((0, 0, 0)); dv = Vector((-1.0, -0.35, 0.3)).normalized()
    cam.location = ctr + dv * L * 3
    cam.rotation_euler = (ctr - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = os.path.join(OUT, f"xem_SV_{ten}.png")
    bpy.ops.render.render(write_still=True)


for k, v in BANG.items():
    build(k, v)
