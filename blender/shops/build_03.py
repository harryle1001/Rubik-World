"""Tiệm 3 "Bạn Nhỏ Bốn Chân" (thú cưng) — vỏ ngoài + nội thất, dựng tay theo concept Flow 03-*-ngoai/trong.png.

Chạy (dựng + xuất, không render):
  "E:/Apps/Blender-5.3/blender.exe" -b --factory-startup --python blender/shops/build_03.py -- [--blend <file.blend>]
Ra: client/assets/models/shops/03-ngoai.glb, 03-trong.glb, 03.json (+ .blend cho render_shop.py).
"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shop_kit as S
from shop_kit import (Kit, mix, rug, chalkboard, frame, cat_tree, table, shelf_unit, counter, register, seller, basket, bone, bag, can, bowl, dog, cat,
                      bunny, dog_house, cage, carrier, pet_bed, hanging_lantern, wall_window, back_window, plant)

PI = math.pi
IX, IY = S.W / 2 - S.WT, S.D / 2 - S.WT


def aquarium(k, c, rz=0.0, w=1.00, d=0.62, h=0.58, stand_h=0.58, solid=True):
    """Bể cá trên bàn gỗ: khớp exact aspect W/H=0.862, D/H=0.534, mặt bàn nhô nhẹ khớp right."""
    with k.item("be-ca", c, rz):
        with k.at(c, rz):
            table(k, (0, 0, 0), w + 0.04, d + 0.04, stand_h, solid=False, shelf=True)
            for sx in (-1, 1):
                for sy in (-1, 1):
                    k.box((sx * ((w + 0.04) / 2 - 0.06), sy * ((d + 0.04) / 2 - 0.06), (stand_h - 0.06) / 2),
                          (0.11, 0.11, stand_h - 0.06), mix("go", "go_toi", 0.25))
            z0 = stand_h
            k.box((0, 0, z0 + 0.04), (w, d, 0.08), mix("dong", "kem", 0.3))               # sỏi
            for i in range(7):
                k.ball((-w / 2 + 0.1 + i * 0.14, -0.05 + 0.08 * (i % 3) - 0.08, z0 + 0.08), 0.035,
                       ("kem_toi", "trang", "dong")[i % 3], seg=5, rings=3)
            k.box((0, 0, z0 + h / 2 + 0.02), (w - 0.02, d - 0.02, h - 0.1), "nuoc", mat="kinh")   # nước
            k.box((0, 0, z0 + h / 2), (w, d, h), "kinh", mat="kinh")                          # kính
            for sx in (-1, 1):
                for sy in (-1, 1):
                    k.box((sx * w / 2, sy * d / 2, z0 + h / 2), (0.025, 0.025, h), "kinh_toi")
            for sy in (-1, 1):
                k.box((0, sy * d / 2, z0 + h), (w, 0.03, 0.03), "kinh_toi")
                k.box((0, sy * d / 2, z0 + 0.01), (w, 0.03, 0.03), "kinh_toi")
            for sx in (-1, 1):
                k.box((sx * w / 2, 0, z0 + h), (0.03, d, 0.03), "kinh_toi")
            for x, hh in ((-0.38, 0.38), (-0.3, 0.26), (0.32, 0.42), (0.4, 0.3), (0.05, 0.2)):   # rong
                for j in range(3):
                    k.cyl((x + 0.03 * (j - 1), 0.08, z0 + 0.08 + hh / 2), 0.025, hh * (0.75 + 0.15 * j), "luc", seg=4,
                          r2=0.0, rot=(0.15 * (j - 1), 0.12 * (j - 1), 0))
            for (x, z, col, sgn) in ((-0.15, 0.42, "cam", 1), (0.18, 0.3, "lam", -1), (-0.05, 0.2, "cam", -1)):  # cá
                k.ball((x, -0.02, z0 + z), 0.055, col, seg=8, rings=5, s=(1.4, 0.55, 0.9))
                k.poly([(x - sgn * 0.07, -0.02, z0 + z), (x - sgn * 0.15, -0.02, z0 + z + 0.05),
                        (x - sgn * 0.15, -0.02, z0 + z - 0.05)], col, thick=0.01)
                k.ball((x + sgn * 0.045, -0.05, z0 + z + 0.015), 0.012, "muc", seg=5, rings=3)
            k.box((0, d / 2 - 0.06, z0 + h - 0.03), (0.18, 0.08, 0.04), "kinh_toi")          # máy lọc đặt gọn trong nắp
            if solid:
                k.solid(0, 0, w + 0.12, d + 0.12)
            k.mark("can_be_ca", (0, 0, z0 + h / 2))


def food_shelf(k, c, rz=0.0, w=1.48, d=0.66, h=1.80):
    """Kệ thức ăn: hậu gỗ ấm kín khớp concept + chân hở nhẹ, túi/lon/bát (W/H=0.68)."""
    with k.item("ke-thuc-an", c, rz):
        with k.at(c, rz):
            zs = shelf_unit(k, (0, 0, 0), w, d, h, 4, col="go", back=True)
            k.box((0, d / 2 - 0.025, h / 2), (w - 0.04, 0.03, h - 0.04), mix("go_sang", "go", 0.35))
            cols = ("do", "luc", "vang", "lam", "cam")
            # tầng trên: túi xương (nhô cao hẳn trên nóc)
            for i, x in enumerate((-0.48, -0.16, 0.16, 0.48)):
                bag(k, (x, 0.0, zs[3]), cols[i % 5], h=0.42, w=0.28, d=0.42, label="xuong" if i % 2 == 0 else "ca",
                    rz=0.05 * (i - 1.5))
            # tầng 3: lon pate xếp tháp
            for i in range(6):
                can(k, (-0.52 + i * 0.11, -0.04, zs[2]), cols[i % 5])
            for i in range(4):
                can(k, (-0.45 + i * 0.11, -0.04, zs[2] + 0.115), cols[(i + 2) % 5])
            for i in range(3):
                can(k, (0.22 + i * 0.11, 0.0, zs[2]), ("do", "lam", "vang")[i])
            bag(k, (0.52, 0.02, zs[2]), "cam", h=0.3, w=0.22, d=0.34, label="ca")
            # tầng 2: bát ăn
            for i, col in enumerate(("lam", "luc", "do", "hong")):
                bowl(k, (-0.48 + i * 0.32, -0.02, zs[1]), col, r=0.13, food=i % 2 == 0)
            # tầng dưới: túi lớn cá
            for i, x in enumerate((-0.42, 0.04, 0.46)):
                bag(k, (x, 0.0, zs[0]), ("vang", "vang", "cam")[i], h=0.36, w=0.32, d=0.40, label="ca")
            k.mark("can_ke_thuc_an", (0, -d / 2, h * 0.55))


def bowl_stand(k, c, rz=0.0, w=1.1):
    """Kệ bậc thang gỗ: bát ăn tầng dưới, hộp/lon tầng giữa, túi nhỏ tầng trên (hàng vỉa hè)."""
    with k.at(c, rz):
        for i, (z, yy) in enumerate(((0.2, -0.22), (0.42, 0.0), (0.64, 0.2))):
            k.box((0, yy, z), (w, 0.26, 0.04), "go")
            for sx in (-1, 1):
                k.box((sx * (w / 2 - 0.03), yy, z / 2), (0.05, 0.24, z), "go_toi")
        for i, col in enumerate(("do", "lam", "vang")):
            bowl(k, (-0.33 + i * 0.33, -0.22, 0.22), col, r=0.11)
        for i, col in enumerate(("do", "lam", "hong", "vang")):
            can(k, (-0.36 + i * 0.24, 0.0, 0.44), col, r=0.055, h=0.13)
            k.box((-0.36 + i * 0.24 + 0.1, 0.0, 0.5), (0.1, 0.1, 0.12), mix(col, "trang", 0.3))
        for i, col in enumerate(("do", "luc", "vang", "cam")):
            bag(k, (-0.36 + i * 0.24, 0.2, 0.66), col, h=0.28, w=0.2, d=0.1, label="xuong" if i % 2 else "ca")
        k.solid(0, 0, w, 0.75)


def lantern_paper(k, c, col="trang"):
    """Đèn giấy nhỏ treo tường (trắng/hồng) như concept phòng trong."""
    x, y, z = c
    k.bar((x, y, z + 0.18), (x, y, z + 0.5), 0.008, "go_toi")
    k.ball((x, y, z), 0.13, col, seg=10, rings=7, s=(1, 1, 1.35), mat="den")
    for i in range(4):
        k.cyl((x, y, z - 0.12 + i * 0.08), 0.125 if i in (1, 2) else 0.1, 0.008, "do", seg=10, caps=False)
    k.cyl((x, y, z + 0.18), 0.06, 0.04, "do", seg=6)
    k.cyl((x, y, z - 0.18), 0.06, 0.04, "do", seg=6)
    k.cyl((x, y, z - 0.3), 0.02, 0.18, "do", seg=4, r2=0.005)


def non_la(k, c, rz=0.0):
    """Nón lá treo tường."""
    with k.at(c, rz):
        k.cyl((0, 0.02, 0), 0.36, 0.06, "vang_nhat", seg=16, r2=0.02, rot=(PI / 2, 0, 0))
        for i in range(5):
            k.cyl((0, 0.0, 0), 0.36 - i * 0.07, 0.004, mix("dong", "go_toi", 0.2), seg=16, rot=(PI / 2, 0, 0),
                  caps=False)
        k.bar((0, -0.04, 0.0), (0.0, -0.04, -0.3), 0.012, "do")


# ------------------------------------------------------------------ hàng bày vỉa hè (trước mặt tiền)
def exterior(k):
    F = S.FRONT
    aquarium(k, (-2.55, F - 0.55, 0), w=1.00, d=0.62, h=0.58, stand_h=0.58)
    k.solid(-2.55, F - 0.55, 1.12, 0.6)
    dog_house(k, (-1.5, F - 0.52, 0), s=0.85, body="go_sang", roof="go_toi")
    dog_house(k, (-1.55, F - 0.45, 0.66), s=0.55, body="cam", roof="go_toi", solid=False)
    bag(k, (-1.85, F - 1.18, 0), "do", h=0.42, w=0.26, d=0.15)
    bag(k, (-1.52, F - 1.2, 0), "lam", h=0.4, w=0.26, d=0.15, label="ca")
    k.solid(-1.68, F - 1.19, 0.6, 0.2)
    dog(k, (-1.2, F - 1.6, 0), rz=0.15, s=1.25, main="cam", light="trang")
    cat(k, (1.12, F - 1.55, 0), rz=-0.2, s=1.1, main="kem", patch="cam")
    bowl_stand(k, (1.6, F - 0.55, 0), w=1.05)
    for x, y, f in ((2.25, F - 1.25, "len"), (2.75, F - 0.95, "xuong"), (2.6, F - 1.55, "len")):
        basket(k, (x, y, 0), f, r=0.22)
        k.solid(x, y, 0.46, 0.46)
    # kệ nhỏ trên trụ phải: túi thức ăn + lồng + hộp vận chuyển (concept: góc phải)
    k.box((2.88, F - 0.28, 1.35), (0.85, 0.36, 0.05), "go")
    for i, col in enumerate(("do", "lam", "luc", "cam")):
        bag(k, (2.58 + i * 0.2, F - 0.28, 1.38), col, h=0.42, w=0.18, d=0.14, label="xuong")
    cage(k, (2.75, F - 0.35, 0.0), w=0.6, d=0.42, h=0.42, solid=False)
    carrier(k, (2.85, F - 0.3, 0.45), rz=0.1)
    k.solid(2.8, F - 0.35, 0.7, 0.5)


def peek(k):
    """Bóng dáng nội thất thấy qua kính (rút gọn)."""
    shelf_unit(k, (0.3, S.D / 2 - 0.5, 0), 1.6, 0.48, 1.95, 4)
    counter(k, (2.0, 2.0, 0), w=2.0, d=0.7, h=0.98)
    for i, col in enumerate(("do", "luc", "vang", "lam")):
        k.box((-0.3 + i * 0.36, S.D / 2 - 0.5, 1.6), (0.26, 0.14, 0.34), col)
    k.solids.clear()


# ------------------------------------------------------------------ nội thất tầng trệt
def interior(k):
    # tường trái: bể cá, cửa sổ chớp, 2 chuồng gỗ; đèn giấy
    aquarium(k, (-IX + 0.42, -2.35, 0), rz=PI / 2, w=1.00, d=0.62, h=0.58, stand_h=0.58)
    wall_window(k, "trai", 0.55, z=1.75, w=1.35, h=1.2)
    with k.item("chuong-go", (-IX + 0.5, 0.15, 0), PI / 2):
        dog_house(k, (-IX + 0.5, 0.15, 0), rz=PI / 2, s=1.0, body="go_sang", roof="go_toi")
    dog_house(k, (-IX + 0.5, 1.2, 0), rz=PI / 2, s=0.9, body="cam", roof="go_toi")
    k.mark("can_chuong", (-IX + 0.5, 0.7, 0.5))
    for y, col in ((-3.2, "trang"), (-1.0, "hong"), (2.1, "hong")):
        lantern_paper(k, (-IX + 0.25, y, 2.55), col)
    # tường sau: lồng sắt + chuồng nhỏ trên nóc, hộp vệ sinh, kệ thức ăn, nón lá
    with k.item("long-sat", (-2.15, IY - 0.42, 0), 0.0):
        cage(k, (-2.15, IY - 0.42, 0), w=1.18, d=0.88, h=0.72)
        dog_house(k, (-2.42, IY - 0.42, 0.74), rz=0.0, s=0.58, body="go_sang", roof="go_toi", solid=False, sd=1.28)
        k.box((-1.80, IY - 0.42, 0.85), (0.48, 0.64, 0.20), "sat")          # hộp vệ sinh mèo
        k.box((-1.80, IY - 0.42, 0.96), (0.42, 0.54, 0.03), "kinh_toi")
    food_shelf(k, (0.25, IY - 0.35, 0))
    non_la(k, (-1.0, IY - 0.04, 2.3))
    for x, col in ((-2.6, "trang"), (2.5, "trang"), (1.6, "hong")):
        lantern_paper(k, (x, IY - 0.25, 2.55), col)
    # quầy thu ngân + máy tính tiền + người bán (tạp dề lục) — bên phải
    with k.item("quay-thu-ngan", (2.0, 2.05, 0), 0.0):
        counter(k, (2.0, 2.05, 0), w=1.60, d=0.72, h=0.78)
        register(k, (1.52, 2.0, 0.81), rz=math.pi, s=1.30)
        k.box((2.0, 2.0, 0.87), (0.34, 0.24, 0.07), "kem")                    # sổ ghi
        can(k, (2.42, 2.05, 0.81), "do")
        bone(k, (2.42, 1.85, 0.86), 0.24, 0.3)
    with k.item("nguoi-ban", (2.0, 2.85, 0), 0.0):
        seller(k, (2.0, 2.85, 0), apron="luc")
    k.mark("can_quay", (2.0, 2.05, 1.0))
    # kệ sau quầy (tường phải): ổ nằm, hộp vận chuyển, lồng nhỏ
    zs = shelf_unit(k, (IX - 0.25, 3.15, 0), 1.2, 0.42, 1.8, 3, rz=-PI / 2)
    with k.at((IX - 0.25, 3.15, 0), -PI / 2):
        pet_bed(k, (0, 0, zs[2]), "hong", w=0.95, d=0.38)
        pet_bed(k, (0, 0, zs[1]), "kem", w=0.95, d=0.38)
        carrier(k, (-0.25, 0, zs[0]))
        k.box((0.3, 0, zs[0] + 0.12), (0.35, 0.3, 0.24), "cam")
    # tường phải phía trước: kệ bậc bát ăn + chồng túi
    bowl_stand(k, (IX - 0.45, -1.7, 0), rz=-PI / 2, w=1.1)
    for i, col in enumerate(("do", "lam", "luc")):
        bag(k, (IX - 0.3, -0.45 + i * 0.32, 0), col, h=0.5, w=0.3, d=0.18, rz=-PI / 2, label="xuong" if i != 1 else "ca")
    k.solid(IX - 0.3, -0.13, 0.25, 1.0)
    # giỏ len + giỏ xương (trước, bên trái lối đi)
    for idx_g, (x, y, f) in enumerate(((-1.9, -0.95, "len"), (-1.3, -1.45, "xuong"), (-1.9, -1.95, "len"), (-1.3, -2.45, "xuong"))):
        if idx_g == 0:
            with k.item("gio-do-choi", (x, y, 0), 0.0):
                basket(k, (x, y, 0), f, r=0.25)
        else:
            basket(k, (x, y, 0), f, r=0.25)
        k.solid(x, y, 0.52, 0.52)
    k.mark("can_gio", (-1.6, -1.7, 0.3))
    # thú cưng giữa phòng (bên phải lối đi) trên thảm tròn
    rug(k, (1.55, -0.05, 0.04), 0.85, 1.25, "hong", "trang")
    with k.item("cho-meo-tho", (1.4, -0.05, 0.06), -0.45):
        dog(k, (1.3, -0.85, 0.06), rz=-0.5, s=1.35, main="cam", light="trang")
        cat(k, (1.75, -0.05, 0.06), rz=-0.35, s=1.25, main="kem", patch="cam")
        bunny(k, (1.2, 0.7, 0.06), rz=-0.6, s=1.3)
    k.mark("can_thu", (1.4, -0.05, 0.35))
    with k.item("tru-cao-meo", (IX - 0.45, 0.85, 0.0), -PI / 2):
        cat_tree(k, (IX - 0.45, 0.85, 0.0), rz=-PI / 2)
    # bảng giá chữ Việt + khung ảnh thú cưng (tường phải), đèn treo trần
    chalkboard(k, (IX - 0.03, -0.9, 1.95), ["BẢNG GIÁ", "Thức ăn cún  25 xu", "Pate mèo  12 xu",
                                             "Đồ chơi  8 xu"], rz=-PI / 2, w=1.25, h=0.8, size=0.095)
    for y, col in ((0.3, "cam"), (0.75, "lam"), (1.2, "hong")):
        frame(k, (IX - 0.03, y + 0.6, 2.1), col, rz=-PI / 2)
    for y in (-2.0, 0.2):
        lantern_paper(k, (0.0, y, 2.85), "trang")


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    blend = argv[argv.index("--blend") + 1] if "--blend" in argv else os.path.join(
        r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261207-004903-thi-cong-rubik-3d-blender-tiem-3-4-ngoai-noi-that-t",
        "blend", "03.blend")
    S.run_shop("03", "Bạn Nhỏ Bốn Chân", "luc", "BẠN NHỎ BỐN CHÂN", exterior, interior, counter_front_y=1.65,
               out_blend=blend, peek_fn=peek)
