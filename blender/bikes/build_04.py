# build_04.py — Mamachari (Nhật Bản): khung nữ trắng ngà cong, giỏ lưới sắt đen trước, ghế trẻ em sau (vỏ trắng, đệm cam,
# gác chân, dây đai), chắn xích kín trắng, baga đen, ghi đông đen tay nắm nâu, chân chống giữa 2 càng. Mốc anchors.json["04"].
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bike_lib import *

COL = {'frame': ('#f0ede4', 'grad'), 'tire': '#2b2730', 'wall': '#3a3640', 'rim': '#cfd0d6', 'spoke': '#3e3a44', 'hub': '#b9bac2',
       'metal': '#2e2a33', 'grip': ('#6b4026', 'leather'), 'saddle': ('#5e3b24', 'leather'), 'body': '#2a2630', 'rimc': '#c9cad1',
       'lens': '#f5d44a', 'bell': '#d9b04a', 'pedal': '#2a2630', 'crank': '#b8b9c0', 'chain': ('#3a3640', 'chain'), 'red': '#d9382e',
       'dark': '#2a2630', 'cable': '#26222b', 'reflect': '#e89a2a', 'chrome': '#c9cad1', 'seat': ('#f4f2ec', 'grad'), 'orange': ('#e8782a', 'canvas')}


def build(A):
    at = Atlas(COL); k = {n: n for n in COL}
    fr, st, w0, w1, cr, sd = (Part(n, at) for n in ('frame', 'steer', 'wheel0', 'wheel1', 'crank', 'stand'))
    Ar, Fw, C = V(0, 0.34, -0.52), V(A['banh'][0]['tam']), V(A['dui_dia'])
    Y = V(A['yen']); grips = A['tay_nam']; piv = V(A['truc_lai'])
    kw = dict(k); kw['metal'] = 'chrome'
    wheel(w0, Fw, 0.34, 0.042, kw, spokes=24); wheel(w1, Ar, 0.34, 0.042, kw, spokes=24, cog=True)
    HT0, HT1 = V(0, 0.70, 0.437), V(0, 0.875, 0.386)
    tube(fr, [HT0, HT1], 0.023, 'frame', seg=8)
    ST = V(0, 0.80, -0.24)
    tube(fr, [C + V(0, 0.01, 0), ST + V(0, 0.02, 0.005)], 0.021, 'frame', seg=6)
    cyl(fr, ST + V(0, 0.01, 0.003), ST + V(0, 0.035, -0.006), 0.024, 'frame', seg=6)
    tube(fr, [V(0, 0.74, 0.42), V(0, 0.55, 0.31), V(0, 0.42, 0.17), V(0, 0.37, 0.07), C + V(0, 0.01, 0)], 0.022, 'frame', seg=6)
    tube(fr, [V(0, 0.83, 0.398), V(0, 0.64, 0.29), V(0, 0.50, 0.15), V(0, 0.47, 0.04), V(0, 0.47, -0.045)], 0.017, 'frame', seg=6)
    cyl(fr, C + V(-0.04, 0, 0), C + V(0.04, 0, 0), 0.025, 'frame', seg=6)
    for s in (-1, 1):
        tube(fr, [C + V(s * 0.03, 0, -0.01), C + V(s * 0.05, 0, -0.25), Ar + V(s * 0.056, 0, 0.03)], 0.0125, 'frame', seg=6, sub=2)
        tube(fr, [ST + V(s * 0.02, -0.03, 0.01), V(s * 0.045, 0.56, -0.38), Ar + V(s * 0.056, 0.02, 0.0)], 0.0115, 'frame', seg=6, sub=2)
        box(fr, Ar + V(s * 0.056, 0, 0), (0.012, 0.03, 0.04), 'frame')
        tube(fr, [HT0 + V(s * 0.03, 0.01, -0.004), HT0 + V(s * 0.052, -0.03, 0.01), V(s * 0.056, 0.54, 0.49), Fw + V(s * 0.056, 0.01, 0.0)], 0.0135, 'frame', seg=6, sub=2)
    box(fr, HT0 + V(0, -0.012, 0.004), (0.12, 0.024, 0.04), 'frame')
    fender(fr, Ar, 0.405, 0.034, math.radians(38), math.radians(205), 'frame', n=10, stays=[math.radians(185)], stay_key='chrome')
    fender(fr, Fw, 0.405, 0.034, math.radians(-8), math.radians(122), 'frame', n=8, stays=[math.radians(2)], stay_key='chrome')
    taillight(fr, V(0, 0.47, -0.915), k)
    rack(fr, -0.82, -0.34, 0.77, Ar, k, key='dark', stay_to=(0, 0.74, -0.23), slats=3)
    tube(fr, [ST + V(0, 0.03, -0.004), V(0, 0.79, -0.245)], 0.0125, 'chrome', seg=6)
    saddle(fr, Y, 'saddle', w=0.19, L=0.27, h=0.05, rails_key='dark', springs_key='dark', spring_h=0.045)
    chain(fr, C, 0.1, Ar, 0.04, 'chain')
    chaincase(fr, C, 0.125, Ar, 0.062, 'frame')
    # giỏ lưới sắt đen (trên chắn bùn trước), 2 thanh đỡ xuống trục
    zc, y0, y1 = 0.62, 0.77, 0.99
    for (y, w, d) in ((y0, 0.13, 0.11), (0.88, 0.15, 0.13), (y1, 0.165, 0.145)):
        tube(fr, [(-w, y, zc - d), (w, y, zc - d), (w, y, zc + d), (-w, y, zc + d), (-w, y, zc - d)], 0.0055 if y != y1 else 0.0075, 'dark', seg=3, sub=1)
    for t in np.linspace(-1, 1, 5):
        rod(fr, (t * 0.13, y0, zc + 0.11), (t * 0.165, y1, zc + 0.145), 0.0045, 'dark')
        rod(fr, (t * 0.13, y0, zc - 0.11), (t * 0.165, y1, zc - 0.145), 0.0045, 'dark')
    for t in (-0.5, 0.5):
        for s in (-1, 1):
            rod(fr, (s * 0.13, y0, zc + t * 0.22), (s * 0.165, y1, zc + t * 0.29), 0.0045, 'dark')
    box(fr, V(0, y0 - 0.004, zc), (0.26, 0.008, 0.22), 'dark')
    for s in (-1, 1):
        tube(fr, [Fw + V(s * 0.064, 0, 0), V(s * 0.10, 0.765, 0.64)], 0.006, 'dark', seg=4)
    tube(fr, [HT0 + V(0, 0.08, 0.02), V(0, y0 + 0.02, zc - 0.09)], 0.007, 'dark', seg=4)
    lamp(fr, V(0, 0.71, 0.765), k, r=0.042, L=0.055, bracket_to=V(0, 0.74, 0.70))
    # ghế trẻ em sau trên baga: đế + tựa lưng cong + tai ôm vai + đệm cam + gác chân + đai
    loft(fr, [(V(0, 0.80, -0.70), 0.14, 0.035), (V(0, 0.805, -0.58), 0.145, 0.04), (V(0, 0.80, -0.46), 0.13, 0.035)], 'seat', n=8, ex=3)
    loft(fr, [(V(0, 0.83, -0.705), 0.135, 0.05), (V(0, 0.96, -0.735), 0.135, 0.055), (V(0, 1.08, -0.76), 0.12, 0.05), (V(0, 1.16, -0.775), 0.09, 0.04)], 'seat', n=8, ex=3, plane='xz')
    for s in (-1, 1):
        box(fr, V(s * 0.155, 0.92, -0.63), (0.035, 0.22, 0.2), 'seat', rot=(-0.18, 0, 0), taper=0.8)
        box(fr, V(s * 0.15, 1.10, -0.73), (0.035, 0.16, 0.1), 'seat', rot=(-0.2, 0, 0))
        box(fr, V(s * 0.145, 0.66, -0.50), (0.04, 0.24, 0.13), 'seat', rot=(-0.2, 0, 0))           # gác chân
        box(fr, V(s * 0.145, 0.62, -0.47), (0.044, 0.05, 0.09), 'orange')
        box(fr, V(s * 0.065, 1.0, -0.718), (0.028, 0.3, 0.008), 'orange', rot=(-0.2, 0, 0))          # dây đai
    box(fr, V(0, 0.84, -0.60), (0.22, 0.03, 0.22), 'orange')
    box(fr, V(0, 1.0, -0.715), (0.2, 0.32, 0.02), 'orange', rot=(-0.2, 0, 0))
    city_bar(st, V(0, 0.865, 0.39), piv, grips, k, cable_to=V(0, 0.8, 0.43))
    crankset(cr, C, kw)
    center_stand(sd, V(0, C.y - 0.04, C.z - 0.12), -0.05, k)
    return [fr, st, w0, w1, cr, sd], at, {}


if __name__ == '__main__':
    standard_main(build, '04')
