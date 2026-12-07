# build_00.py — Xe đạp đi học (Việt Nam): khung nữ xanh cong, giỏ gỗ nan trước, đèn tròn vàng, baga, chắn bùn 2 bánh,
# yên da nâu lò xo, chắn xích nửa, chân chống bên. Mốc theo docs/bike-anchors/anchors.json["00"].
# Chạy: blender -b --factory-startup --python build_00.py -- <repo> <thư mục kết quả> [--render]
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bike_lib import *

COL = {'frame': ('#3868b8', 'grad'), 'tire': '#2d2831', 'wall': '#efe6cf', 'rim': '#d4d4d8', 'spoke': '#55505a', 'hub': '#a9aab2',
       'metal': '#d4d5dc', 'grip': ('#6a422b', 'leather'), 'saddle': ('#653e28', 'leather'), 'wood': ('#b27c44', 'wood'), 'wood2': ('#8a5a2c', 'wood'),
       'body': '#2d2831', 'rimc': '#c9cad1', 'lens': '#f5d44a', 'bell': '#d9b04a', 'pedal': '#2d2831', 'crank': '#b8b9c0',
       'chain': ('#3a3640', 'chain'), 'red': '#d9382e', 'dark': '#2d2831', 'cable': '#26222b', 'reflect': '#e89a2a'}


def build(A):
    at = Atlas(COL)
    fr, st, w0, w1, cr, sd = (Part(n, at) for n in ('frame', 'steer', 'wheel0', 'wheel1', 'crank', 'stand'))
    Ar, Fw, C = V(0, 0.34, -0.52), V(A['banh'][0]['tam']), V(A['dui_dia'])
    Y = V(A['yen']); grips = A['tay_nam']; piv = V(A['truc_lai'])
    k = {n: n for n in COL}
    # --- bánh
    wheel(w0, Fw, 0.342, 0.044, k, spokes=28, seg=24)
    wheel(w1, Ar, 0.342, 0.044, k, spokes=28, seg=24, cog=True)
    # --- khung nữ cong (đúng xương code)
    HT0, HT1 = V(0, 0.70, 0.437), V(0, 0.875, 0.386)
    tube(fr, [HT0, HT1], 0.023, 'frame', seg=6)                                    # ống cổ
    cyl(fr, HT1, HT1 + V(0, 0.016, -0.004), 0.026, 'metal', seg=8)                  # chén cổ trên
    cyl(fr, HT0 - V(0, 0.016, -0.004), HT0, 0.026, 'metal', seg=8)
    ST = V(0, 0.80, -0.24)
    tube(fr, [C + V(0, 0.01, 0), ST + V(0, 0.02, 0.005)], 0.021, 'frame', seg=6)       # ống yên
    cyl(fr, ST + V(0, 0.01, 0.003), ST + V(0, 0.035, -0.006), 0.024, 'frame', seg=6)  # cổ kẹp yên
    tube(fr, [V(0, 0.74, 0.42), V(0, 0.59, 0.28), V(0, 0.47, 0.14), V(0, 0.39, 0.06), C + V(0, 0.01, 0)], 0.023, 'frame', seg=6)
    tube(fr, [V(0, 0.84, 0.395), V(0, 0.68, 0.27), V(0, 0.55, 0.13), V(0, 0.495, 0.04), V(0, 0.49, -0.045)], 0.019, 'frame', seg=6)
    cyl(fr, C + V(-0.04, 0, 0), C + V(0.04, 0, 0), 0.025, 'frame', seg=6)            # hộp trục giữa
    for s in (-1, 1):
        tube(fr, [C + V(s * 0.03, 0, -0.01), C + V(s * 0.05, 0, -0.25), Ar + V(s * 0.056, 0, 0.03)], 0.013, 'frame', seg=6, sub=2)
        tube(fr, [ST + V(s * 0.02, -0.03, 0.01), V(s * 0.045, 0.56, -0.38), Ar + V(s * 0.056, 0.02, 0.0)], 0.012, 'frame', seg=6, sub=2)
        box(fr, Ar + V(s * 0.056, 0, 0), (0.012, 0.03, 0.04), 'frame')            # pát sau
        # càng trước cong (đứng yên như code)
        tube(fr, [HT0 + V(s * 0.03, 0.01, -0.004), HT0 + V(s * 0.052, -0.03, 0.01), V(s * 0.056, 0.54, 0.49), Fw + V(s * 0.056, 0.01, 0.0)], 0.0145, 'frame', seg=6, sub=2)
    box(fr, HT0 + V(0, -0.012, 0.004), (0.12, 0.024, 0.04), 'frame')                # vai càng
    # --- chắn bùn + giằng (ôm sát lốp)
    fender(fr, Ar, 0.382, 0.036, math.radians(40), math.radians(196), 'frame', n=12, stays=[math.radians(180)], stay_key='metal')
    fender(fr, Fw, 0.382, 0.036, math.radians(2), math.radians(118), 'frame', n=10, stays=[math.radians(8)], stay_key='metal')
    taillight(fr, V(0, 0.48, -0.89), k)
    box(fr, V(0, 0.32, 0.935), (0.03, 0.042, 0.006), 'red')                         # phản quang đuôi chắn bùn trước
    # --- baga sau
    rack(fr, -0.81, -0.33, 0.76, Ar, k, key='frame', w=0.08, stay_to=(0, 0.74, -0.23), slats=3)
    # --- cọc yên + yên lò xo
    tube(fr, [ST + V(0, 0.03, -0.004), V(0, 0.79, -0.245)], 0.013, 'metal', seg=8)
    saddle(fr, Y, 'saddle', w=0.20, L=0.27, h=0.054, rails_key='metal', springs_key='metal', spring_h=0.052)
    # --- xích + chắn xích nửa (bên −X)
    chain(fr, C, 0.1, Ar, 0.04, 'chain')
    for (y0, z0, y1, z1) in ((C.y + 0.115, C.z + 0.04, Ar.y + 0.055, Ar.z + 0.1),):
        p0, p1 = V(-0.085, y0, z0), V(-0.085, y1, z1)
        d = p1 - p0
        ang = math.atan2(-d.y, d.z)
        box(fr, (p0 + p1) / 2, (0.006, 0.05, d.length), 'frame', rot=(ang, 0, 0))
        box(fr, (p0 + p1) / 2 + V(0.025, 0.026, 0), (0.05, 0.006, d.length), 'frame', rot=(ang, 0, 0))
    ring_x(fr, C + V(-0.088, 0, 0), 0.118, [(-0.012, -0.004), (0.0, -0.004), (0.0, 0.004), (-0.012, 0.004)], 'frame', n=10, a0=math.radians(-20), a1=math.radians(120), closed=False, smooth=False)
    # --- giỏ gỗ nan trước (gắn càng/cổ, nan khít cân đối) + 2 thanh đỡ xuống trục trước
    bc, bw, bh, bd = V(0, 0.84, 0.605), 0.33, 0.22, 0.24
    box(fr, bc + V(0, -bh / 2, 0), (bw, 0.016, bd), 'wood2', tex=True)
    for y in (-0.068, -0.022, 0.024, 0.070, 0.104):
        sh = 0.022 if y > 0.09 else 0.038
        wk = 'wood2' if y > 0.09 else 'wood'
        for zz in (-1, 1):
            box(fr, bc + V(0, y, zz * bd / 2), (bw, sh, 0.014), wk, tex=True)
        for xx in (-1, 1):
            box(fr, bc + V(xx * bw / 2, y, 0), (0.014, sh, bd), wk, tex=True)
    for xx in (-1, 1):
        for zz in (-1, 1):
            box(fr, bc + V(xx * bw / 2, 0, zz * bd / 2), (0.022, bh + 0.012, 0.022), 'wood2', tex=True)
        tube(fr, [Fw + V(xx * 0.064, 0.0, 0.0), bc + V(xx * 0.09, -bh / 2 - 0.006, 0.05)], 0.0055, 'dark', seg=5)
    tube(fr, [HT0 + V(0, 0.07, 0.03), bc + V(0, -0.02, -bd / 2)], 0.007, 'dark', seg=5)
    # --- đèn tròn dưới giỏ, phía trước
    lamp(fr, V(0, 0.68, 0.72), k, r=0.048, L=0.068, bracket_to=V(0, 0.72, 0.68))
    # --- tay lái (steer): pô-tăng + ghi đông cong vừa + tay nắm nâu + phanh + chuông
    city_bar(st, V(0, 0.865, 0.39), piv, grips, k, cable_to=V(0, 0.8, 0.43), grip_len=0.12, arch=0.018)
    # --- đùi đĩa (crank)
    crankset(cr, C, k, ring_r=0.1, teeth=14, ring_key='metal')
    # --- chân chống (stand, DỰNG)
    side_stand(sd, C, k, foot_x=0.095)
    return [fr, st, w0, w1, cr, sd], at, {}


if __name__ == '__main__':
    standard_main(build, '00')
