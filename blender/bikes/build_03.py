# build_03.py — Bakfiets (Đan Mạch): xe chở hàng khung đen, thùng gỗ ván ngang dài phía trước (thành trước loe) có ghế
# trẻ em + đai cam bên trong, bánh trước nhỏ, ống lái dài + thanh nối lái, đèn vàng mũi xe, chân chống giữa dưới thùng,
# baga sau, chắn xích kín, yên da lò xo. Mốc anchors.json["03"] (bánh trước r = 0,255 m ở z 1,35).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bike_lib import *

COL = {'frame': ('#26262c', 'grad'), 'tire': '#2b2730', 'wall': '#ece4cf', 'rim': '#cfd0d6', 'spoke': '#c2c3ca', 'hub': '#b9bac2',
       'metal': '#c9cad1', 'grip': ('#6b4026', 'leather'), 'saddle': ('#5e3b24', 'leather'), 'wood': ('#b5743c', 'wood'), 'wood2': ('#9a6232', 'wood'),
       'body': '#e0b02a', 'rimc': '#2a2630', 'lens': '#f7e070', 'bell': '#d9b04a', 'pedal': '#2a2630', 'crank': '#b8b9c0',
       'chain': ('#3a3640', 'chain'), 'red': '#d9382e', 'dark': '#2a2630', 'cable': '#26222b', 'reflect': '#e89a2a', 'orange': ('#e8782a', 'canvas')}


def build(A):
    at = Atlas(COL); k = {n: n for n in COL}
    fr, st, w0, w1, cr, sd = (Part(n, at) for n in ('frame', 'steer', 'wheel0', 'wheel1', 'crank', 'stand'))
    Ar, Fw, C = V(0, 0.34, -0.52), V(A['banh'][0]['tam']), V(A['dui_dia'])
    Y = V(A['yen']); grips = A['tay_nam']; piv = V(A['truc_lai'])
    rf = A['banh'][0]['r']                       # 0.255
    wheel(w0, Fw, rf, 0.034, k, spokes=20, seg=20); wheel(w1, Ar, 0.34, 0.042, k, spokes=22, cog=True)
    ST = V(0, 0.80, -0.24)
    tube(fr, [C + V(0, 0.01, 0), ST + V(0, 0.02, 0.005)], 0.022, 'frame', seg=6)
    cyl(fr, ST + V(0, 0.01, 0.003), ST + V(0, 0.035, -0.006), 0.025, 'frame', seg=6)
    cyl(fr, C + V(-0.04, 0, 0), C + V(0.04, 0, 0), 0.026, 'frame', seg=6)
    for s in (-1, 1):
        tube(fr, [C + V(s * 0.03, 0, -0.01), C + V(s * 0.05, 0, -0.25), Ar + V(s * 0.056, 0, 0.03)], 0.013, 'frame', seg=6, sub=2)
        tube(fr, [ST + V(s * 0.02, -0.03, 0.01), V(s * 0.045, 0.56, -0.38), Ar + V(s * 0.056, 0.02, 0.0)], 0.012, 'frame', seg=6, sub=2)
        box(fr, Ar + V(s * 0.056, 0, 0), (0.012, 0.03, 0.04), 'frame')
    # khung dài thấp: trục giữa → dầm dưới thùng → cổ trước
    tube(fr, [C + V(0, 0.0, 0.02), V(0, 0.29, 0.49), V(0, 0.275, 0.80), V(0, 0.28, 1.06), V(0, 0.56, 1.24)], 0.026, 'frame', seg=6, sub=3)
    tube(fr, [V(0, 0.29, 0.51), V(0, 0.90, 0.46)], 0.025, 'frame', seg=6)                                # ống lái dài sau thùng
    cyl(fr, V(0, 0.90, 0.46), V(0, 0.93, 0.457), 0.03, 'metal', seg=8)
    HTb, HTt = V(0, 0.54, 1.232), V(0, 0.70, 1.252)
    tube(fr, [HTb, HTt], 0.024, 'frame', seg=6)
    for s in (-1, 1):
        tube(fr, [HTb + V(s * 0.03, 0.0, 0.0), HTb + V(s * 0.05, -0.08, 0.02), Fw + V(s * 0.05, 0.008, 0.0)], 0.014, 'frame', seg=6, sub=2)
    box(fr, HTb + V(0, -0.012, 0.002), (0.11, 0.026, 0.04), 'frame')
    rod(fr, V(0.045, 0.30, 0.50), V(0.045, 0.43, 1.22), 0.007, 'metal', seg=4)                            # thanh nối lái
    fender(fr, Ar, 0.385, 0.036, math.radians(38), math.radians(205), 'frame', n=10, stays=[math.radians(185)], stay_key='metal')
    fender(fr, Fw, rf + 0.042, 0.032, math.radians(-8), math.radians(115), 'frame', n=8, stays=[math.radians(0)], stay_key='metal')
    taillight(fr, V(0, 0.47, -0.915), k)
    rack(fr, -0.82, -0.32, 0.745, Ar, k, key='frame', stay_to=(0, 0.74, -0.23), slats=3)
    tube(fr, [ST + V(0, 0.03, -0.004), V(0, 0.79, -0.245)], 0.013, 'metal', seg=6)
    saddle(fr, Y, 'saddle', w=0.19, L=0.27, h=0.052, rails_key='metal', springs_key='metal', spring_h=0.05)
    chain(fr, C, 0.1, Ar, 0.04, 'chain')
    chaincase(fr, C, 0.122, Ar, 0.062, 'frame')
    lamp(fr, V(0, 0.72, 1.29), k, r=0.044, L=0.064, bracket_to=V(0, 0.68, 1.23))
    # thùng gỗ dốc nhẹ về trước khớp 03/left, front, top: z 0.43..1.14, rộng 0.44 đáy -> 0.56 miệng, cao sau 0.75 -> trước 0.67
    box(fr, V(0, 0.31, 0.72), (0.44, 0.024, 0.58), 'wood2', tex=True)
    for j in range(4):
        t = j / 3.0
        yb = 0.37 + j * 0.112
        yf = 0.37 + j * 0.090
        wk = 'wood' if j % 2 == 0 else 'wood2'
        wb = 0.44 + 0.10 * t
        wf = 0.46 + 0.11 * t
        zf = 1.00 + j * 0.042
        box(fr, V(0, yb, 0.43), (wb, 0.108, 0.022), wk, tex=True)
        box(fr, V(0, yf - 0.005, zf + 0.01), (wf, 0.09, 0.022), 'wood2' if j % 2 == 0 else 'wood', rot=(0.40, 0, 0), tex=True)
        for s in (-1, 1):
            xb, xf = s * wb * 0.5, s * wf * 0.5
            pts_l = [V(xb, yb - 0.052, 0.43), V(xf, yf - 0.044, zf), V(xf, yf + 0.044, zf + 0.015), V(xb, yb + 0.052, 0.43)]
            fr._add([p - V(s * 0.01, 0, 0) for p in pts_l] + [p + V(s * 0.01, 0, 0) for p in pts_l],
                    [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]], wk, False, None)
    for s in (-1, 1):
        rod(fr, V(s * 0.22, 0.31, 0.43), V(s * 0.27, 0.755, 0.43), 0.015, 'dark', seg=4)
        rod(fr, V(s * 0.23, 0.32, 1.00), V(s * 0.285, 0.68, 1.14), 0.015, 'dark', seg=4)
        box(fr, V(s * 0.24, 0.315, 0.72), (0.026, 0.026, 0.58), 'dark')
        box(fr, V(s * 0.12, 0.65, 0.465), (0.032, 0.28, 0.014), 'orange')
    box(fr, V(0, 0.46, 0.53), (0.46, 0.024, 0.20), 'wood2', tex=True)
    box(fr, V(0, 0.72, 0.46), (0.42, 0.07, 0.024), 'orange')
    city_bar(st, V(0, 0.93, 0.458), piv, grips, k, cable_to=V(0, 0.88, 0.47), arch=0.022, grip_len=0.115)
    crankset(cr, C, k)
    center_stand(sd, V(A['chan_chong']), 0.10, k, spread=0.075)
    return [fr, st, w0, w1, cr, sd], at, {}


if __name__ == '__main__':
    standard_main(build, '03')
