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
    wheel(w0, Fw, rf, 0.034, k, spokes=24, seg=22); wheel(w1, Ar, 0.34, 0.042, k, cog=True)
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
    fender(fr, Ar, 0.405, 0.036, math.radians(38), math.radians(205), 'frame', n=12, stays=[math.radians(185)], stay_key='metal')
    fender(fr, Fw, rf + 0.064, 0.03, math.radians(-8), math.radians(115), 'frame', n=9, stays=[math.radians(0)], stay_key='metal')
    taillight(fr, V(0, 0.47, -0.915), k)
    rack(fr, -0.82, -0.32, 0.745, Ar, k, key='frame', stay_to=(0, 0.74, -0.23), slats=3)
    tube(fr, [ST + V(0, 0.03, -0.004), V(0, 0.79, -0.245)], 0.013, 'metal', seg=6)
    saddle(fr, Y, 'saddle', w=0.18, L=0.27, h=0.048, rails_key='metal', springs_key='metal', spring_h=0.05)
    chain(fr, C, 0.1, Ar, 0.04, 'chain')
    chaincase(fr, C, 0.122, Ar, 0.062, 'frame')
    lamp(fr, V(0, 0.76, 1.335), k, r=0.046, L=0.062, bracket_to=V(0, 0.72, 1.28))
    # thùng gỗ: đáy, vách sau cao, 2 vách bên 3 ván vát dần, vách trước loe; nẹp góc đen; ghế + đai cam
    box(fr, V(0, 0.31, 0.77), (0.54, 0.024, 0.56), 'wood2', tex=True)
    # 4 ván ngang: vách sau cao 0,82 m; vách bên dài dần lên trên (mép trước vát theo vách trước loe)
    for j in range(4):
        y = 0.385 + j * 0.125
        wk = 'wood' if j % 2 == 0 else 'wood2'
        box(fr, V(0, y, 0.50), (0.54, 0.12, 0.022), wk, tex=True)
        zf0 = 1.03 + j * 0.075
        box(fr, V(0, y - 0.01, zf0 + 0.02), (0.54, 0.115, 0.022), 'wood2' if j % 2 == 0 else 'wood', rot=(0.55, 0, 0), tex=True)
        for s in (-1, 1):
            Ls = zf0 - 0.50
            box(fr, V(s * 0.27, y - 0.005 * j, 0.50 + Ls / 2), (0.022, 0.12, Ls), wk, tex=True)
    for s in (-1, 1):
        box(fr, V(s * 0.272, 0.57, 0.50), (0.03, 0.54, 0.03), 'dark')                                      # nẹp góc sau
        box(fr, V(s * 0.272, 0.55, 1.16), (0.03, 0.56, 0.03), 'dark', rot=(0.55, 0, 0))                     # nẹp góc trước
        box(fr, V(s * 0.272, 0.315, 0.80), (0.03, 0.03, 0.62), 'dark')
        box(fr, V(s * 0.11, 0.66, 0.525), (0.035, 0.3, 0.012), 'orange')                                    # đai cam ghế trẻ
    box(fr, V(0, 0.47, 0.60), (0.5, 0.024, 0.2), 'wood2', tex=True)                                         # ghế băng trong thùng
    box(fr, V(0, 0.70, 0.522), (0.42, 0.06, 0.02), 'orange')
    city_bar(st, V(0, 0.93, 0.458), piv, grips, k, cable_to=V(0, 0.88, 0.47))
    crankset(cr, C, k)
    center_stand(sd, V(A['chan_chong']), 0.05, k)
    return [fr, st, w0, w1, cr, sd], at, {}


if __name__ == '__main__':
    standard_main(build, '03')
