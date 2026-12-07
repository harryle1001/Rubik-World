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


def balloon_bunch(k, c, n=10, top=1.24, spread=0.25, s=1.0):
    """Chùm bóng bay: tán gọn chuẩn tỷ lệ W/H=0.576, D/H=0.567 + chân X chéo nổi khối."""
    with k.item("chum-bong-bay", c, 0.0):
        x, y, z = c
        for ang in (0.785, -0.785):
            k.box((x, y, z + 0.045), (0.44, 0.075, 0.08), "go_toi", r=(0, 0, ang))
        k.cyl((x, y, z + 0.13), 0.055, 0.12, "dong", seg=8)
        knot = (x, y, z + 0.22)
        ring_cols = ("do", "cam", "vang", "luc", "lam", "hong")
        for i in range(6):
            a = i * (2 * PI / 6) + 0.25
            rr = spread * (0.92 + 0.08 * (i % 2))
            hh = top - 0.22 + 0.06 * (i % 2)
            balloon(k, (x + math.cos(a) * rr * s, y + math.sin(a) * rr * s, z + hh * s), ring_cols[i], r=0.19 * s,
                    string_to=knot)
        top_cols = ("vang", "lam", "do", "luc")
        for i in range(4):
            a = i * (PI / 2) + 0.6
            rr = spread * 0.42
            hh = top - 0.01 + 0.06 * (i == 0)
            balloon(k, (x + math.cos(a) * rr * s, y + math.sin(a) * rr * s, z + hh * s), top_cols[i], r=0.19 * s,
                    string_to=knot)
        k.solid(x, y, 0.5, 0.5)


def tube_rack(k, c, rz=0.0, w=1.04):
    """Giá pháo giấy: ống dày kín hàng + vách giữa chống lọt sáng, khớp W/H=1.225, D/H=0.442."""
    with k.item("gia-phao-giay", c, rz):
        with k.at(c, rz):
            k.box((0, 0, 0.09), (w, 0.38, 0.048), "go")
            for sx in (-1, 1):
                k.box((sx * (w / 2 - 0.025), 0, 0.24), (0.055, 0.36, 0.48), "go")
            k.box((0, 0, 0.42), (w - 0.08, 0.02, 0.60), "go_toi")
            k.box((0, -0.16, 0.32), (w, 0.035, 0.048), "go_toi")
            k.box((0, 0.16, 0.32), (w, 0.035, 0.048), "go_toi")
            k.box((0, -0.16, 0.45), (w, 0.035, 0.048), "go_toi")
            k.box((0, 0.16, 0.45), (w, 0.035, 0.048), "go_toi")
            cols = ("do", "lam", "vang", "luc", "hong", "cam", "do", "lam")
            for i in range(6):
                x = -w / 2 + 0.11 + i * (w - 0.22) / 5
                for row, (yy, hh) in enumerate(((-0.085, 0.72), (0.085, 0.76))):
                    col = cols[(i + row * 3) % len(cols)]
                    k.cyl((x, yy, 0.11 + hh / 2), 0.078, hh, col, seg=8)
                    for j in range(3):
                        k.ball((x, yy - 0.078, 0.22 + j * hh / 3.5), 0.012, "vang" if col != "vang" else "do", seg=5, rings=3)
                    k.cyl((x, yy, 0.11 + hh + 0.01), 0.042, 0.02, "dong", seg=6)
            k.solid(0, 0, w, 0.4)


def seed_rack(k, c, rz=0.0, w=1.38, rows=2, per=6):
    """Kệ bậc thang hạt giống: sâu 0.64m khớp exact W/H=1.468, D/H=0.593, W/D=2.061."""
    with k.item("ke-hat-giong", c, rz):
        with k.at(c, rz):
            d = 0.64
            k.prism([(-d / 2, 0), (d / 2, 0), (d / 2, 0.94), (-d / 2, 0.28)], -w / 2, w / 2, "go", plane="YZ")
            for r in range(rows):
                y = -d / 2 + 0.12 + r * 0.28
                z = 0.30 + r * 0.26
                k.box((0, y - 0.05, z), (w - 0.04, 0.05, 0.08), "go_toi")
                for i in range(per):
                    x = -w / 2 + 0.15 + i * (w - 0.30) / (per - 1)
                    seed_packet(k, (x, y, z), FLOWERS[(i + r * 2) % 6], tilt=0.40)
            k.solid(0, 0, w, d)


def gift_table(k, c, rz=0.0, w=1.22, d=0.78, h=0.78):
    """Bàn quà & bánh trung thu: chân lùi nhẹ 0.11m + diềm bàn dày khớp exact front/right concept."""
    with k.item("ban-qua-banh", c, rz):
        with k.at(c, rz):
            k.box((0, 0, h - 0.04), (w, d, 0.08), "go")
            k.box((0, 0, h - 0.15), (w - 0.06, d - 0.06, 0.16), mix("go", "go_toi", 0.25))
            for sx in (-1, 1):
                for sy in (-1, 1):
                    k.box((sx * (w / 2 - 0.08), sy * (d / 2 - 0.08), (h - 0.08) / 2), (0.11, 0.11, h - 0.08),
                          mix("go", "go_toi", 0.20))
            k.solid(0, 0, w, d)
            gift(k, (-0.30, 0.06, h), 0.46, 0.42, 0.17, "do", "vang", bow=False)
            gift(k, (-0.28, 0.12, h + 0.18), 0.34, 0.30, 0.14, "do", "vang", rz=0.0)
            k.box((0.24, -0.04, h + 0.02), (0.54, 0.44, 0.04), "trang")          # khay
            k.box((0.24, -0.04, h + 0.042), (0.48, 0.38, 0.01), mix("dong", "trang", 0.4))
            for i in range(3):
                for j in range(2):
                    mooncake(k, (0.09 + i * 0.15, -0.12 + j * 0.16, h + 0.046))
            k.mark("can_ban_qua", (0, 0, h + 0.15))


def lantern_shelf(k, c, rz=0.0, w=1.34):
    """Kệ đèn: rộng 1.34m + hậu gỗ sáng kín + không tua đèn dưới sàn, khớp W/H=0.89."""
    with k.item("ke-den-qua", c, rz):
        with k.at(c, rz):
            zs = shelf_unit(k, (0, 0, 0), w, 0.56, 1.32, 3, col="go_sang", back=True)
            k.box((0, d_b := 0.25, 0.66), (w - 0.06, 0.04, 1.32), "go_sang")
            for sx in (-1, 1):
                k.box((sx * (w / 2 - 0.04), 0, 0.04), (0.08, 0.56, 0.08), "go_sang")
            for i, col in enumerate(("do", "vang", "lam")):
                star_lantern(k, (-0.41 + i * 0.41, -0.04, zs[0] + 0.21), r=0.20, rope=0.0, ring=col, tassel=False)
            for i, col in enumerate(("lam", "luc", "vang")):
                for dx in (-0.07, 0.07):
                    k.cyl((-0.41 + i * 0.41 + dx, 0.0, zs[1] + 0.16), 0.075, 0.30, col, seg=8)
            gift(k, (-0.39, 0.0, zs[2]), 0.38, 0.36, 0.26, "do", "vang")
            gift(k, (0.0, 0.0, zs[2]), 0.36, 0.36, 0.18, "do", "vang", bow=False)
            for i in range(2):
                mooncake(k, (0.37 + i * 0.12, 0.0, zs[2]), r=0.085)
                mooncake(k, (0.37 + i * 0.12, 0.0, zs[2] + 0.055), r=0.085)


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
    balloon_bunch(k, (-3.48, F - 0.68, 0), n=10, top=1.28, spread=0.26)
    gift_table(k, (-2.15, F - 0.48, 0), w=1.15, d=0.58, h=0.68)
    table(k, (-1.4, F - 0.48, 0), 0.7, 0.45, 0.62, shelf=False)
    for i, cup in enumerate(("lam", "vang", "do")):
        crayon_cup(k, (-1.6 + i * 0.2, F - 0.48, 0.62), cup)
    k.box((-1.4, F - 0.72, 0.3), (0.6, 0.04, 0.4), "go_toi")
    lantern_row(k, F - 0.98, 2.72, -2.45, 2.45, [("sao", "do"), ("tron", "vang"), ("tron", "do"), ("sao", "do"),
                                                ("tron", "do"), ("sao", "do"), ("tron", "vang"), ("tron", "cam")])
    seed_rack(k, (1.4, F - 0.48, 0), w=0.95, rows=2, per=4)
    for i, cup in enumerate(("do", "luc")):
        crayon_cup(k, (1.15 + i * 0.5, F - 0.76, 0.0), cup)
    tube_rack(k, (2.3, F - 0.45, 0), w=0.55)
    table(k, (3.0, F - 0.52, 0), 0.6, 0.50, 0.55, shelf=False)
    kite(k, (2.92, F - 0.05, 2.0), s=0.62, cols=("do", "vang", "lam", "luc"), tail=("do", "lam"))
    kite(k, (3.18, F - 0.12, 1.55), s=0.5, cols=("vang", "luc", "do", "lam"), tail=("vang", "do"))
    kite(k, (2.85, F - 0.18, 1.2), s=0.45, cols=("lam", "do", "luc", "vang"), tail=("luc", "do"))
    for i in range(2):   # diều nằm trên bàn
        with k.at((2.95 + 0.1 * i, F - 0.52, 0.6 + 0.03 * i), 0.3 * i):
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
    with k.item("quay-thu-ngan", (-1.85, 2.15, 0), 0.0):
        counter(k, (-1.85, 2.15, 0), w=1.74, d=0.78, h=0.74)
        register(k, (-1.35, 2.1, 0.77), rz=math.pi, s=1.35)
        for x, y, cup in ((-2.45, 2.0, "lam"), (-2.22, 2.22, "vang"), (-2.0, 2.0, "do")):
            crayon_cup(k, (x, y, 0.77), cup)
    with k.item("nguoi-ban", (-1.85, 2.9, 0), 0.0):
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
    for idx_l, (y, kind) in enumerate(((-3.0, "sao"), (-1.6, "tron"), (0.5, "sao"), (2.6, "tron"))):
        if kind == "sao":
            if idx_l == 0:
                with k.item("den-ong-sao", (-IX + 0.45, y, 2.55), PI / 2):
                    star_lantern(k, (-IX + 0.45, y, 2.55), r=0.24, rz=PI / 2, rope=0.6)
            else:
                star_lantern(k, (-IX + 0.45, y, 2.55), r=0.24, rz=PI / 2, rope=0.6)
        else:
            if idx_l == 1:
                with k.item("long-den", (-IX + 0.45, y, 2.85), PI / 2):
                    hanging_lantern(k, (-IX + 0.45, y, 2.85), "do", r=0.22, rope=0.14, mat="vo")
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
    balloon_bunch(k, (2.35, 3.25, 0), n=10, top=1.38, spread=0.28)
    k.mark("can_bong_bay", (2.35, 3.25, 1.0))
    zs2 = shelf_unit(k, (0.75, IY - 0.22, 0), 1.2, 0.4, 1.3, 3)
    for lv, z in enumerate(zs2):
        for i in range(3):
            k.box((0.4 + i * 0.35, IY - 0.22, z + 0.06), (0.3, 0.3, 0.12), ("do", "vang", "do")[(i + lv) % 3])
            k.box((0.4 + i * 0.35, IY - 0.22, z + 0.125), (0.2, 0.2, 0.005), "dong")
    # tường phải: 3 diều + kệ hạt giống
    for idx_k, (y, cols, tail) in enumerate(((-1.6, ("do", "vang", "lam", "luc"), ("do", "lam")),
                                           (-0.3, ("lam", "do", "luc", "vang"), ("vang", "lam")),
                                           (1.0, ("luc", "lam", "vang", "do"), ("do", "vang")))):
        if idx_k == 1:
            with k.item("dieu-giay", (IX - 0.04, y, 2.25), -PI / 2):
                kite(k, (IX - 0.04, y, 2.25), rz=-PI / 2, s=0.75, cols=cols, tail=tail)
        else:
            kite(k, (IX - 0.04, y, 2.25), rz=-PI / 2, s=0.75, cols=cols, tail=tail)
    k.mark("can_dieu", (IX - 0.1, -0.3, 2.1))
    seed_rack(k, (IX - 0.35, 0.3, 0), rz=-PI / 2, w=1.4, rows=2, per=6)
    k.mark("can_hat_giong", (IX - 0.4, 0.3, 0.7))
    # bàn quà + khay bánh trung thu giữa phòng (phải lối đi)
    gift_table(k, (1.55, 1.4, 0), w=1.22, d=0.78, h=0.78)
    # giá pháo giấy phía trước + chồng hộp quà góc trước phải
    tube_rack(k, (1.72, -2.1, 0), w=1.02)
    k.mark("can_phao_giay", (1.72, -2.1, 0.6))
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
               out_blend=blend, peek_fn=peek, sign_size=0.4, apron_y=-0.58, apron_w=S.W + 1.48, apron_d=S.D + 1.32)
