"""Tiệm 4 "Hộp Quà Vui" (quà Trung thu & đồ chơi giấy) — vỏ ngoài + nội thất, dựng tay theo concept 04-*-ngoai/trong.png.

Chạy (dựng + xuất, không render):
  "E:/Apps/Blender-5.3/blender.exe" -b --factory-startup --python blender/shops/build_04.py -- [--blend <file.blend>]
Ra: client/assets/models/shops/04-ngoai.glb, 04-trong.glb, 04.json (+ .blend cho render_shop.py).
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shop_kit as S
from shop_kit import (Kit, mix, table, shelf_unit, counter, register, seller, gift, mooncake, crayon_cup, seed_packet,
                      balloon, kite, star_lantern, hanging_lantern, wall_window, chalkboard, frame)

PI = math.pi
IX, IY = S.W / 2 - S.WT, S.D / 2 - S.WT
FLOWERS = ("do", "vang", "hong", "cam", "lam", "luc")


def balloon_bunch(k, c, n=9, top=2.3, spread=0.42, s=1.0):
    """Chùm bóng bay: đế gỗ chữ thập + túi cát + 9 quả nhiều màu, dây tụ về 1 điểm."""
    x, y, z = c
    k.box((x, y, z + 0.03), (0.5, 0.08, 0.06), "go_toi")
    k.box((x, y, z + 0.03), (0.08, 0.5, 0.06), "go_toi")
    k.ball((x, y, z + 0.12), 0.09, "dong", seg=8, rings=5, s=(1, 1, 0.8))
    knot = (x, y, z + 0.2)
    cols = ("do", "vang", "lam", "luc", "hong", "cam", "do", "lam", "vang", "luc", "hong")
    for i in range(n):
        a = i * 2.39996
        rr = spread * (0.35 + 0.65 * ((i * 7) % n) / n)
        h = top - 0.45 * ((i * 5) % 3) / 2 + (0.1 if i == 0 else 0)
        balloon(k, (x + math.cos(a) * rr * s, y + math.sin(a) * rr * s, z + h * s), cols[i % len(cols)], r=0.19 * s,
                string_to=knot)
    k.solid(x, y, 0.5, 0.5)


def tube_rack(k, c, rz=0.0, w=0.62):
    """Giá pháo giấy (ống giấy cuộn nhiều màu, chấm hoa văn) — 2 hàng."""
    with k.at(c, rz):
        k.box((0, 0, 0.05), (w, 0.36, 0.06), "go")
        for sx in (-1, 1):
            k.box((sx * (w / 2 - 0.03), 0, 0.42), (0.05, 0.34, 0.8), "go")
        k.box((0, -0.1, 0.42), (w, 0.04, 0.05), "go_toi")
        k.box((0, 0.1, 0.62), (w, 0.04, 0.05), "go_toi")
        cols = ("do", "lam", "vang", "luc", "hong", "cam", "do", "lam")
        for i in range(5):
            x = -w / 2 + 0.1 + i * (w - 0.2) / 4
            for row, (yy, hh) in enumerate(((-0.08, 0.75), (0.09, 0.95))):
                col = cols[(i + row * 3) % len(cols)]
                k.cyl((x, yy, 0.08 + hh / 2), 0.045, hh, col, seg=8)
                for j in range(3):
                    k.ball((x, yy - 0.045, 0.2 + j * hh / 3.5), 0.012, "vang" if col != "vang" else "do", seg=5, rings=3)
                k.cyl((x, yy, 0.08 + hh + 0.01), 0.03, 0.02, "dong", seg=6)
        k.solid(0, 0, w, 0.4)


def seed_rack(k, c, rz=0.0, w=1.3, rows=2, per=6):
    """Kệ bậc thang hạt giống: gói hạt có hình hoa, nghiêng như concept."""
    with k.at(c, rz):
        d = 0.5
        k.prism([(-d / 2, 0), (d / 2, 0), (d / 2, 0.95), (-d / 2, 0.36)], -w / 2, w / 2, "go", plane="YZ")
        for r in range(rows):
            y = -d / 2 + 0.1 + r * 0.26
            z = 0.42 + r * 0.25
            k.box((0, y - 0.05, z), (w - 0.04, 0.05, 0.08), "go_toi")
            for i in range(per):
                x = -w / 2 + 0.14 + i * (w - 0.28) / (per - 1)
                seed_packet(k, (x, y, z), FLOWERS[(i + r * 2) % 6], tilt=0.3)
        k.solid(0, 0, w, d)


def gift_table(k, c, rz=0.0, w=1.2, d=0.75, h=0.78):
    with k.at(c, rz):
        table(k, (0, 0, 0), w, d, h, shelf=True)
        gift(k, (-0.32, 0.05, h), 0.4, 0.3, 0.24, "do", "vang")
        gift(k, (-0.3, 0.12, h + 0.28), 0.3, 0.24, 0.3, "do", "vang", rz=0.25)
        k.box((0.22, -0.02, h + 0.015), (0.5, 0.38, 0.03), "trang")          # khay
        k.box((0.22, -0.02, h + 0.03), (0.44, 0.32, 0.01), mix("dong", "trang", 0.4))
        for i in range(3):
            for j in range(2):
                mooncake(k, (0.07 + i * 0.15, -0.1 + j * 0.16, h + 0.035))
        gift(k, (0.0, 0.0, 0.2), 0.45, 0.4, 0.22, "vang", "do", bow=False)   # hộp dưới gầm
        gift(k, (0.4, 0.05, 0.2), 0.3, 0.3, 0.2, "luc", "vang", bow=False)
        k.mark("can_ban_qua", (0, 0, h + 0.15))


def lantern_shelf(k, c, rz=0.0, w=1.4):
    """Kệ đèn: đèn ông sao nhỏ, lồng đèn xếp, hộp bánh."""
    with k.at(c, rz):
        zs = shelf_unit(k, (0, 0, 0), w, 0.4, 1.6, 3)
        for i, col in enumerate(("do", "vang", "cam", "do")):
            k.cyl((-0.45 + i * 0.3, 0.0, zs[0] + 0.15), 0.1, 0.28, col, seg=8, mat="den")
            k.cyl((-0.45 + i * 0.3, 0.0, zs[0] + 0.3), 0.06, 0.03, "dong", seg=6)
        for i in range(3):
            star_lantern(k, (-0.4 + i * 0.4, 0.0, zs[1] + 0.2), r=0.17, rope=0.0)
        for i, col in enumerate(("do", "vang", "do")):
            gift(k, (-0.4 + i * 0.4, 0.0, zs[2]), 0.3, 0.26, 0.18, col, "vang" if col == "do" else "do", bow=False)


def lantern_row(k, y, z_bar, x0, x1, kinds):
    """Thanh treo dưới mái hiên / dầm + hàng đèn ông sao và lồng đèn tròn xen kẽ."""
    k.box(((x0 + x1) / 2, y, z_bar), (x1 - x0 + 0.2, 0.04, 0.04), "go_toi")
    n = len(kinds)
    for i, (kind, col) in enumerate(kinds):
        x = x0 + i * (x1 - x0) / (n - 1)
        if kind == "sao":
            star_lantern(k, (x, y, z_bar - 0.42), r=0.22, rope=0.18)
        else:
            hanging_lantern(k, (x, y, z_bar - 0.36), col, r=0.16, rope=0.18)


# ------------------------------------------------------------------ hàng bày vỉa hè
def exterior(k):
    F = S.FRONT
    balloon_bunch(k, (-3.0, F - 1.35, 0), n=10, top=2.1, spread=0.45)
    gift_table(k, (-2.2, F - 0.55, 0), w=1.15, d=0.55, h=0.75)
    table(k, (-1.4, F - 0.6, 0), 0.7, 0.45, 0.62, shelf=False)
    for i, cup in enumerate(("lam", "vang", "do")):
        crayon_cup(k, (-1.6 + i * 0.2, F - 0.6, 0.62), cup)
    k.box((-1.4, F - 0.85, 0.3), (0.6, 0.04, 0.4), "go_toi")
    lantern_row(k, F - 1.3, 2.72, -2.45, 2.45, [("sao", "do"), ("tron", "vang"), ("tron", "do"), ("sao", "do"),
                                                ("tron", "do"), ("sao", "do"), ("tron", "vang"), ("tron", "cam")])
    seed_rack(k, (1.4, F - 0.6, 0), w=0.95, rows=2, per=4)
    for i, cup in enumerate(("do", "luc")):
        crayon_cup(k, (1.15 + i * 0.5, F - 0.95, 0.0), cup)
    tube_rack(k, (2.3, F - 0.55, 0), w=0.55)
    table(k, (3.0, F - 0.75, 0), 0.6, 0.55, 0.55, shelf=False)
    kite(k, (2.92, F - 0.05, 2.0), s=0.62, cols=("do", "vang", "lam", "luc"), tail=("do", "lam"))
    kite(k, (3.18, F - 0.12, 1.55), s=0.5, cols=("vang", "luc", "do", "lam"), tail=("vang", "do"))
    kite(k, (2.85, F - 0.18, 1.2), s=0.45, cols=("lam", "do", "luc", "vang"), tail=("luc", "do"))
    for i in range(2):   # diều nằm trên bàn
        with k.at((2.95 + 0.1 * i, F - 0.75, 0.6 + 0.03 * i), 0.3 * i):
            kite(k, (0, 0, 0), s=0.35, cols=("do", "lam", "vang", "luc") if i else ("vang", "do", "luc", "lam"),
                 tail=())
    k.box((2.62, F - 0.06, 1.9), (0.04, 0.04, 1.2), "go_toi")        # cọc treo diều


def peek(k):
    counter(k, (-1.85, 2.15, 0), w=2.0, d=0.7, h=0.98)
    shelf_unit(k, (-1.85, S.D / 2 - 0.45, 0), 1.8, 0.4, 1.9, 4)
    for i, col in enumerate(("do", "vang", "do", "cam")):
        k.ball((-1.2 + i * 0.8, 1.0, 2.5), 0.16, col, seg=6, rings=4, mat="den")
    k.ball((2.2, 3.0, 2.0), 0.4, "do", seg=6, rings=4)
    k.solids.clear()


# ------------------------------------------------------------------ nội thất
def interior(k):
    # quầy + máy tính tiền + cốc bút màu + người bán (tạp dề cam) — góc sau trái
    counter(k, (-1.85, 2.15, 0), w=2.0, d=0.7, h=0.98)
    register(k, (-1.3, 2.1, 1.01), rz=math.pi)
    for x, y, cup in ((-2.55, 2.0, "lam"), (-2.3, 2.25, "vang"), (-2.05, 2.0, "do")):
        crayon_cup(k, (x, y, 1.01), cup)
    seller(k, (-1.85, 2.9, 0), apron="cam")
    k.mark("can_quay", (-1.85, 2.15, 1.0))
    # kệ sau quầy: hộp quà, hộp bánh, lồng đèn xếp
    zs = shelf_unit(k, (-1.85, IY - 0.22, 0), 1.8, 0.4, 1.9, 4)
    for lv, z in enumerate(zs[1:]):
        for i in range(3):
            col = ("do", "vang", "luc", "cam", "lam")[(i + lv) % 5]
            gift(k, (-2.45 + i * 0.6, IY - 0.22, z), 0.36, 0.3, 0.22 + 0.04 * (i % 2), col,
                 "vang" if col != "vang" else "do", bow=lv == 2)
    for i in range(4):
        k.cyl((-2.5 + i * 0.42, IY - 0.22, zs[0] + 0.14), 0.11, 0.26, ("do", "vang", "do", "cam")[i], seg=8, mat="den")
    # tường trái: cửa sổ chớp + kệ đèn + bảng giá
    wall_window(k, "trai", -0.35, z=1.7, w=1.4, h=1.2)
    lantern_shelf(k, (-IX + 0.25, -2.35, 0), rz=PI / 2, w=1.4)
    chalkboard(k, (-IX + 0.03, 1.2, 1.9), ["BẢNG GIÁ", "Đèn ông sao  15 xu", "Bánh trung thu  20 xu",
                                            "Diều giấy  10 xu"], rz=PI / 2, w=1.3, h=0.85, size=0.09)
    k.mark("can_ke_den", (-IX + 0.3, -2.35, 1.0))
    # đèn treo: ông sao + lồng đèn đỏ dọc tường trái và tường sau, 2 đèn giữa trần
    for y, kind in ((-3.0, "sao"), (-1.6, "tron"), (0.5, "sao"), (2.6, "tron")):
        if kind == "sao":
            star_lantern(k, (-IX + 0.45, y, 2.55), r=0.24, rz=PI / 2, rope=0.6)
        else:
            hanging_lantern(k, (-IX + 0.45, y, 2.6), "do", r=0.19, rope=0.55)
    for x, kind in ((-0.6, "tron"), (0.3, "sao"), (1.2, "tron")):
        if kind == "sao":
            star_lantern(k, (x, IY - 0.5, 2.55), r=0.24, rope=0.6)
        else:
            hanging_lantern(k, (x, IY - 0.5, 2.6), "do", r=0.19, rope=0.55)
    star_lantern(k, (0.0, 0.4, 2.88), r=0.24, rope=0.25)
    hanging_lantern(k, (0.0, -1.6, 2.92), "vang", r=0.17, rope=0.25)
    k.mark("can_den_treo", (-0.6, IY - 0.8, 2.4))
    # góc sau phải: chùm bóng bay + kệ hộp bánh trung thu
    balloon_bunch(k, (2.35, 3.25, 0), n=11, top=2.35, spread=0.5)
    k.mark("can_bong_bay", (2.35, 3.25, 1.8))
    zs2 = shelf_unit(k, (0.75, IY - 0.22, 0), 1.2, 0.4, 1.3, 3)
    for lv, z in enumerate(zs2):
        for i in range(3):
            k.box((0.4 + i * 0.35, IY - 0.22, z + 0.06), (0.3, 0.3, 0.12), ("do", "vang", "do")[(i + lv) % 3])
            k.box((0.4 + i * 0.35, IY - 0.22, z + 0.125), (0.2, 0.2, 0.005), "dong")
    # tường phải: 3 diều + kệ hạt giống
    for y, cols, tail in ((-1.6, ("do", "vang", "lam", "luc"), ("do", "lam")),
                          (-0.3, ("lam", "do", "luc", "vang"), ("vang", "lam")),
                          (1.0, ("luc", "lam", "vang", "do"), ("do", "vang"))):
        kite(k, (IX - 0.04, y, 2.25), rz=-PI / 2, s=0.75, cols=cols, tail=tail)
    k.mark("can_dieu", (IX - 0.1, -0.3, 2.1))
    seed_rack(k, (IX - 0.35, 0.3, 0), rz=-PI / 2, w=1.4, rows=2, per=6)
    k.mark("can_hat_giong", (IX - 0.4, 0.3, 0.7))
    # bàn quà + khay bánh trung thu giữa phòng (phải lối đi)
    gift_table(k, (1.55, 1.4, 0), w=1.2, d=0.8)
    # giá pháo giấy phía trước + chồng hộp quà góc trước phải
    tube_rack(k, (1.7, -2.1, 0), w=0.65)
    k.mark("can_phao_giay", (1.7, -2.1, 0.6))
    gift(k, (2.6, -2.9, 0), 0.5, 0.45, 0.32, "do", "vang", bow=False)
    gift(k, (2.6, -2.9, 0.34), 0.38, 0.34, 0.26, "luc", "vang", rz=0.3)
    gift(k, (2.6, -2.9, 0.62), 0.26, 0.24, 0.2, "vang", "do", rz=-0.2)
    k.solid(2.6, -2.9, 0.55, 0.5)
    for y, col in ((2.0, "do"), (2.45, "vang")):
        frame(k, (IX - 0.03, y, 1.95), col, rz=-PI / 2)


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    blend = argv[argv.index("--blend") + 1] if "--blend" in argv else os.path.join(
        r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261207-004903-thi-cong-rubik-3d-blender-tiem-3-4-ngoai-noi-that-t",
        "blend", "04.blend")
    S.run_shop("04", "Hộp Quà Vui", "cam", "HỘP QUÀ VUI", exterior, interior, counter_front_y=1.7,
               out_blend=blend, peek_fn=peek, sign_size=0.4)
