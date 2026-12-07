# build_04.py — Mamachari (Nhật Bản): khung nữ trắng ngà cong, giỏ lưới sắt đen trước, ghế trẻ em sau (vỏ trắng, đệm cam,
# gác chân, dây đai), chắn xích kín trắng, baga đen, ghi đông đen tay nắm nâu, chân chống giữa 2 càng. Mốc anchors.json["04"].
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bike_lib import *

COL = {'frame': ('#ebe7da', 'grad'), 'tire': '#2b2730', 'wall': '#3a3640', 'rim': '#cfd0d6', 'spoke': '#3e3a44', 'hub': '#b9bac2',
       'metal': '#2e2a33', 'grip': ('#6e462c', 'leather'), 'saddle': ('#6e462c', 'leather'), 'body': '#2a2630', 'rimc': '#c9cad1',
       'lens': '#f5d44a', 'bell': '#d9b04a', 'pedal': '#2a2630', 'crank': '#b8b9c0', 'chain': ('#3a3640', 'chain'), 'red': '#d9382e',
       'dark': '#2a2630', 'cable': '#26222b', 'reflect': '#e89a2a', 'chrome': '#c9cad1', 'seat': ('#efebe0', 'grad'), 'orange': ('#df782e', 'canvas')}


def build(A):
    at = Atlas(COL); k = {n: n for n in COL}
    fr, st, w0, w1, cr, sd = (Part(n, at) for n in ('frame', 'steer', 'wheel0', 'wheel1', 'crank', 'stand'))
    Ar, Fw, C = V(0, 0.34, -0.52), V(A['banh'][0]['tam']), V(A['dui_dia'])
    Y = V(A['yen']); grips = A['tay_nam']; piv = V(A['truc_lai'])
    kw = dict(k); kw['metal'] = 'chrome'
    wheel(w0, Fw, 0.34, 0.042, kw, spokes=20, seg=20); wheel(w1, Ar, 0.34, 0.042, kw, spokes=20, seg=20, cog=True)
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
    fender(fr, Ar, 0.385, 0.034, math.radians(38), math.radians(205), 'frame', n=10, stays=[math.radians(185)], stay_key='chrome')
    fender(fr, Fw, 0.385, 0.034, math.radians(-8), math.radians(122), 'frame', n=8, stays=[math.radians(2)], stay_key='chrome')
    taillight(fr, V(0, 0.47, -0.915), k)
    rack(fr, -0.82, -0.34, 0.77, Ar, k, key='dark', stay_to=(0, 0.74, -0.23), slats=3)
    tube(fr, [ST + V(0, 0.03, -0.004), V(0, 0.79, -0.245)], 0.0125, 'chrome', seg=6)
    saddle(fr, Y, 'saddle', w=0.20, L=0.27, h=0.054, rails_key='dark', springs_key='dark', spring_h=0.045)
    chain(fr, C, 0.1, Ar, 0.04, 'chain')
    chaincase(fr, C, 0.125, Ar, 0.062, 'frame')
    # giỏ lưới sắt đen rộng khớp 04/front & top (trên chắn bùn trước)
    zc, y0, y1 = 0.62, 0.74, 1.00
    for (y, w, d) in ((y0, 0.135, 0.115), (0.87, 0.155, 0.135), (y1, 0.175, 0.15)):
        tube(fr, [(-w, y, zc - d), (w, y, zc - d), (w, y, zc + d), (-w, y, zc + d), (-w, y, zc - d)], 0.0055 if y != y1 else 0.0075, 'dark', seg=3, sub=1)
    for t in np.linspace(-1, 1, 5):
        rod(fr, (t * 0.135, y0, zc + 0.115), (t * 0.175, y1, zc + 0.15), 0.0045, 'dark')
        rod(fr, (t * 0.135, y0, zc - 0.115), (t * 0.175, y1, zc - 0.15), 0.0045, 'dark')
    for t in (-0.5, 0.5):
        for s in (-1, 1):
            rod(fr, (s * 0.135, y0, zc + t * 0.23), (s * 0.175, y1, zc + t * 0.30), 0.0045, 'dark')
    box(fr, V(0, y0 - 0.004, zc), (0.27, 0.008, 0.23), 'dark')
    for s in (-1, 1):
        tube(fr, [Fw + V(s * 0.064, 0, 0), V(s * 0.10, 0.74, 0.64)], 0.006, 'dark', seg=4)
    tube(fr, [HT0 + V(0, 0.08, 0.02), V(0, y0 + 0.02, zc - 0.09)], 0.007, 'dark', seg=4)
    lamp(fr, V(0, 0.70, 0.755), k, r=0.044, L=0.058, bracket_to=V(0, 0.73, 0.69))
    # ghế trẻ em sau kiểu Nhật vỏ bầu cong ngả sau mượt, đệm cam nổi rõ không cắt xuyên, gác chân bo ống
    loft(fr, [(V(0, 0.80, -0.73), 0.165, 0.04), (V(0, 0.805, -0.59), 0.17, 0.045), (V(0, 0.80, -0.46), 0.15, 0.04)], 'seat', n=8, ex=3)
    loft(fr, [(V(0, 0.83, -0.73), 0.16, 0.048), (V(0, 0.98, -0.775), 0.17, 0.052), (V(0, 1.14, -0.82), 0.155, 0.048), (V(0, 1.28, -0.855), 0.12, 0.040)], 'seat', n=8, ex=3, plane='xz')
    for s in (-1, 1):
        tube(fr, [V(s * 0.15, 0.82, -0.47), V(s * 0.175, 0.95, -0.53), V(s * 0.18, 0.99, -0.68), V(s * 0.16, 1.15, -0.80)], 0.026, 'seat', seg=6, sub=2, scale=[1.0, 1.35])
        tube(fr, [V(s * 0.15, 0.82, -0.52), V(s * 0.17, 0.72, -0.52), V(s * 0.17, 0.59, -0.49)], 0.028, 'seat', seg=6, sub=1)
        box(fr, V(s * 0.17, 0.62, -0.465), (0.052, 0.055, 0.075), 'orange')
        box(fr, V(s * 0.068, 1.02, -0.725), (0.03, 0.32, 0.012), 'orange', rot=(-0.26, 0, 0))
    box(fr, V(0, 0.84, -0.60), (0.24, 0.03, 0.22), 'orange')
    box(fr, V(0, 1.02, -0.738), (0.22, 0.32, 0.022), 'orange', rot=(-0.26, 0, 0))
    city_bar(st, V(0, 0.865, 0.39), piv, grips, k, cable_to=V(0, 0.8, 0.43), arch=0.022, grip_len=0.115)
    crankset(cr, C, kw)
    center_stand(sd, V(A['chan_chong']), -0.36, k, spread=0.085)
    return [fr, st, w0, w1, cr, sd], at, {}


if __name__ == '__main__':
    standard_main(build, '04')
