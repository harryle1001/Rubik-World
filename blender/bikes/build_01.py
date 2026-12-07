# build_01.py — Xích lô (Việt Nam): 3 bánh, khách ngồi trước trong thùng xanh lục bầu tròn, đệm + tựa đỏ, tay vịn gỗ cong,
# mui bạt kem xoè 5 gọng đen, bậc để chân gỗ dài có ray cong vươn trước, 2 đèn đen kính vàng 2 bên; người đạp ngồi sau
# (khung xe đạp, yên lò xo, ghi đông cao). Mốc anchors.json["01"]: wheel0 = trước trái (x −0,42), wheel1 = trước phải (+0,42),
# wheel2 = bánh sau; không có chân chống.
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bike_lib import *

COL = {'frame': ('#3d8464', 'grad'), 'tire': '#2b2730', 'wall': '#3d3944', 'rim': '#cfd0d6', 'spoke': '#c2c3ca', 'hub': '#b9bac2',
       'metal': '#c9cad1', 'grip': ('#6e4128', 'leather'), 'saddle': ('#643e25', 'leather'), 'wood': ('#b87c42', 'wood'), 'woodf': '#a86e38',
       'body': '#2a2630', 'rimc': '#2a2630', 'lens': '#f5d44a', 'bell': '#d9b04a', 'pedal': '#2a2630', 'crank': '#b8b9c0',
       'chain': ('#3a3640', 'chain'), 'red': '#d9382e', 'dark': '#2a2630', 'cable': '#26222b', 'reflect': '#e89a2a',
       'cushion': ('#c93e3e', 'canvas'), 'canvas': ('#f3efe2', 'canvas')}


def build(A):
    at = Atlas(COL); k = {n: n for n in COL}
    fr, st, w0, w1, w2, cr = (Part(n, at) for n in ('frame', 'steer', 'wheel0', 'wheel1', 'wheel2', 'crank'))
    FL, FR_, Ar = (V(b['tam']) for b in A['banh'])
    C = V(A['dui_dia']); Y = V(A['yen']); grips = A['tay_nam']; piv = V(A['truc_lai'])
    wheel(w0, FL, 0.34, 0.042, k, spokes=20, seg=20); wheel(w1, FR_, 0.34, 0.042, k, spokes=20, seg=20)
    wheel(w2, Ar, 0.34, 0.042, k, spokes=20, seg=20, cog=True)
    # --- nửa sau: khung xe đạp của người đạp
    ST, H = V(0, 0.94, -0.53), V(0, 0.98, -0.2)
    tube(fr, [C + V(0, 0.01, 0), ST + V(0, 0.02, 0)], 0.021, 'frame', seg=6)
    cyl(fr, C + V(-0.04, 0, 0), C + V(0.04, 0, 0), 0.025, 'frame', seg=6)
    for s in (-1, 1):
        tube(fr, [C + V(s * 0.03, 0, -0.01), Ar + V(s * 0.055, 0, 0.02)], 0.013, 'frame', seg=6)
        tube(fr, [ST + V(s * 0.02, -0.04, 0), Ar + V(s * 0.055, 0.015, 0)], 0.012, 'frame', seg=6)
    tube(fr, [H, V(0, 0.78, -0.23), V(0, 0.50, -0.34), V(0, 0.36, -0.22), V(0, 0.34, 0.20), V(0, 0.345, 0.60)], 0.024, 'frame', seg=6, sub=2)
    cyl(fr, H + V(0, -0.06, 0.008), H + V(0, 0.01, -0.002), 0.027, 'frame', seg=6)
    tube(fr, [V(0, 0.62, -0.28), V(0, 0.80, -0.50)], 0.016, 'frame', seg=6)                     # giằng cổ ↔ ống yên
    fender(fr, Ar, 0.388, 0.034, math.radians(38), math.radians(205), 'frame', n=6, stays=[math.radians(190)], stay_key='metal')
    taillight(fr, V(0, 0.48, -1.14), k)
    tube(fr, [ST + V(0, 0.03, 0), Y + V(0, -0.075, 0.01)], 0.013, 'metal', seg=6)
    saddle(fr, Y, 'saddle', w=0.18, L=0.27, h=0.048, rails_key='metal', springs_key='metal', spring_h=0.05)
    chain(fr, C, 0.1, Ar, 0.04, 'chain')
    # --- trục trước + 2 càng bắt bánh
    rod(fr, V(-0.37, 0.34, 0.75), V(0.37, 0.34, 0.75), 0.016, 'dark', seg=6)
    for s in (-1, 1):
        tube(fr, [V(s * 0.2, 0.42, 0.55), V(s * 0.36, 0.34, 0.75)], 0.018, 'frame', seg=6)
        fender(fr, V(s * 0.42, 0.34, 0.75), 0.388, 0.052, math.radians(-12), math.radians(165), 'frame', n=6, stays=[math.radians(-5)], stay_key='metal')
    # --- thùng khách xanh bầu tròn
    loft(fr, [(V(0, 0.53, 0.37), 0.33, 0.15), (V(0, 0.50, 0.48), 0.355, 0.15), (V(0, 0.49, 0.68), 0.36, 0.13), (V(0, 0.50, 0.86), 0.34, 0.10), (V(0, 0.53, 0.94), 0.28, 0.06)], 'frame', n=12, ex=4)
    box(fr, V(0, 0.80, 0.395), (0.68, 0.46, 0.05), 'frame', rot=(-0.16, 0, 0))                  # vách tựa sau
    for s in (-1, 1):
        box(fr, V(s * 0.335, 0.69, 0.64), (0.05, 0.22, 0.44), 'frame')                           # thành bên
        tube(fr, [V(s * 0.34, 0.82, 0.41), V(s * 0.355, 0.845, 0.62), V(s * 0.345, 0.80, 0.86), V(s * 0.335, 0.74, 0.92)], 0.02, 'woodf', seg=6, sub=2)
        lamp(fr, V(s * 0.37, 0.74, 0.92), k, r=0.044, L=0.065, bracket_to=V(s * 0.34, 0.70, 0.88))
    box(fr, V(0, 0.655, 0.66), (0.60, 0.1, 0.42), 'cushion')                                     # đệm ngồi đỏ
    box(fr, V(0, 0.92, 0.44), (0.58, 0.42, 0.07), 'cushion', rot=(-0.16, 0, 0))                  # tựa đỏ cao khớp 01/front
    # --- bậc để chân gỗ + ray cong vươn trước
    box(fr, V(0, 0.40, 1.04), (0.52, 0.026, 0.34), 'wood', rot=(-0.05, 0, 0), tex=True)
    box(fr, V(0, 0.47, 1.30), (0.52, 0.026, 0.24), 'wood', rot=(-0.52, 0, 0), tex=True)
    for s in (-1, 1):
        tube(fr, [V(s * 0.265, 0.44, 0.86), V(s * 0.265, 0.37, 1.16), V(s * 0.265, 0.56, 1.44)], 0.017, 'frame', seg=6, sub=2)
    # --- mui bạt kem lùi nhẹ về sau (z 0.18..0.94) khớp 01/left & top, rèm vòm ôm 2 bên
    hinge_y, hinge_z = 0.84, 0.65
    tips = [0.24, 0.40, 0.56, 0.72, 0.88]
    for s_ in (-1, 1):
        for z in tips:
            rod(fr, V(s_ * 0.35, hinge_y, hinge_z), V(s_ * 0.42, 1.41, z), 0.010, "dark", seg=3)
        cyl(fr, V(s_ * 0.33, hinge_y, hinge_z), V(s_ * 0.39, hinge_y, hinge_z), 0.025, 'dark', seg=6)
        rod(fr, V(s_ * 0.34, 0.76, 0.63), V(s_ * 0.34, hinge_y, hinge_z), 0.011, 'dark', seg=4)
    xs = np.linspace(-0.44, 0.44, 5)
    TOP0, TOP1, HEM0, HEM1, YT, YH = 0.18, 0.94, 0.24, 0.90, 1.70, 1.41
    bul = lambda x: 0.055 * (1 - (x / 0.44) ** 2)
    zs = np.linspace(TOP0, TOP1, 3)
    top_o = [[V(x, YT + bul(x), z) for x in xs] for z in zs]
    top_i = [[V(x, YT + bul(x) - 0.008, z) for x in xs] for z in zs]
    # nóc vồng 2 mặt dày 8mm: mặt ngoài hướng +Y, mặt trong hướng -Y
    v_o = [p for row in top_o for p in row]; v_i = [p for row in top_i for p in row]
    m_v = len(v_o); faces = []
    for i in range(len(zs) - 1):
        for j in range(len(xs) - 1):
            q = i * len(xs) + j
            faces.append([q, q + len(xs), q + len(xs) + 1, q + 1])                       # ngoài (+Y)
            faces.append([m_v + q, m_v + q + 1, m_v + q + len(xs) + 1, m_v + q + len(xs)])  # trong (-Y)
    fr._add(v_o + v_i, faces, 'canvas', True, None)
    for (zt, zh, sgn) in ((TOP0, HEM0, -1), (TOP1, HEM1, 1)):
        v2 = ([V(x, YT + bul(x), zt) for x in xs] + [V(x, YH + bul(x) * 0.45, zh) for x in xs] +
              [V(x, YT + bul(x) - 0.006, zt - sgn * 0.006) for x in xs] + [V(x, YH + bul(x) * 0.45 - 0.006, zh - sgn * 0.006) for x in xs])
        n = len(xs); f2 = []
        for j in range(n - 1):
            f2.append([j, j + 1, n + j + 1, n + j] if sgn < 0 else [j, n + j, n + j + 1, j + 1])
            f2.append([2 * n + j, 3 * n + j, 3 * n + j + 1, 2 * n + j + 1] if sgn < 0 else [2 * n + j, 2 * n + j + 1, 3 * n + j + 1, 3 * n + j])
        fr._add(v2, f2, 'canvas', False, None)
    for s_ in (-1, 1):
        x = s_ * 0.44; xi = s_ * 0.432
        vh = [V(x, YT, TOP0), V(x, YT, TOP1), V(x, YH, HEM1), V(x, YH, HEM0),
              V(xi, YT - 0.004, TOP0), V(xi, YT - 0.004, TOP1), V(xi, YH - 0.004, HEM1), V(xi, YH - 0.004, HEM0)]
        fh = [[0, 1, 2, 3], [4, 7, 6, 5]] if s_ < 0 else [[0, 3, 2, 1], [4, 5, 6, 7]]
        fr._add(vh, fh, 'canvas', False, None)
        tube(fr, [V(x, YH, HEM0), V(x, YH - 0.012, (HEM0 + HEM1) / 2), V(x, YH, HEM1)], 0.008, 'dark', seg=4, sub=2)
        vc = [V(s_ * 0.435, YH, HEM0), V(s_ * 0.33, YH, HEM0 - 0.03), V(s_ * 0.32, 0.86, 0.38), V(s_ * 0.39, 0.86, 0.40),
              V(s_ * 0.435, YH, HEM0 + 0.006), V(s_ * 0.33, YH, HEM0 - 0.024), V(s_ * 0.32, 0.86, 0.386), V(s_ * 0.39, 0.86, 0.406)]
        fr._add(vc, [[0, 1, 2, 3], [4, 7, 6, 5]] if s_ < 0 else [[0, 3, 2, 1], [4, 5, 6, 7]], 'canvas', False, None)
        rod(fr, V(s_ * 0.35, 0.82, 0.39), V(s_ * 0.43, YH, HEM0), 0.012, 'dark', seg=4)
    for z in (TOP0, TOP1):
        tube(fr, [V(-0.44, YT, z), V(0, YT + 0.055, z), V(0.44, YT, z)], 0.009, 'dark', seg=4, sub=2)
    # --- tay lái + đùi đĩa (không chân chống)
    city_bar(st, H + V(0, 0.01, -0.002), piv, grips, k, cable_to=V(0, 0.92, -0.21), arch=0.020, grip_len=0.115)
    crankset(cr, C, k)
    return [fr, st, w0, w1, w2, cr], at, {}


if __name__ == '__main__':
    standard_main(build, '01')
