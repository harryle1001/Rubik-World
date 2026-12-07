# build_05.py — Xe khung đen cổ điển (Trung Quốc): khung kim cương ống ngang thẳng, chỉ vàng, phanh đũa mạ crôm, đèn crôm to,
# yên da lò xo, baga sắt, chắn xích kín, chắn bùn đen. Mốc anchors.json["05"].
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bike_lib import *

COL = {'frame': ('#24242a', 'grad'), 'tire': '#2b2730', 'wall': '#e6dfcc', 'rim': '#d6d7dc', 'spoke': '#c8c9cf', 'hub': '#c2c3ca',
       'metal': '#dcdce2', 'grip': ('#6b4026', 'leather'), 'saddle': ('#5e3b24', 'leather'), 'body': '#e8e4d8', 'rimc': '#d8d9de',
       'lens': '#f5d44a', 'bell': '#d9b04a', 'pedal': '#2a2630', 'crank': '#c8c9cf', 'chain': ('#3a3640', 'chain'), 'red': '#d9382e',
       'dark': '#2a2630', 'cable': '#26222b', 'reflect': '#e89a2a', 'gold': '#c9a24a'}


def build(A):
    at = Atlas(COL); k = {n: n for n in COL}
    fr, st, w0, w1, cr, sd = (Part(n, at) for n in ('frame', 'steer', 'wheel0', 'wheel1', 'crank', 'stand'))
    Ar, Fw, C = V(0, 0.34, -0.52), V(A['banh'][0]['tam']), V(A['dui_dia'])
    Y = V(A['yen']); grips = A['tay_nam']; piv = V(A['truc_lai'])
    wheel(w0, Fw, 0.34, 0.042, k); wheel(w1, Ar, 0.34, 0.042, k, cog=True)
    HT0, HT1 = V(0, 0.70, 0.437), V(0, 0.875, 0.386)
    tube(fr, [HT0, HT1], 0.024, 'frame', seg=8)
    for p in (HT0, HT1):
        cyl(fr, p + V(0, -0.012, 0.004), p + V(0, 0.012, -0.004), 0.028, 'metal', seg=8)
    box(fr, (HT0 + HT1) / 2 + V(0, 0, 0.024), (0.03, 0.05, 0.006), 'gold', rot=(0.27, 0, 0))   # huy hiệu đầu xe
    ST = V(0, 0.82, -0.245)
    tube(fr, [C + V(0, 0.01, 0), ST + V(0, 0.02, 0.0)], 0.021, 'frame', seg=6)
    cyl(fr, ST + V(0, 0.01, 0.0), ST + V(0, 0.035, -0.006), 0.024, 'frame', seg=6)
    tube(fr, [C + V(0, 0.015, 0.012), HT0 + V(0, 0.03, -0.01)], 0.022, 'frame', seg=6)                  # ống xiên
    tube(fr, [ST + V(0, 0.0, 0.01), HT1 + V(0, -0.04, 0.012)], 0.021, 'frame', seg=6)                   # ống ngang thẳng
    stripe(fr, C + V(0, 0.06, 0.03), HT0 + V(0, 0.0, -0.025), 'gold', 0.0225)
    stripe(fr, C + V(0, 0.06, 0.03), HT0 + V(0, 0.0, -0.025), 'gold', -0.0225)
    cyl(fr, C + V(-0.04, 0, 0), C + V(0.04, 0, 0), 0.025, 'frame', seg=6)
    for s in (-1, 1):
        tube(fr, [C + V(s * 0.03, 0, -0.01), C + V(s * 0.05, 0, -0.25), Ar + V(s * 0.056, 0, 0.03)], 0.013, 'frame', seg=6, sub=2)
        tube(fr, [ST + V(s * 0.02, -0.0, 0.0), V(s * 0.045, 0.57, -0.39), Ar + V(s * 0.056, 0.02, 0.0)], 0.012, 'frame', seg=6, sub=2)
        box(fr, Ar + V(s * 0.056, 0, 0), (0.012, 0.03, 0.04), 'frame')
        tube(fr, [HT0 + V(s * 0.03, 0.01, -0.004), HT0 + V(s * 0.052, -0.03, 0.01), V(s * 0.056, 0.54, 0.49), Fw + V(s * 0.056, 0.01, 0.0)], 0.0145, 'frame', seg=6, sub=2)
        # phanh đũa trước: thanh crôm dọc càng + càng phanh kẹp vành
        rod(fr, V(s * 0.03, 0.86, 0.395), V(s * 0.068, 0.70, 0.445), 0.0045, 'metal', seg=4)
        rod(fr, V(s * 0.068, 0.70, 0.445), V(s * 0.068, 0.672, 0.50), 0.0045, 'metal', seg=4)
        # phanh đũa sau: thanh dọc ống ngang + xuống vành sau
        rod(fr, V(s * 0.03, 0.80, 0.32), V(s * 0.03, 0.80, -0.2), 0.004, 'metal', seg=4)
        rod(fr, V(s * 0.03, 0.80, -0.2), V(s * 0.06, 0.66, -0.36), 0.004, 'metal', seg=4)
    box(fr, V(0, 0.672, 0.50), (0.15, 0.012, 0.016), 'metal')
    box(fr, V(0, 0.66, -0.36), (0.15, 0.012, 0.016), 'metal')
    box(fr, HT0 + V(0, -0.012, 0.004), (0.12, 0.026, 0.042), 'frame')
    fender(fr, Ar, 0.385, 0.036, math.radians(38), math.radians(208), 'frame', n=12, stays=[math.radians(185)], stay_key='metal')
    fender(fr, Fw, 0.385, 0.036, math.radians(-10), math.radians(122), 'frame', n=10, stays=[math.radians(0)], stay_key='metal')
    taillight(fr, V(0, 0.48, -0.918), k)
    box(fr, V(0, 0.755, -0.845), (0.036, 0.036, 0.02), 'red')
    rack(fr, -0.84, -0.32, 0.765, Ar, k, key='frame', stay_to=(0, 0.76, -0.24), slats=3)
    tube(fr, [ST + V(0, 0.03, -0.004), V(0, 0.79, -0.245)], 0.013, 'metal', seg=6)
    saddle(fr, Y, 'saddle', w=0.20, L=0.27, h=0.056, rails_key='metal', springs_key='metal', spring_h=0.052)
    chain(fr, C, 0.1, Ar, 0.04, 'chain')
    chaincase(fr, C, 0.125, Ar, 0.065, 'frame')
    stripe(fr, C + V(0, 0.08, -0.06), Ar + V(0, 0.045, 0.07), 'gold', -0.0965)
    lamp(fr, V(0, 0.875, 0.47), {'body': 'body', 'rimc': 'rimc', 'lens': 'lens'}, r=0.056, L=0.092, bracket_to=V(0, 0.84, 0.405))
    city_bar(st, V(0, 0.865, 0.39), piv, grips, k, cable_to=None, grip_len=0.115, arch=0.020)
    for g in grips:   # tay phanh đũa trên ghi đông + đũa xuống cổ
        g = V(g); s = 1 if g.x > 0 else -1
        rod(st, g + V(-s * 0.04, -0.02, 0.03), V(s * 0.03, piv.y - 0.02, piv.z + 0.01), 0.0045, 'metal', seg=4)
        rod(st, V(s * 0.03, piv.y - 0.02, piv.z + 0.01), V(s * 0.03, 0.88, 0.39), 0.0045, 'metal', seg=4)
    crankset(cr, C, k)
    side_stand(sd, C, k, foot_x=0.055)
    return [fr, st, w0, w1, cr, sd], at, {}


if __name__ == '__main__':
    standard_main(build, '05')
