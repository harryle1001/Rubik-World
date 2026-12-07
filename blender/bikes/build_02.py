# build_02.py — Omafiets (Hà Lan): khung nữ đen võng đôi, cổ lái cao ngả sau, ghi đông vểnh rộng, chắn xích KÍN (chỉ vàng),
# chắn váy sau, baga + 2 dây da, yên da nâu lò xo, đèn đồng hình viên đạn, đuôi chắn bùn trắng. Mốc anchors.json["02"].
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bike_lib import *

COL = {'frame': ('#2c2930', 'grad'), 'tire': '#2b2730', 'wall': '#ece4cf', 'rim': '#cfd0d6', 'spoke': '#c2c3ca', 'hub': '#b9bac2',
       'metal': '#d4d4da', 'grip': ('#7a4a2a', 'leather'), 'saddle': ('#9c6434', 'leather'), 'strap': ('#7a4c28', 'leather'),
       'body': '#b08a3c', 'rimc': '#caa248', 'lens': '#f5d44a', 'bell': '#d9b04a', 'pedal': '#2a2630', 'crank': '#b8b9c0',
       'chain': ('#3a3640', 'chain'), 'red': '#d9382e', 'dark': '#2a2630', 'cable': '#26222b', 'reflect': '#e89a2a',
       'gold': '#caa248', 'guard': '#34313a', 'white': '#ece9e0'}


def build(A):
    at = Atlas(COL); k = {n: n for n in COL}
    fr, st, w0, w1, cr, sd = (Part(n, at) for n in ('frame', 'steer', 'wheel0', 'wheel1', 'crank', 'stand'))
    Ar, Fw, C = V(0, 0.34, -0.52), V(A['banh'][0]['tam']), V(A['dui_dia'])
    Y = V(A['yen']); grips = A['tay_nam']; piv = V(A['truc_lai'])
    wheel(w0, Fw, 0.34, 0.042, k); wheel(w1, Ar, 0.34, 0.042, k, cog=True)
    HT0, HT1 = V(0, 0.70, 0.405), V(0, 0.925, 0.333)
    tube(fr, [HT0, HT1], 0.024, 'frame', seg=8)
    for p in (HT0, HT1):
        cyl(fr, p + V(0, -0.012, 0.004), p + V(0, 0.012, -0.004), 0.028, 'gold', seg=8)        # chén cổ đồng
    ST = V(0, 0.80, -0.24)
    tube(fr, [C + V(0, 0.01, 0), ST + V(0, 0.02, 0.005)], 0.021, 'frame', seg=6)
    cyl(fr, ST + V(0, 0.01, 0.003), ST + V(0, 0.035, -0.006), 0.024, 'frame', seg=6)
    tube(fr, [V(0, 0.73, 0.395), V(0, 0.54, 0.26), V(0, 0.42, 0.14), V(0, 0.36, 0.06), C + V(0, 0.01, 0)], 0.022, 'frame', seg=6)
    tube(fr, [V(0, 0.87, 0.35), V(0, 0.66, 0.24), V(0, 0.52, 0.13), V(0, 0.46, 0.04), V(0, 0.46, -0.05)], 0.018, 'frame', seg=6)
    tube(fr, [V(0, 0.60, 0.22), V(0, 0.63, 0.18), V(0, 0.585, 0.10)], 0.012, 'frame', seg=5, sub=2)     # thanh nối 2 ống võng
    cyl(fr, C + V(-0.04, 0, 0), C + V(0.04, 0, 0), 0.025, 'frame', seg=6)
    for s in (-1, 1):
        tube(fr, [C + V(s * 0.03, 0, -0.01), C + V(s * 0.05, 0, -0.25), Ar + V(s * 0.056, 0, 0.03)], 0.013, 'frame', seg=6, sub=2)
        tube(fr, [ST + V(s * 0.02, -0.03, 0.01), V(s * 0.045, 0.56, -0.38), Ar + V(s * 0.056, 0.02, 0.0)], 0.012, 'frame', seg=6, sub=2)
        box(fr, Ar + V(s * 0.056, 0, 0), (0.012, 0.03, 0.04), 'frame')
        tube(fr, [HT0 + V(s * 0.03, 0.01, -0.004), HT0 + V(s * 0.052, -0.03, 0.012), V(s * 0.056, 0.54, 0.48), Fw + V(s * 0.056, 0.01, 0.0)], 0.0145, 'frame', seg=6, sub=2)
        # chắn váy sau (tấm quạt tối 2 bên bánh sau, nửa trên phía trước)
        sector(fr, Ar, 0.07, 0.36, math.radians(38), math.radians(118), s * 0.07, 'guard', n=8)
        for a in (55, 80, 105):
            rod(fr, Ar + V(s * 0.07, 0.36 * math.sin(math.radians(a)), 0.36 * math.cos(math.radians(a))), Ar + V(s * 0.07, 0.07 * math.sin(math.radians(a)), 0.07 * math.cos(math.radians(a))), 0.0025, 'gold')
    box(fr, HT0 + V(0, -0.012, 0.004), (0.12, 0.026, 0.042), 'frame')
    fender(fr, Ar, 0.385, 0.036, math.radians(38), math.radians(205), 'frame', n=12, stays=[math.radians(185)], stay_key='frame')
    fender(fr, Fw, 0.385, 0.036, math.radians(-8), math.radians(125), 'frame', n=10, stays=[math.radians(2)], stay_key='frame')
    fender(fr, Ar, 0.387, 0.038, math.radians(198), math.radians(222), 'white', n=2)            # đuôi chắn bùn trắng kiểu Hà Lan
    taillight(fr, V(0, 0.50, -0.915), k)
    rack(fr, -0.84, -0.33, 0.775, Ar, k, key='frame', stay_to=(0, 0.74, -0.23), slats=3)
    for s in (-1, 1):   # 2 dây da buộc baga buông xuống
        box(fr, V(s * 0.04, 0.785, -0.62), (0.03, 0.008, 0.05), 'strap')
        box(fr, V(s * 0.095, 0.66, -0.62), (0.006, 0.24, 0.028), 'strap', rot=(0.06, 0, 0))
        box(fr, V(s * 0.095, 0.545, -0.618), (0.01, 0.018, 0.034), 'gold')
    tube(fr, [ST + V(0, 0.03, -0.004), V(0, 0.79, -0.245)], 0.013, 'metal', seg=6)
    saddle(fr, Y, 'saddle', w=0.20, L=0.27, h=0.056, rails_key='metal', springs_key='metal', spring_h=0.052)
    chain(fr, C, 0.1, Ar, 0.04, 'chain')
    chaincase(fr, C, 0.125, Ar, 0.065, 'frame')
    stripe(fr, C + V(0, 0.06, -0.07), Ar + V(0, 0.03, 0.08), 'gold', -0.0965)
    stripe(fr, C + V(0, -0.06, -0.07), Ar + V(0, -0.03, 0.08), 'gold', -0.0965)
    # đèn đồng viên đạn trên cổ, giá bắt
    lamp(fr, V(0, 0.895, 0.448), {'body': 'body', 'rimc': 'rimc', 'lens': 'lens'}, r=0.045, L=0.092, bracket_to=V(0, 0.86, 0.36))
    city_bar(st, V(0, 0.925, 0.333), piv, grips, k, cable_to=V(0, 0.86, 0.37), grip_len=0.115, arch=0.024)
    crankset(cr, C, k)
    side_stand(sd, C, k, foot_x=0.055)
    return [fr, st, w0, w1, cr, sd], at, {}


if __name__ == '__main__':
    standard_main(build, '02')
