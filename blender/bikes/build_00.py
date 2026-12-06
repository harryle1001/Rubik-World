# build_00.py — Xe đạp đi học (Việt Nam): khung nữ xanh cong, giỏ gỗ nan trước, đèn tròn vàng, baga, chắn bùn 2 bánh,
# yên da nâu lò xo, chắn xích nửa, chân chống bên. Mốc theo docs/bike-anchors/anchors.json["00"].
# Chạy: blender -b --factory-startup --python build_00.py -- <repo> <thư mục kết quả> [--render]
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bike_lib import *

COL = {'frame': ('#2f66c4', 'grad'), 'tire': '#2b2730', 'wall': '#ece4cf', 'rim': '#cfd0d6', 'spoke': '#c2c3ca', 'hub': '#b9bac2',
       'metal': '#c9cad1', 'grip': ('#6b4026', 'leather'), 'saddle': ('#5e3b24', 'leather'), 'wood': ('#b07a40', 'wood'), 'wood2': ('#8a5a2c', 'wood'),
       'body': '#2a2630', 'rimc': '#c9cad1', 'lens': '#f5d44a', 'bell': '#d9b04a', 'pedal': '#2a2630', 'crank': '#b8b9c0',
       'chain': ('#3a3640', 'chain'), 'red': '#d9382e', 'dark': '#2a2630', 'cable': '#26222b', 'reflect': '#e89a2a'}


def build(A):
    at = Atlas(COL)
    fr, st, w0, w1, cr, sd = (Part(n, at) for n in ('frame', 'steer', 'wheel0', 'wheel1', 'crank', 'stand'))
    Ar, Fw, C = V(0, 0.34, -0.52), V(A['banh'][0]['tam']), V(A['dui_dia'])
    Y = V(A['yen']); grips = A['tay_nam']; piv = V(A['truc_lai'])
    k = {n: n for n in COL}
    # --- bánh
    wheel(w0, Fw, 0.34, 0.042, k, spokes=28, seg=24)
    wheel(w1, Ar, 0.34, 0.042, k, spokes=28, seg=24, cog=True)
    # --- khung nữ cong (đúng xương code)
    HT0, HT1 = V(0, 0.70, 0.437), V(0, 0.875, 0.386)
    tube(fr, [HT0, HT1], 0.022, 'frame', seg=6)                                    # ống cổ
    cyl(fr, HT1, HT1 + V(0, 0.016, -0.004), 0.026, 'metal', seg=8)                  # chén cổ trên
    cyl(fr, HT0 - V(0, 0.016, -0.004), HT0, 0.026, 'metal', seg=8)
    ST = V(0, 0.80, -0.24)
    tube(fr, [C + V(0, 0.01, 0), ST + V(0, 0.02, 0.005)], 0.02, 'frame', seg=6)       # ống yên
    cyl(fr, ST + V(0, 0.01, 0.003), ST + V(0, 0.035, -0.006), 0.023, 'frame', seg=6)  # cổ kẹp yên
    tube(fr, [V(0, 0.74, 0.42), V(0, 0.55, 0.31), V(0, 0.42, 0.17), V(0, 0.37, 0.07), C + V(0, 0.01, 0)], 0.021, 'frame', seg=6)
    tube(fr, [V(0, 0.83, 0.398), V(0, 0.64, 0.29), V(0, 0.50, 0.15), V(0, 0.47, 0.04), V(0, 0.47, -0.045)], 0.017, 'frame', seg=6)
    cyl(fr, C + V(-0.04, 0, 0), C + V(0.04, 0, 0), 0.024, 'frame', seg=6)            # hộp trục giữa
    for s in (-1, 1):
        tube(fr, [C + V(s * 0.03, 0, -0.01), C + V(s * 0.05, 0, -0.25), Ar + V(s * 0.056, 0, 0.03)], 0.0125, 'frame', seg=6, sub=2)
        tube(fr, [ST + V(s * 0.02, -0.03, 0.01), V(s * 0.045, 0.56, -0.38), Ar + V(s * 0.056, 0.02, 0.0)], 0.0115, 'frame', seg=6, sub=2)
        box(fr, Ar + V(s * 0.056, 0, 0), (0.012, 0.03, 0.04), 'frame')            # pát sau
        # càng trước cong (đứng yên như code)
        tube(fr, [HT0 + V(s * 0.03, 0.01, -0.004), HT0 + V(s * 0.052, -0.03, 0.01), V(s * 0.056, 0.54, 0.49), Fw + V(s * 0.056, 0.01, 0.0)], 0.0135, 'frame', seg=6, sub=2)
    box(fr, HT0 + V(0, -0.012, 0.004), (0.12, 0.024, 0.04), 'frame')                # vai càng
    # --- chắn bùn + giằng
    fender(fr, Ar, 0.405, 0.034, math.radians(38), math.radians(205), 'frame', n=12, stays=[math.radians(185)], stay_key='metal')
    fender(fr, Fw, 0.405, 0.034, math.radians(-6), math.radians(122), 'frame', n=10, stays=[math.radians(2)], stay_key='metal')
    taillight(fr, V(0, 0.47, -0.915), k)
    box(fr, V(0, 0.30, 0.96), (0.03, 0.045, 0.006), 'red')                          # phản quang đuôi chắn bùn trước
    # --- baga sau (đúng code: z −0.82…−0.32, cao 0.77)
    rack(fr, -0.84, -0.33, 0.77, Ar, k, key='frame', stay_to=(0, 0.74, -0.23), slats=3)
    # --- cọc yên + yên lò xo (mặt trên ≈ mốc yên + 0.023)
    tube(fr, [ST + V(0, 0.03, -0.004), V(0, 0.79, -0.245)], 0.0125, 'metal', seg=8)
    saddle(fr, Y, 'saddle', w=0.18, L=0.27, h=0.048, rails_key='metal', springs_key='metal', spring_h=0.05)
    # --- xích + chắn xích nửa (bên −X)
    chain(fr, C, 0.1, Ar, 0.04, 'chain')
    L = (Ar - C).length
    for (y0, z0, y1, z1) in ((C.y + 0.115, C.z + 0.04, Ar.y + 0.055, Ar.z + 0.1),):
        p0, p1 = V(-0.085, y0, z0), V(-0.085, y1, z1)
        d = p1 - p0
        ang = math.atan2(-d.y, d.z)
        box(fr, (p0 + p1) / 2, (0.006, 0.05, d.length), 'frame', rot=(ang, 0, 0))
        box(fr, (p0 + p1) / 2 + V(0.025, 0.026, 0), (0.05, 0.006, d.length), 'frame', rot=(ang, 0, 0))
    ring_x(fr, C + V(-0.088, 0, 0), 0.118, [(-0.012, -0.004), (0.0, -0.004), (0.0, 0.004), (-0.012, 0.004)], 'frame', n=10, a0=math.radians(-20), a1=math.radians(120), closed=False, smooth=False)
    # --- giỏ gỗ nan trước (gắn càng/cổ, đứng yên như code) + 2 thanh đỡ xuống trục trước
    bc, bw, bh, bd = V(0, 0.83, 0.615), 0.32, 0.21, 0.23
    box(fr, bc + V(0, -bh / 2, 0), (bw, 0.014, bd), 'wood2', tex=True)
    for j, y in enumerate((-0.06, -0.01, 0.04, 0.09)):
        for zz in (-1, 1):
            box(fr, bc + V(0, y, zz * bd / 2), (bw, 0.034, 0.012), 'wood', tex=True)
        for xx in (-1, 1):
            box(fr, bc + V(xx * bw / 2, y, 0), (0.012, 0.034, bd), 'wood', tex=True)
    for xx in (-1, 1):
        for zz in (-1, 1):
            box(fr, bc + V(xx * bw / 2, 0, zz * bd / 2), (0.022, bh + 0.01, 0.022), 'wood2', tex=True)
        tube(fr, [Fw + V(xx * 0.064, 0.0, 0.0), bc + V(xx * 0.09, -bh / 2 - 0.006, 0.05)], 0.0055, 'dark', seg=5)
    tube(fr, [HT0 + V(0, 0.07, 0.03), bc + V(0, -0.02, -bd / 2)], 0.007, 'dark', seg=5)   # giá bắt giỏ vào cổ
    # --- đèn tròn dưới giỏ, phía trước
    lamp(fr, V(0, 0.665, 0.75), k, r=0.046, L=0.062, bracket_to=V(0, 0.715, 0.73))
    # --- tay lái (steer): pô-tăng + ghi đông cong + tay nắm nâu + phanh + chuông
    city_bar(st, V(0, 0.865, 0.39), piv, grips, k, cable_to=V(0, 0.8, 0.43))
    # --- đùi đĩa (crank)
    crankset(cr, C, k, ring_r=0.1, teeth=14, ring_key='metal')
    # --- chân chống (stand, DỰNG)
    side_stand(sd, C, k)
    return [fr, st, w0, w1, cr, sd], at, {}


if __name__ == '__main__':
    standard_main(build, '00')
