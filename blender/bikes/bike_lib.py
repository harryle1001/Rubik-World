"""Shared Blender 5.3 geometry, anchor, Cycles GPU baking, and Draco GLB helpers for bikes 14-19.

Coordinate convention:
- Game / glTF (+Y up, +Z forward, +X left, -X right).
- Blender (+Z up, -Y forward, +X left, -X right).
  Converting game (gx, gy, gz) -> Blender (bx, by, bz): (gx, -gz, gy).
  glTF export (export_yup=True) maps Blender (bx, by, bz) -> glTF (bx, bz, -by) = (gx, gy, gz).
"""
import json
import math
import os
import sys

sys.path.insert(0, r"E:\CLAUDE CODE\concept3d")
import bpy
import bmesh
from mathutils import Matrix, Vector
import c3d

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ANCHORS_PATH = os.path.join(REPO_ROOT, "docs", "bike-anchors", "anchors.json")
OUT_GLB_DIR = os.path.join(REPO_ROOT, "client", "assets", "models", "bikes")
CONCEPT_DIR = r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261205-041354-do-hoa-rubik-3d-concept-chi-tiet-20-xe-dap"


def g2b(pt):
    """Convert game/anchor (gx, gy, gz) to Blender (bx, by, bz)."""
    return Vector((float(pt[0]), -float(pt[2]), float(pt[1])))


def load_anchor(bike_id):
    with open(ANCHORS_PATH, "r", encoding="utf8") as f:
        data = json.load(f)
    key = f"{int(bike_id):02d}"
    return data[key]


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def srgb(h):
    """Convert #RRGGBB hex string or (r,g,b) 0..1 sRGB tuple to Blender linear RGB tuple."""
    if isinstance(h, str):
        h = h.lstrip("#")
        rgb = tuple(int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4))
    else:
        rgb = tuple(float(x) for x in h)
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb)


def make_material(name, rgb, roughness=0.55, metallic=0.0):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def _ensure_mat(bm, obj, mat):
    if mat is None:
        return 0
    mats = obj.data.materials
    for i, m in enumerate(mats):
        if m == mat:
            return i
    mats.append(mat)
    return len(mats) - 1


def create_part_object(name, mats=None):
    me = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    if mats:
        for m in mats:
            obj.data.materials.append(m)
    return obj


def _frame_basis(tangent, hint_up=Vector((0, 0, 1))):
    t = tangent.normalized()
    up = hint_up
    if abs(t.dot(up)) > 0.96:
        up = Vector((1, 0, 0))
    n = t.cross(up).normalized()
    b = n.cross(t).normalized()
    return n, b, t


def add_tube(bm, points, radii, segs=8, mat_idx=0, cap_ends=True, rings_at=None):
    """Sweep a circular cross-section along 3D polyline points with per-point radii."""
    pts = [Vector(p) for p in points]
    if len(pts) < 2:
        return
    if isinstance(radii, (int, float)):
        rads = [float(radii)] * len(pts)
    elif len(radii) == len(pts):
        rads = [float(r) for r in radii]
    else:
        # Linearly interpolate radius list across len(pts)
        src = [float(r) for r in radii]
        rads = []
        for i in range(len(pts)):
            u = (i / max(1, len(pts) - 1)) * (len(src) - 1)
            k = min(len(src) - 2, int(u))
            f = u - k
            rads.append(src[k] * (1.0 - f) + src[k + 1] * f)

    rings = []
    prev_n = None
    for i, p in enumerate(pts):
        if i == 0:
            t = (pts[1] - pts[0]).normalized()
        elif i == len(pts) - 1:
            t = (pts[-1] - pts[-2]).normalized()
        else:
            t1 = (pts[i] - pts[i - 1]).normalized()
            t2 = (pts[i + 1] - pts[i]).normalized()
            t = (t1 + t2)
            if t.length < 1e-6:
                t = t1
            else:
                t.normalize()
        if prev_n is None:
            n, b, _ = _frame_basis(t)
        else:
            # parallel transport frame to prevent twist
            n = (prev_n - t * prev_n.dot(t))
            if n.length < 1e-5:
                n, b, _ = _frame_basis(t)
            else:
                n.normalize()
                b = t.cross(n).normalized()
        prev_n = n
        r = rads[i]
        ring = []
        for k in range(segs):
            ang = 2.0 * math.pi * k / segs
            vco = p + (n * math.cos(ang) + b * math.sin(ang)) * r
            ring.append(bm.verts.new(vco))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(segs):
            kn = (k + 1) % segs
            f = bm.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
            f.material_index = mat_idx
            f.smooth = True

    if cap_ends:
        f0 = bm.faces.new(list(reversed(rings[0])))
        f0.material_index = mat_idx
        f1 = bm.faces.new(rings[-1])
        f1.material_index = mat_idx


def eval_catmull(ctrl, samples_per_seg=6):
    """Smooth Catmull-Rom spline through control points."""
    pts = [Vector(p) for p in ctrl]
    if len(pts) <= 2:
        return pts
    ext = [pts[0] + (pts[0] - pts[1])] + pts + [pts[-1] + (pts[-1] - pts[-2])]
    out = []
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
        n = samples_per_seg
        for s in range(n):
            t = s / n
            t2, t3 = t * t, t * t * t
            pos = 0.5 * (
                (2 * p1)
                + (-p0 + p2) * t
                + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
                + (-p0 + 3 * p1 - 3 * p2 + p3) * t3
            )
            out.append(pos)
    out.append(pts[-1])
    return out


def add_cylinder(bm, p0, p1, r0, r1=None, segs=10, mat_idx=0, cap_ends=True):
    if r1 is None:
        r1 = r0
    add_tube(bm, [p0, p1], [r0, r1], segs=segs, mat_idx=mat_idx, cap_ends=cap_ends)


def add_box(bm, center, size, rot_euler=(0, 0, 0), mat_idx=0):
    cx, cy, cz = center
    sx, sy, sz = size
    m = Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(rot_euler[2], 4, "Z") @ Matrix.Rotation(rot_euler[1], 4, "Y") @ Matrix.Rotation(rot_euler[0], 4, "X") @ Matrix.Diagonal((sx, sy, sz, 1.0))
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=m)
    for v in res["verts"]:
        for f in v.link_faces:
            f.material_index = mat_idx


def add_ellipsoid(bm, center, radii, segs_u=12, segs_v=8, mat_idx=0, rot_euler=(0, 0, 0)):
    m = Matrix.Translation(center) @ Matrix.Rotation(rot_euler[2], 4, "Z") @ Matrix.Rotation(rot_euler[1], 4, "Y") @ Matrix.Rotation(rot_euler[0], 4, "X") @ Matrix.Diagonal((radii[0], radii[1], radii[2], 1.0))
    res = bmesh.ops.create_uvsphere(bm, u_segments=segs_u, v_segments=segs_v, radius=1.0, matrix=m)
    for v in res["verts"]:
        for f in v.link_faces:
            f.material_index = mat_idx
            f.smooth = True


def add_torus_profile(bm, center, major_r, profile_pts, u_segs=28, mat_idx=0, axis="X"):
    """Revolve a 2D (radial_offset, axial_offset) closed loop around center along axis X (wheel axis)."""
    c = Vector(center)
    n_p = len(profile_pts)
    rings = []
    for iu in range(u_segs):
        ang = 2.0 * math.pi * iu / u_segs
        ca, sa = math.cos(ang), math.sin(ang)
        ring = []
        for r_off, x_off in profile_pts:
            rr = major_r + r_off
            if axis == "X":
                pt = Vector((c.x + x_off, c.y + rr * ca, c.z + rr * sa))
            else:
                pt = Vector((c.x + rr * ca, c.y + x_off, c.z + rr * sa))
            ring.append(bm.verts.new(pt))
        rings.append(ring)
    for iu in range(u_segs):
        inext = (iu + 1) % u_segs
        r0, r1 = rings[iu], rings[inext]
        for ip in range(n_p):
            ipn = (ip + 1) % n_p
            f = bm.faces.new((r0[ip], r1[ip], r1[ipn], r0[ipn]))
            f.material_index = mat_idx
            f.smooth = True


def add_wheel_assembly(
    bm,
    center,
    outer_r,
    tire_thick=0.024,
    tire_width=0.022,
    rim_depth=0.018,
    rim_width=0.015,
    n_spokes=14,
    hub_w=0.042,
    hub_r=0.016,
    mat_tire=0,
    mat_rim=1,
    mat_spoke=2,
    mat_hub=2,
    mat_cassette=None,
    mat_disc=None,
    u_segs=24,
    whitewall_mat=None,
):
    """Build detailed spoked bicycle wheel centered at `center` rotating around X.

    Outer tire radius strictly equals `outer_r` (+0.002 m tolerance) for ground contact!
    """
    c = Vector(center)
    r_mid = outer_r - tire_thick * 0.5
    # Tire cross-section (8-point smooth rounded oval)
    tire_prof = []
    n_t = 8
    for k in range(n_t):
        a = 2.0 * math.pi * k / n_t
        tire_prof.append((math.cos(a) * tire_thick * 0.52, math.sin(a) * tire_width * 0.55))
    add_torus_profile(bm, c, r_mid, tire_prof, u_segs=u_segs, mat_idx=mat_tire)

    # Optional whitewall / sidewall ring (for beach cruiser 15)
    if whitewall_mat is not None:
        r_ww = outer_r - tire_thick * 0.68
        ww_prof = [
            (tire_thick * 0.24, tire_width * 0.56),
            (-tire_thick * 0.24, tire_width * 0.52),
            (-tire_thick * 0.24, -tire_width * 0.52),
            (tire_thick * 0.24, -tire_width * 0.56),
        ]
        add_torus_profile(bm, c, r_ww, ww_prof, u_segs=u_segs, mat_idx=whitewall_mat)

    # Rim (4-point rectangular/trapezoid section, supports deep-V fixie rims!)
    r_rim_outer = outer_r - tire_thick * 0.92
    r_rim_inner = r_rim_outer - rim_depth
    rim_prof = [
        (r_rim_outer - r_rim_inner, rim_width * 0.5),
        (0.0, rim_width * 0.28),
        (0.0, -rim_width * 0.28),
        (r_rim_outer - r_rim_inner, -rim_width * 0.5),
    ]
    add_torus_profile(bm, c, r_rim_inner, rim_prof, u_segs=u_segs, mat_idx=mat_rim)

    # Hub body & flanges
    add_cylinder(bm, c + Vector((-hub_w * 0.55, 0, 0)), c + Vector((hub_w * 0.55, 0, 0)), hub_r * 0.62, segs=10, mat_idx=mat_hub)
    for sx in (-1, 1):
        p_fl = c + Vector((sx * hub_w * 0.36, 0, 0))
        add_cylinder(bm, p_fl - Vector((0.003, 0, 0)), p_fl + Vector((0.003, 0, 0)), hub_r * 1.15, segs=10, mat_idx=mat_hub)

    # Crossed 3D spokes (4-sided thin prisms -> low tris, visible from every angle!)
    r_spoke_end = r_rim_inner + 0.004
    for i in range(n_spokes):
        side = 1 if i % 2 == 0 else -1
        ang_rim = 2.0 * math.pi * i / n_spokes
        ang_hub = ang_rim + side * 0.28
        p_hub = c + Vector((side * hub_w * 0.36, hub_r * 0.9 * math.cos(ang_hub), hub_r * 0.9 * math.sin(ang_hub)))
        p_rim = c + Vector((0.0, r_spoke_end * math.cos(ang_rim), r_spoke_end * math.sin(ang_rim)))
        add_cylinder(bm, p_hub, p_rim, 0.0028, 0.0024, segs=4, mat_idx=mat_spoke, cap_ends=False)

    # Optional rear cassette sprockets on right (-X) side
    if mat_cassette is not None:
        for idx, (sr, sx) in enumerate([(0.048, -hub_w * 0.44), (0.036, -hub_w * 0.50), (0.025, -hub_w * 0.56)]):
            pc = c + Vector((sx, 0, 0))
            add_cylinder(bm, pc - Vector((0.002, 0, 0)), pc + Vector((0.002, 0, 0)), sr, segs=12, mat_idx=mat_cassette)

    # Optional disc brake rotor on left (+X) side
    if mat_disc is not None:
        pd = c + Vector((hub_w * 0.46, 0, 0))
        add_cylinder(bm, pd - Vector((0.002, 0, 0)), pd + Vector((0.002, 0, 0)), min(0.08, outer_r * 0.26), segs=12, mat_idx=mat_disc)


def add_fender(bm, center, radius, ang_start_deg, ang_end_deg, width=0.048, thick=0.006, segs=14, mat_idx=0, stays_to=None, stay_mat=0):
    """Build a curved mudguard arc around `center` (0 deg = +Z up, +90 deg = -Y front, -90 deg = +Y back)."""
    c = Vector(center)
    a0 = math.radians(ang_start_deg)
    a1 = math.radians(ang_end_deg)
    rings = []
    # Cross-section U-arch (4 outer + 4 inner points? keep 4-point curved ribbon for low tris!)
    prof = [(-width * 0.5, -thick), (-width * 0.22, 0.0), (width * 0.22, 0.0), (width * 0.5, -thick)]
    for i in range(segs + 1):
        a = a0 + (a1 - a0) * (i / segs)
        dir_r = Vector((0, -math.sin(a), math.cos(a)))
        ring_out = []
        ring_in = []
        for px, pr in prof:
            pt = c + dir_r * (radius + pr) + Vector((px, 0, 0))
            ring_out.append(bm.verts.new(pt))
            ring_in.append(bm.verts.new(pt - dir_r * 0.004))
        rings.append((ring_out, ring_in))

    for i in range(segs):
        ro0, ri0 = rings[i]
        ro1, ri1 = rings[i + 1]
        for k in range(len(prof) - 1):
            f = bm.faces.new((ro0[k], ro0[k + 1], ro1[k + 1], ro1[k]))
            f.material_index = mat_idx
            f.smooth = True
            f2 = bm.faces.new((ri0[k + 1], ri0[k], ri1[k], ri1[k + 1]))
            f2.material_index = mat_idx
            f2.smooth = True
        # Side edges
        for k in (0, len(prof) - 1):
            quad = (ro0[k], ri0[k], ri1[k], ro1[k]) if k == 0 else (ri0[k], ro0[k], ro1[k], ri1[k])
            fs = bm.faces.new(quad)
            fs.material_index = mat_idx

    if stays_to is not None:
        hub = Vector(stays_to)
        # Anchor stay near rear/lower end of fender
        a_stay = a0 + (a1 - a0) * 0.88 if abs(a1) > abs(a0) else a0 + (a1 - a0) * 0.12
        dir_s = Vector((0, -math.sin(a_stay), math.cos(a_stay)))
        for sx in (-1, 1):
            p_edge = c + dir_s * (radius - 0.002) + Vector((sx * width * 0.45, 0, 0))
            p_hub = hub + Vector((sx * 0.035, 0, 0))
            add_cylinder(bm, p_hub, p_edge, 0.0032, 0.0028, segs=4, mat_idx=stay_mat)


def add_saddle(bm, center, length=0.25, width=0.14, thick=0.045, mat_top=0, mat_rail=1, springs=False, bumper_mat=None):
    """Build sculpted bike saddle centered at `center` (facing -Y)."""
    c = Vector(center)
    # 5 longitudinal stations from nose (-Y) to tail (+Y)
    stations = [
        (-length * 0.48, width * 0.16, 0.002, thick * 0.45),
        (-length * 0.18, width * 0.24, -0.003, thick * 0.50),
        (0.08 * length,  width * 0.48, 0.000, thick * 0.62),
        (0.36 * length,  width * 0.50, 0.012, thick * 0.56),
        (0.50 * length,  width * 0.34, 0.018, thick * 0.36),
    ]
    rings = []
    n_c = 8
    for y_off, hw, z_off, hh in stations:
        ring = []
        for k in range(n_c):
            ang = 2.0 * math.pi * k / n_c
            x = math.cos(ang) * hw
            z = math.sin(ang) * hh
            if z > 0:
                z *= 0.65
            ring.append(bm.verts.new(c + Vector((x, y_off, z_off + z))))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        m = bumper_mat if (bumper_mat is not None and (i == 0 or i == len(rings) - 2)) else mat_top
        for k in range(n_c):
            kn = (k + 1) % n_c
            f = bm.faces.new((r0[k], r1[k], r1[kn], r0[kn]))
            f.material_index = m
            f.smooth = True
    f_nose = bm.faces.new(rings[0])
    f_nose.material_index = bumper_mat if bumper_mat is not None else mat_top
    f_tail = bm.faces.new(list(reversed(rings[-1])))
    f_tail.material_index = bumper_mat if bumper_mat is not None else mat_top

    # Under-saddle rails
    for sx in (-1, 1):
        add_tube(bm, [
            c + Vector((sx * width * 0.14, -length * 0.32, -thick * 0.55)),
            c + Vector((sx * width * 0.22, 0.0, -thick * 0.65)),
            c + Vector((sx * width * 0.24, length * 0.32, -thick * 0.45)),
        ], 0.004, segs=5, mat_idx=mat_rail)

    if springs:
        for sx in (-1, 1):
            sp_c = c + Vector((sx * width * 0.26, length * 0.30, -thick * 0.9))
            add_cylinder(bm, sp_c - Vector((0, 0, 0.025)), sp_c + Vector((0, 0, 0.025)), 0.015, segs=8, mat_idx=mat_rail)


def add_crank_assembly(
    bm,
    center,
    arm_len=0.17,
    pedal_x=0.15,
    ring_r=0.09,
    mat_ring=0,
    mat_arm=1,
    mat_pedal=2,
    spider_arms=5,
):
    """Build crankset + pedals matching exact ref OBJ phase (+X arm forward -Y, -X arm backward +Y)."""
    c = Vector(center)
    # Spindle
    add_cylinder(bm, c + Vector((-pedal_x * 0.72, 0, 0)), c + Vector((pedal_x * 0.72, 0, 0)), 0.013, segs=8, mat_idx=mat_arm)

    # Chainring on right (-X) side
    cx = c + Vector((-0.055, 0, 0))
    ring_prof = [(0.012, 0.003), (0.0, 0.003), (0.0, -0.003), (0.012, -0.003)]
    add_torus_profile(bm, cx, ring_r - 0.012, ring_prof, u_segs=18, mat_idx=mat_ring)
    # Spider spokes
    for i in range(spider_arms):
        a = 2.0 * math.pi * i / spider_arms
        p_out = cx + Vector((0, (ring_r - 0.008) * math.cos(a), (ring_r - 0.008) * math.sin(a)))
        add_cylinder(bm, cx, p_out, 0.009, 0.006, segs=4, mat_idx=mat_ring)

    # Two crank arms & pedals: +X forward (-Y), -X backward (+Y)
    for sx, y_dir in ((1, -1.0), (-1, 1.0)):
        arm_x = sx * (pedal_x - 0.055)
        p0 = c + Vector((arm_x, 0, 0))
        p1 = c + Vector((arm_x, y_dir * arm_len, 0))
        add_tube(bm, [p0, p1], [0.014, 0.010], segs=6, mat_idx=mat_arm)
        # Pedal spindle + cage body centered at +-pedal_x
        p_in = c + Vector((arm_x, y_dir * arm_len, 0))
        p_ped = c + Vector((sx * pedal_x, y_dir * arm_len, 0))
        add_cylinder(bm, p_in, p_ped, 0.006, segs=5, mat_idx=mat_arm)
        add_box(bm, p_ped, (0.088, 0.072, 0.022), mat_idx=mat_pedal)


def add_chain_loop(bm, crank_c, crank_r, rear_c, rear_r=0.036, x_off=-0.055, mat_idx=0):
    """Build upper and lower chain runs between chainring and rear sprocket."""
    p_f = Vector((crank_c.x + x_off, crank_c.y, crank_c.z))
    p_r = Vector((rear_c.x + x_off, rear_c.y, rear_c.z))
    add_tube(bm, [p_f + Vector((0, 0, crank_r - 0.004)), p_r + Vector((0, 0, rear_r))], 0.0045, segs=4, mat_idx=mat_idx)
    add_tube(bm, [p_f - Vector((0, 0, crank_r - 0.004)), p_r - Vector((0, 0, rear_r))], 0.0045, segs=4, mat_idx=mat_idx)


def add_stand_assembly(bm, pivot_b, mat_metal=0, mat_foot=1):
    """Build kickstand pivoted at `pivot_b` in deployed (DỰNG) pose reaching ground Z≈0.01."""
    p0 = Vector(pivot_b)
    p_foot = Vector((p0.x + 0.115, p0.y + 0.085, 0.016))
    add_box(bm, p0, (0.026, 0.028, 0.032), mat_idx=mat_metal)
    add_cylinder(bm, p0, p_foot, 0.009, 0.007, segs=6, mat_idx=mat_metal)
    add_box(bm, p_foot - Vector((0, 0, 0.004)), (0.028, 0.034, 0.016), mat_idx=mat_foot)


def add_lamp(bm, pos, radius=0.026, length=0.055, mat_body=0, mat_lens=1):
    p = Vector(pos)
    add_cylinder(bm, p + Vector((0, length * 0.5, 0)), p - Vector((0, length * 0.4, 0)), radius * 0.72, radius, segs=10, mat_idx=mat_body)
    add_ellipsoid(bm, p - Vector((0, length * 0.42, 0)), (radius * 0.92, length * 0.16, radius * 0.92), segs_u=10, segs_v=6, mat_idx=mat_lens)


def finalize_bmesh(bm, obj):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.validate(verbose=False)


def count_tris(objs):
    total = 0
    for o in objs:
        if o.type == "MESH":
            total += sum(len(p.vertices) - 2 for p in o.data.polygons)
    return total


def project_flow_to_part(obj, concepts, world_lo, world_hi, sharp=5.0, bg_tol=0.085, blend=1.0):
    """Project Flow orthographic views onto `obj` using full-bike world bbox, ignoring cream bg pixels."""
    concepts = c3d.norm_views(concepts)
    if not concepts:
        return
    c3d._compute_view_visibility(obj)
    lo = Vector(world_lo)
    ext = Vector((max(1e-4, world_hi[i] - world_lo[i]) for i in range(3)))

    # Measure background RGB in linear/sRGB space (as sampled by ShaderNodeTexImage sRGB->linear)
    bg_srgb = None
    crops = {}
    for k, p in concepts.items():
        crops[k] = c3d._crop_norm(p)
        if bg_srgb is None:
            arr = c3d.load_rgba(p)
            b = c3d.np.concatenate([arr[0, :, :3], arr[-1, :, :3], arr[:, 0, :3], arr[:, -1, :3]])
            bg_srgb = c3d.np.median(b, axis=0)
    bg_lin = srgb(tuple(float(x) for x in bg_srgb))

    orig_mats = list(obj.data.materials)
    for si, om in enumerate(orig_mats):
        fallback = (0.5, 0.5, 0.5, 1.0)
        if om and om.use_nodes and "Principled BSDF" in om.node_tree.nodes:
            fallback = tuple(om.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value)

        mat = bpy.data.materials.new(f"{obj.name}_flow_{si}")
        mat.use_nodes = True
        nt = mat.node_tree
        N, L = nt.nodes, nt.links
        N.clear()
        out = N.new("ShaderNodeOutputMaterial")
        bsdf = N.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Roughness"].default_value = 0.65
        bsdf.inputs["Metallic"].default_value = 0.04
        L.new(bsdf.outputs[0], out.inputs[0])

        geo = N.new("ShaderNodeNewGeometry")
        # Normalized position g in [0,1]^3 within full-bike world bbox
        sub = N.new("ShaderNodeVectorMath"); sub.operation = "SUBTRACT"
        sub.inputs[1].default_value = (lo.x, lo.y, lo.z)
        L.new(geo.outputs["Position"], sub.inputs[0])
        div = N.new("ShaderNodeVectorMath"); div.operation = "DIVIDE"
        div.inputs[1].default_value = (ext.x, ext.y, ext.z)
        L.new(sub.outputs[0], div.inputs[0])
        sep_g = N.new("ShaderNodeSeparateXYZ")
        L.new(div.outputs[0], sep_g.inputs[0])

        sep_n = N.new("ShaderNodeSeparateXYZ")
        L.new(geo.outputs["Normal"], sep_n.inputs[0])

        att0 = N.new("ShaderNodeAttribute"); att0.attribute_name = "c3d_vis_0"
        sep0 = N.new("ShaderNodeSeparateColor"); L.new(att0.outputs["Color"], sep0.inputs[0])
        att1 = N.new("ShaderNodeAttribute"); att1.attribute_name = "c3d_vis_1"
        sep1 = N.new("ShaderNodeSeparateColor"); L.new(att1.outputs["Color"], sep1.inputs[0])
        vis_socks = {
            "front": sep0.outputs[0], "back": sep0.outputs[1], "right": sep0.outputs[2],
            "left": sep1.outputs[0], "top": sep1.outputs[1], "bottom": sep1.outputs[2],
        }

        def mnode(op, a, b=None, c=None):
            m = N.new("ShaderNodeMath"); m.operation = op
            for i, x in enumerate((a, b, c)):
                if x is None:
                    continue
                if isinstance(x, (int, float)):
                    m.inputs[i].default_value = x
                else:
                    L.new(x, m.inputs[i])
            return m.outputs[0]

        acc_c, acc_w = None, None
        for view, v in c3d.VIEWS.items():
            src = view if view in concepts else (c3d.OPP[view] if c3d.OPP[view] in concepts else None)
            if src is None:
                continue
            spec = c3d.VIEWS[src]
            cr = crops[src]
            g_u = sep_g.outputs["xyz".index(spec["u"][0])]
            g_v = sep_g.outputs["xyz".index(spec["v"][0])]
            u = mnode("MULTIPLY_ADD", g_u, -cr["du"] if spec["u"][1] else cr["du"], cr["u0"] + (cr["du"] if spec["u"][1] else 0))
            vv = mnode("MULTIPLY_ADD", g_v, -cr["dv"] if spec["v"][1] else cr["dv"], cr["v0"] + (cr["dv"] if spec["v"][1] else 0))
            comb = N.new("ShaderNodeCombineXYZ")
            L.new(u, comb.inputs[0]); L.new(vv, comb.inputs[1])
            tex = N.new("ShaderNodeTexImage")
            tex.image = bpy.data.images.load(concepts[src], check_existing=True)
            tex.extension = "CLIP"
            L.new(comb.outputs[0], tex.inputs[0])

            # Reject cream background samples (distance in linear space)
            dist = N.new("ShaderNodeVectorMath"); dist.operation = "DISTANCE"
            dist.inputs[1].default_value = bg_lin
            L.new(tex.outputs["Color"], dist.inputs[0])
            fg_mask = mnode("GREATER_THAN", dist.outputs["Value"], bg_tol)

            ax, sg = v["n"]
            nd = mnode("MULTIPLY", sep_n.outputs["xyz".index(ax)], float(sg))
            nw = mnode("POWER", mnode("MAXIMUM", nd, 0.0), sharp)
            if src == view and view in vis_socks:
                nw = mnode("MULTIPLY", nw, vis_socks[view])
            w = mnode("MULTIPLY", nw, fg_mask)

            sc_ = N.new("ShaderNodeVectorMath"); sc_.operation = "SCALE"
            L.new(tex.outputs["Color"], sc_.inputs[0]); L.new(w, sc_.inputs["Scale"])
            if acc_c is None:
                acc_c, acc_w = sc_.outputs[0], w
            else:
                ad = N.new("ShaderNodeVectorMath"); ad.operation = "ADD"
                L.new(acc_c, ad.inputs[0]); L.new(sc_.outputs[0], ad.inputs[1])
                acc_c, acc_w = ad.outputs[0], mnode("ADD", acc_w, w)

        # Fallback to slot's original Base Color when acc_w is ~0 (grazing/occluded/bg)
        safe_w = mnode("MAXIMUM", acc_w, 1e-4)
        inv = mnode("DIVIDE", 1.0, safe_w)
        proj_col = N.new("ShaderNodeVectorMath"); proj_col.operation = "SCALE"
        L.new(acc_c, proj_col.inputs[0]); L.new(inv, proj_col.inputs["Scale"])

        has_hit = mnode("GREATER_THAN", acc_w, 1e-3)
        mix_fac = mnode("MULTIPLY", has_hit, blend)
        mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"
        mix.inputs["A"].default_value = fallback
        L.new(mix_fac, mix.inputs["Factor"])
        L.new(proj_col.outputs[0], mix.inputs["B"])
        L.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
        obj.data.materials[si] = mat


def bake_single_atlas(objs, atlas_path, tex_size=1024, mat_name="bike_atlas_mat"):
    """Bake multi-material parts onto ONE shared 1024x1024 UV atlas image & assign 1 material across all parts."""
    sc = bpy.context.scene
    c3d.gpu(sc, samples=16)

    os.makedirs(os.path.dirname(atlas_path), exist_ok=True)
    # Create shared UV map & pack islands across all parts simultaneously in Multi-Object Edit Mode
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
        me = o.data
        uv = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap")
        me.uv_layers.active = uv
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.008)
    bpy.ops.object.mode_set(mode="OBJECT")

    iname = os.path.splitext(os.path.basename(atlas_path))[0]
    if iname in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[iname])
    img = bpy.data.images.new(iname, tex_size, tex_size, alpha=False)

    # Temporarily add target image node to every used material so Blender bakes all materials onto `img`
    created_nodes = []
    for o in objs:
        for m in o.data.materials:
            if m and m.use_nodes:
                nt = m.node_tree
                if not any(n.type == "TEX_IMAGE" and n.image == img for n in nt.nodes):
                    tn = nt.nodes.new("ShaderNodeTexImage")
                    tn.image = img
                    nt.nodes.active = tn
                    created_nodes.append((nt, tn))

    sc.render.bake.margin = 6
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_clear=True)
    img.filepath_raw = os.path.abspath(atlas_path)
    img.file_format = "PNG"
    img.save()

    # Single shared material for all bike parts (1 material per bike)
    shared = bpy.data.materials.new(mat_name)
    shared.use_nodes = True
    nt = shared.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.65
    bsdf.inputs["Metallic"].default_value = 0.04
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    uvn = nt.nodes.new("ShaderNodeUVMap")
    uvn.uv_map = "UVMap"
    nt.links.new(uvn.outputs[0], tex.inputs[0])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

    for o in objs:
        o.data.materials.clear()
        o.data.materials.append(shared)
    return atlas_path


def export_bike_glb(objs, glb_path):
    os.makedirs(os.path.dirname(glb_path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(
        filepath=os.path.abspath(glb_path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_materials="EXPORT",
        export_image_format="JPEG",
        export_image_quality=88,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
    )


def render_evidence_views(objs, out_dir, bike_id):
    """Render Cycles GPU right-side (bike's right = -X) and 3/4 views for visual comparison against concept."""
    os.makedirs(out_dir, exist_ok=True)
    sc = bpy.context.scene
    c3d.gpu(sc, samples=32)

    # Cream background matching concept sheets (#f2e4c6)
    w = bpy.data.worlds.get("bike_bg") or bpy.data.worlds.new("bike_bg")
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.94, 0.88, 0.74, 1.0)
    bg.inputs[1].default_value = 1.0
    sc.world = w
    sc.render.film_transparent = False
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"

    # Key sun light for crisp 3D depth
    sun_d = bpy.data.lights.new("sun", type="SUN")
    sun_d.energy = 2.8
    sun = bpy.data.objects.new("sun", sun_d)
    sun.rotation_euler = (math.radians(48), math.radians(20), math.radians(-130))
    sc.collection.objects.link(sun)

    lo, hi = c3d.world_bbox(objs)
    center = Vector(((lo[0] + hi[0]) * 0.5, (lo[1] + hi[1]) * 0.5, (lo[2] + hi[2]) * 0.5))
    span = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2])

    cam_d = bpy.data.cameras.new("ev_cam")
    cam = bpy.data.objects.new("ev_cam", cam_d)
    sc.collection.objects.link(cam)
    sc.camera = cam

    def aim(cam_pos, ortho=False):
        cam.location = cam_pos
        direction = center - Vector(cam_pos)
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        cam_d.type = "ORTHO" if ortho else "PERSP"
        if ortho:
            horiz = max(hi[1] - lo[1], hi[0] - lo[0])
            vert = hi[2] - lo[2]
            cam_d.ortho_scale = max(horiz, vert * (900.0 / 650.0)) * 1.22
        else:
            cam_d.lens = 42
            cam.location = center + (Vector(cam_pos) - center) * 1.18

    sc.render.resolution_x = 900
    sc.render.resolution_y = 650

    # Side view (-X looking toward +X: bike faces right)
    aim((center.x - span * 2.5, center.y, center.z), ortho=True)
    p_side = os.path.join(out_dir, f"{bike_id:02d}-side.png")
    sc.render.filepath = p_side
    bpy.ops.render.render(write_still=True)

    # 3/4 view (front-right: -X, -Y, +Z)
    aim((center.x - span * 1.45, center.y - span * 1.45, center.z + span * 0.55), ortho=False)
    p_34 = os.path.join(out_dir, f"{bike_id:02d}-34.png")
    sc.render.filepath = p_34
    bpy.ops.render.render(write_still=True)
    return p_side, p_34


def verify_bike(objs, bike_id, glb_path):
    anc = load_anchor(bike_id)
    by_name = {o.name: o for o in objs}
    tris = count_tris(objs)
    kb = os.path.getsize(glb_path) / 1024.0
    errs = []

    if tris > 5000:
        errs.append(f"tris={tris} > 5000")
    if kb > 300:
        errs.append(f"glb={kb:.1f}KB > 300KB")

    for wspec in anc["banh"]:
        wn = wspec["node"]
        if wn not in by_name:
            errs.append(f"missing {wn}")
            continue
        lo, hi = c3d.world_bbox([by_name[wn]])
        wc = Vector(((lo[0] + hi[0]) * 0.5, (lo[1] + hi[1]) * 0.5, (lo[2] + hi[2]) * 0.5))
        want = g2b(wspec["tam"])
        d_c = (wc - want).length
        ry = (hi[1] - lo[1]) * 0.5
        rz = (hi[2] - lo[2]) * 0.5
        dr = max(abs(ry - wspec["r"]), abs(rz - wspec["r"]))
        if d_c > 0.01:
            errs.append(f"{wn} center err={d_c:.4f}m")
        if dr > 0.012:
            errs.append(f"{wn} radius err={dr:.4f}m (got {ry:.3f}/{rz:.3f} vs {wspec['r']:.3f})")

    if anc["truc_lai"] is not None and "steer" not in by_name:
        errs.append("missing steer")
    if anc["chan_chong"] is not None and "stand" not in by_name:
        errs.append("missing stand")
    if "crank" not in by_name:
        errs.append("missing crank")
    if "frame" not in by_name:
        errs.append("missing frame")

    print(f"[BIKE {bike_id:02d}] parts={list(by_name)} tris={tris} glb={kb:.1f}KB errs={errs}")
    if errs:
        raise RuntimeError(f"Bike {bike_id:02d} failed verification: {errs}")
    return dict(bike=bike_id, parts=list(by_name), tris=tris, kb=round(kb, 1))
