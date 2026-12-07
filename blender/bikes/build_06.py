# build_06.py — Xe đua đường trường (Pháp): khung nhôm vàng ống to dáng compact, phuộc carbon đen thẳng côn, ghi đông cong
# (drop) quấn băng đen + tay phanh-số, yên đua mảnh, đĩa đôi đen, líp nhiều tầng + củ đề sau, củ đề trước, gọng bình nước,
# phanh vành, lốp mảnh. Mốc anchors.json["06"] (tay nắm trên đoạn ngang ghi đông ±0,2 m).
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bike_lib import *

COL = {'frame': ('#f5c535', 'grad'), 'tire': '#2d2831', 'wall': '#9a96a0', 'rim': '#a4a1ac', 'spoke': '#423e48', 'hub': '#3a3640',
       'metal': '#8a8892', 'grip': ('#28242c', 'tape'), 'tape': ('#28242c', 'tape'), 'saddle': ('#2a2630', 'leather'), 'fork': ('#2e2b35', 'grad'),
       'bell': '#3a3640', 'pedal': '#28242c', 'crank': '#2e2b33', 'ring': '#34313a', 'chain': ('#4a4652', 'chain'), 'red': '#d9382e',
       'dark': '#2a2630', 'cable': '#26222b', 'reflect': '#e89a2a', 'silver': '#c9cad1'}


def build(A):
    at = Atlas(COL); k = {n: n for n in COL}
    fr, st, w0, w1, cr, sd = (Part(n, at) for n in ('frame', 'steer', 'wheel0', 'wheel1', 'crank', 'stand'))
    Ar, Fw, C = V(0, 0.34, -0.52), V(A['banh'][0]['tam']), V(A['dui_dia'])
    Y = V(A['yen']); grips = A['tay_nam']; piv = V(A['truc_lai'])
    wheel(w0, Fw, 0.34, 0.03, k, spokes=24, hub_w=0.09); wheel(w1, Ar, 0.34, 0.03, k, spokes=24, hub_w=0.1)
    for i, (r, x) in enumerate(((0.052, -0.066), (0.045, -0.058), (0.038, -0.05), (0.031, -0.042))):   # líp 4 tầng nhìn thấy
        toothed(w1, Ar, r, 10 + 2 * (3 - i), 0.005, 0.005, 'metal', rin=0.016, x=x)
    HTb, HTt = V(0, 0.74, 0.488), V(0, 0.875, 0.464)
    tube(fr, [HTb, HTt], 0.026, 'frame', seg=8)
    cyl(fr, HTt, HTt + V(0, 0.03, -0.006), 0.019, 'fork', seg=8)                                    # long đền cổ
    SC = V(0, 0.80, -0.205)
    tube(fr, [C + V(0, 0.01, 0.0), SC + V(0, 0.015, -0.003)], 0.02, 'frame', seg=6)                 # ống yên
    tube(fr, [HTt + V(0, -0.02, 0.0), SC + V(0, -0.005, 0.0)], 0.021, 'frame', seg=6, scale=[1.15, 0.9])   # ống ngang dốc
    tube(fr, [C + V(0, 0.025, 0.03), HTb + V(0, 0.03, -0.006)], 0.027, 'frame', seg=6, scale=[1.0, 1.15])  # ống xiên to
    cyl(fr, C + V(-0.04, 0, 0), C + V(0.04, 0, 0), 0.027, 'frame', seg=6)
    for s in (-1, 1):
        tube(fr, [C + V(s * 0.03, 0, -0.01), C + V(s * 0.05, -0.005, -0.25), Ar + V(s * 0.052, 0, 0.02)], 0.011, 'frame', seg=6, sub=2)
        tube(fr, [SC + V(s * 0.018, -0.02, 0.0), Ar + V(s * 0.052, 0.012, 0.0)], 0.0095, 'frame', seg=6)
        box(fr, Ar + V(s * 0.052, 0, 0), (0.01, 0.028, 0.036), 'frame')
        tube(fr, [HTb + V(s * 0.03, 0.0, 0.0), V(s * 0.045, 0.55, 0.53), Fw + V(s * 0.05, 0.008, 0.002)], 0.016, 'fork', seg=6, sub=2, scale=[1.25, 0.6])
    box(fr, HTb + V(0, -0.015, 0.003), (0.1, 0.03, 0.05), 'fork')                                 # vai phuộc carbon
    # cọc yên đen + yên đua mảnh
    tube(fr, [SC + V(0, 0.01, -0.002), V(0, 0.885, -0.235)], 0.0135, 'fork', seg=6)
    saddle(fr, Y, 'saddle', w=0.135, L=0.27, h=0.036, nose=0.04, rails_key='metal')
    # truyền động: xích, củ đề sau (2 bánh puli), củ đề trước
    chain(fr, C, 0.11, Ar, 0.045, 'chain')
    D = Ar + V(-0.07, -0.075, -0.025)
    box(fr, Ar + V(-0.065, -0.025, -0.012), (0.014, 0.05, 0.022), 'dark', rot=(0.3, 0, 0))
    box(fr, D, (0.014, 0.09, 0.03), 'dark', rot=(0.25, 0, 0))
    for dy in (0.032, -0.04):
        cyl(fr, D + V(-0.012, dy, 0.0), D + V(0.012, dy, 0.0), 0.012, 'metal', seg=6)
    box(fr, C + V(-0.06, 0.135, -0.055), (0.03, 0.03, 0.06), 'dark', rot=(0.45, 0, 0))
    # phanh vành trước/sau (càng phanh ôm lốp)
    for (p, d) in ((V(0, 0.70, 0.515), 1), (V(0, 0.70, -0.36), -1)):
        box(fr, p, (0.026, 0.03, 0.026), 'dark')
        for s in (-1, 1):
            tube(fr, [p + V(s * 0.012, 0, 0), p + V(s * 0.03, -0.02, -d * 0.005), p + V(s * 0.03, -0.045, -d * 0.012)], 0.005, 'dark', seg=4, sub=1)
    # gọng bình nước trên ống xiên
    dv = (HTb - C).normalized(); m0 = C + (HTb - C) * 0.34 + V(0, 0.032, -0.008); m1 = C + (HTb - C) * 0.62 + V(0, 0.032, -0.008)
    nrm = V(0, dv.z, -dv.y)
    for s in (-1, 1):
        tube(fr, [m0 + V(s * 0.01, 0, 0), m0 + nrm * 0.06 + V(s * 0.03, 0, 0), m1 + nrm * 0.07 + V(s * 0.03, 0, 0), m1 + nrm * 0.03 + V(s * 0.015, 0, 0), m1 + V(s * 0.01, 0, 0)], 0.0035, 'dark', seg=3, sub=2)
    # dây phanh/số sau dọc ống ngang
    tube(fr, [HTt + V(0.0, -0.01, 0.03), HTt + V(0.03, 0.02, 0.09), SC + V(0.0, 0.0, 0.08)], 0.003, 'cable', seg=3, sub=2)
    # ghi đông cong quấn băng: pô-tăng + đoạn ngang (tay nắm mốc ±0.2) + vòm tròn forward khớp 06/front, top, back
    stem0, clamp = V(0, 0.905, 0.455), V(0, 0.932, 0.49)
    tube(st, [stem0, clamp], 0.017, 'fork', seg=6)
    cyl(st, clamp + V(-0.035, 0, 0), clamp + V(0.035, 0, 0), 0.021, 'fork', seg=6)
    for g in grips:
        g = V(g); s = 1 if g.x > 0 else -1
        tube(st, [clamp + V(s * 0.03, 0, 0), V(s * 0.12, 0.935, 0.48), V(s * 0.185, 0.942, 0.475),
                   V(s * 0.202, 0.946, 0.515), V(s * 0.205, 0.938, 0.56), V(s * 0.205, 0.885, 0.59),
                   V(s * 0.205, 0.825, 0.565), V(s * 0.204, 0.805, 0.505), V(s * 0.204, 0.805, 0.455)], 0.013, 'tape', seg=6, sub=2, caps=True)
        hb = V(s * 0.205, 0.962, 0.552)   # tay phanh-số (hood) + lưỡi phanh
        box(st, hb, (0.030, 0.048, 0.06), 'dark', rot=(-0.4, 0, 0))
        tube(st, [hb + V(0, 0.0, 0.025), hb + V(s * 0.004, -0.055, 0.045), hb + V(s * 0.006, -0.125, 0.025)], 0.007, 'dark', seg=4, sub=2)
        tube(st, [hb + V(-s * 0.01, -0.01, -0.02), V(s * 0.06, 0.91, 0.50), V(s * 0.03, 0.88, 0.47)], 0.0038, 'cable', seg=3, sub=2)
    crankset(cr, C, {'metal': 'silver', 'crank': 'crank', 'pedal': 'pedal', 'reflect': 'reflect', 'ring': 'ring'}, ring_r=0.11, teeth=18, ring_key='ring', double=True, ped_w=0.068)
    side_stand(sd, C, {'metal': 'dark', 'dark': 'dark'}, foot_x=0.045)
    return [fr, st, w0, w1, cr, sd], at, {}


if __name__ == '__main__':
    standard_main(build, '06')
