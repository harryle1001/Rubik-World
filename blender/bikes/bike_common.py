"""Shared Blender 5.3 procedural bike geometry + anchor validation + concept3d texture/export helpers."""
import os
import sys
import json
import math
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

CONCEPT3D_DIR = r"E:\CLAUDE CODE\concept3d"
if CONCEPT3D_DIR not in sys.path:
    sys.path.insert(0, CONCEPT3D_DIR)
import c3d  # noqa: E402

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ANCHORS_PATH = os.path.join(REPO_ROOT, "docs", "bike-anchors", "anchors.json")
REF_DIR = os.path.join(REPO_ROOT, "docs", "bike-anchors")
OUT_GLB_DIR = os.path.join(REPO_ROOT, "client", "assets", "models", "bikes")


def load_anchors(bike_id: str):
    key = f"{int(bike_id):02d}"
    with open(ANCHORS_PATH, encoding="utf8") as f:
        return json.load(f)[key]


def to_bl(p):
    """Convert Three.js (X, Y-up, +Z-forward) -> Blender (X, -Z, Y-up)."""
    return Vector((float(p[0]), -float(p[2]), float(p[1])))


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def new_mesh_obj(name: str, bm: bmesh.types.BMesh):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    return obj


def _ring_verts(bm, center: Vector, axis_z: Vector, axis_x: Vector, axis_y: Vector, r: float, seg: int):
    verts = []
    for i in range(seg):
        a = 2.0 * math.pi * i / seg
        pt = center + (axis_x * math.cos(a) + axis_y * math.sin(a)) * r
        verts.append(bm.verts.new(pt))
    return verts


def _frame_for_dir(d: Vector):
    dz = d.normalized()
    ref = Vector((1.0, 0.0, 0.0)) if abs(dz.x) < 0.85 else Vector((0.0, 1.0, 0.0))
    dx = ref.cross(dz).normalized()
    dy = dz.cross(dx).normalized()
    return dx, dy, dz


def add_tube(bm, p0, p1, r0: float, r1: float = None, seg: int = 8, cap: bool = True):
    p0, p1 = Vector(p0), Vector(p1)
    r1 = r0 if r1 is None else r1
    d = p1 - p0
    if d.length < 1e-6:
        return
    dx, dy, dz = _frame_for_dir(d)
    v0 = _ring_verts(bm, p0, dz, dx, dy, r0, seg)
    v1 = _ring_verts(bm, p1, dz, dx, dy, r1, seg)
    for i in range(seg):
        j = (i + 1) % seg
        bm.faces.new((v0[i], v0[j], v1[j], v1[i]))
    if cap:
        bm.faces.new(list(reversed(v0)))
        bm.faces.new(v1)


def _catmull_rom(pts, steps_per_seg=6):
    pts = [Vector(p) for p in pts]
    if len(pts) < 2:
        return pts
    if len(pts) == 2:
        return [pts[0].lerp(pts[1], t / steps_per_seg) for t in range(steps_per_seg + 1)]
    ext = [pts[0] + (pts[0] - pts[1])] + pts + [pts[-1] + (pts[-1] - pts[-2])]
    out = []
    for i in range(1, len(ext) - 2):
        p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
        n = steps_per_seg if i == len(ext) - 3 else steps_per_seg
        for s in range(n + (1 if i == len(ext) - 3 else 0)):
            t = s / steps_per_seg
            t2, t3 = t * t, t * t * t
            pt = 0.5 * (
                (2.0 * p1)
                + (-p0 + p2) * t
                + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
                + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
            )
            out.append(pt)
    return out


def add_spline_tube(bm, pts, r: float, steps_per_seg: int = 5, seg: int = 8, cap: bool = True, smooth: bool = True):
    pts = _catmull_rom(pts, steps_per_seg) if smooth and len(pts) >= 3 else [Vector(p) for p in pts]
    if len(pts) < 2:
        return
    rings = []
    prev_dx = None
    for idx, p in enumerate(pts):
        if idx == 0:
            dz = (pts[1] - pts[0]).normalized()
        elif idx == len(pts) - 1:
            dz = (pts[-1] - pts[-2]).normalized()
        else:
            t1 = (pts[idx] - pts[idx - 1]).normalized()
            t2 = (pts[idx + 1] - pts[idx]).normalized()
            dz = (t1 + t2).normalized() if (t1 + t2).length > 1e-4 else t1
        if prev_dx is None:
            dx, dy, _ = _frame_for_dir(dz)
        else:
            dx = (prev_dx - dz * prev_dx.dot(dz))
            if dx.length < 1e-4:
                dx, dy, _ = _frame_for_dir(dz)
            else:
                dx.normalize()
                dy = dz.cross(dx).normalized()
        prev_dx = dx
        rings.append(_ring_verts(bm, p, dz, dx, dy, r, seg))
    for k in range(len(rings) - 1):
        a, b = rings[k], rings[k + 1]
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if cap:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])


def add_box(bm, center, size, euler=(0.0, 0.0, 0.0)):
    sx, sy, sz = size
    mat = Matrix.Translation(Vector(center)) @ Euler(euler, "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((sx, sy, sz, 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=mat)


def add_disc(bm, center, radius: float, width: float, axis: str = "X", seg: int = 16):
    rot = Matrix.Identity(4)
    if axis == "X":
        rot = Matrix.Rotation(math.pi / 2, 4, "Y")
    elif axis == "Y":
        rot = Matrix.Rotation(math.pi / 2, 4, "X")
    mat = Matrix.Translation(Vector(center)) @ rot
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=seg,
        radius1=radius,
        radius2=radius,
        depth=width,
        matrix=mat,
    )


def add_torus_yz(bm, center, major_r: float, minor_r: float, seg_maj: int = 24, seg_min: int = 6,
                 sx: float = 1.0, arc_start: float = 0.0, arc_span: float = 2.0 * math.pi, cap: bool = False):
    c = Vector(center)
    closed = abs(arc_span - 2.0 * math.pi) < 1e-4
    n_rings = seg_maj if closed else seg_maj + 1
    rings = []
    for i in range(n_rings):
        a = arc_start + arc_span * (i / seg_maj)
        ca, sa = math.cos(a), math.sin(a)
        rc = c + Vector((0.0, sa * major_r, ca * major_r))
        rad_dir = Vector((0.0, sa, ca))
        ring = []
        for j in range(seg_min):
            b = 2.0 * math.pi * j / seg_min
            off = Vector((math.sin(b) * minor_r * sx, 0.0, 0.0)) + rad_dir * (math.cos(b) * minor_r)
            ring.append(bm.verts.new(rc + off))
        rings.append(ring)
    for k in range(len(rings) - (0 if closed else 1)):
        a = rings[k]
        b = rings[(k + 1) % len(rings)]
        for j in range(seg_min):
            jn = (j + 1) % seg_min
            bm.faces.new((a[j], b[j], b[jn], a[jn]))
    if cap and not closed:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])


def add_wheel_geom(bm, center, r_outer: float, tire_r: float = 0.036, rim_r_thick: float = 0.015,
                   seg_maj: int = 22, seg_min: int = 6, n_spokes: int = 16, spoke_r: float = 0.004,
                   kind: str = "spoke", knobby: int = 0, disc_brake: bool = False,
                   cassette: bool = False, pegs: bool = False, direct_drive: bool = False):
    """Build a detailed wheel centered at `center` (YZ plane, axle along X). Total outer radius = r_outer."""
    c = Vector(center)
    R_center = r_outer - tire_r
    R_rim = R_center - tire_r * 0.68
    hub_w = 0.088

    # Tire torus
    add_torus_yz(bm, c, R_center, tire_r, seg_maj=seg_maj, seg_min=seg_min, sx=1.05)

    # Knobby tread lugs
    if knobby > 0:
        for i in range(knobby):
            a = 2.0 * math.pi * i / knobby
            sa, ca = math.sin(a), math.cos(a)
            pos = c + Vector((0.0, sa * (r_outer - 0.003), ca * (r_outer - 0.003)))
            add_box(bm, pos, (tire_r * 1.9, 0.022, 0.016), euler=(-a, 0.0, 0.0))

    # Rim
    add_torus_yz(bm, c, R_rim, rim_r_thick, seg_maj=seg_maj, seg_min=4, sx=1.15)

    # Hub barrel + flanges
    add_disc(bm, c, 0.026, hub_w, axis="X", seg=8)
    for s in (-1, 1):
        add_disc(bm, c + Vector((s * hub_w * 0.44, 0.0, 0.0)), 0.040, 0.008, axis="X", seg=8)

    if kind == "mag":
        for i in range(5):
            a = 2.0 * math.pi * i / 5
            sa, ca = math.sin(a), math.cos(a)
            p_end = c + Vector((0.0, sa * R_rim, ca * R_rim))
            add_tube(bm, c, p_end, 0.017, 0.013, seg=4, cap=False)
    else:
        for i in range(n_spokes):
            a = 2.0 * math.pi * i / n_spokes
            side = 1 if (i % 2 == 0) else -1
            a0 = a + side * 0.24
            p0 = c + Vector((side * hub_w * 0.44, math.sin(a0) * 0.036, math.cos(a0) * 0.036))
            p1 = c + Vector((0.0, math.sin(a) * R_rim, math.cos(a) * R_rim))
            add_tube(bm, p0, p1, spoke_r, spoke_r, seg=3, cap=False)

    if disc_brake:
        # Left side (+X) rotor
        add_disc(bm, c + Vector((0.050, 0.0, 0.0)), min(0.11, r_outer * 0.34), 0.006, axis="X", seg=12)

    if cassette:
        # Right side (-X) multi-speed cassette cluster
        for idx, (rr, dx) in enumerate(((0.068, -0.050), (0.052, -0.058), (0.038, -0.066))):
            add_disc(bm, c + Vector((dx, 0.0, 0.0)), rr, 0.006, axis="X", seg=10)

    if pegs:
        for s in (-1, 1):
            add_disc(bm, c + Vector((s * 0.105, 0.0, 0.0)), 0.024, 0.11, axis="X", seg=8)


def add_fender_arc(bm, center, r_fend: float, width: float, a_start: float, a_end: float,
                   seg: int = 12, stays: bool = True, axle=None, stay_x: float = 0.055):
    """Curved mudguard arc in YZ plane around `center`. Angle 0 = +Z (top), + = +Y (rear), - = -Y (front)."""
    c = Vector(center)
    rings = []
    half_w = width * 0.5
    thick = 0.012
    for i in range(seg + 1):
        a = a_start + (a_end - a_start) * (i / seg)
        sa, ca = math.sin(a), math.cos(a)
        n = Vector((0.0, sa, ca))
        p_out = c + n * (r_fend + thick * 0.5)
        p_in = c + n * (r_fend - thick * 0.5)
        v0 = bm.verts.new(p_out + Vector((-half_w, 0.0, 0.0)))
        v1 = bm.verts.new(p_out + Vector((half_w, 0.0, 0.0)))
        v2 = bm.verts.new(p_in + Vector((half_w, 0.0, 0.0)))
        v3 = bm.verts.new(p_in + Vector((-half_w, 0.0, 0.0)))
        rings.append((v0, v1, v2, v3))
    for k in range(seg):
        a, b = rings[k], rings[k + 1]
        for j in range(4):
            jn = (j + 1) % 4
            bm.faces.new((a[j], a[jn], b[jn], b[j]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

    if stays and axle is not None:
        ax = Vector(axle)
        a_mid = a_start + (a_end - a_start) * 0.85
        target = c + Vector((0.0, math.sin(a_mid) * r_fend, math.cos(a_mid) * r_fend))
        for s in (-1, 1):
            add_tube(bm, ax + Vector((s * stay_x, 0.0, 0.0)), target + Vector((s * half_w * 0.9, 0.0, 0.0)), 0.0045, 0.0045, seg=4)


def add_saddle(bm, pos, style: str = "sport", sprung: bool = False):
    p = Vector(pos)
    if style == "sport":
        add_box(bm, p + Vector((0.0, 0.05, 0.0)), (0.125, 0.12, 0.032), euler=(0.06, 0.0, 0.0))
        add_box(bm, p + Vector((0.0, -0.06, -0.004)), (0.068, 0.13, 0.028), euler=(0.04, 0.0, 0.0))
    elif style == "cruiser":
        add_box(bm, p + Vector((0.0, 0.04, 0.0)), (0.18, 0.15, 0.044))
        add_box(bm, p + Vector((0.0, -0.07, 0.0)), (0.085, 0.11, 0.036))
    if sprung:
        for s in (-1, 1):
            add_tube(bm, p + Vector((s * 0.045, 0.07, -0.045)), p + Vector((s * 0.045, 0.07, -0.005)), 0.013, 0.013, seg=6)


def add_crankset(bm, center, r_ring: float = 0.095, arm_len: float = 0.165, arm_x: float = 0.075,
                 pedal_w: float = 0.095, angle: float = 0.0):
    """Add chainring (-X right side) + left/right crank arms + pedals centered at `center`."""
    c = Vector(center)
    # Chainring + inner spider
    add_disc(bm, c + Vector((-0.058, 0.0, 0.0)), r_ring, 0.012, axis="X", seg=14)
    add_disc(bm, c, 0.026, arm_x * 2.0, axis="X", seg=8)
    for side, ang in ((1, angle), (-1, angle + math.pi)):
        dx = side * arm_x
        p_hub = c + Vector((dx, 0.0, 0.0))
        # In Three.js crank has pedals at (+0.15, 0, +0.17) and (-0.15, 0, -0.17) -> Blender (+0.15, -0.17, 0) and (-0.15, +0.17, 0)
        dy = -math.cos(ang) * arm_len
        dz = math.sin(ang) * arm_len
        p_end = c + Vector((dx, dy, dz))
        add_tube(bm, p_hub, p_end, 0.016, 0.013, seg=6)
        px = side * (arm_x + pedal_w * 0.68)
        add_tube(bm, p_end, c + Vector((px, dy, dz)), 0.008, 0.008, seg=4)
        add_box(bm, c + Vector((px, dy, dz)), (pedal_w, 0.082, 0.024))


def add_chain(bm, c_front, r_front: float, c_rear, r_rear: float, xs: float = -0.060):
    cf, cr = Vector(c_front), Vector(c_rear)
    for k in (1, -1):
        add_tube(bm, (xs, cf.y, cf.z + k * r_front), (xs, cr.y, cr.z + k * r_rear), 0.0055, 0.0055, seg=4)


def add_kickstand(bm, anchor_bl, foot_y_off=0.08, foot_x_off=0.10):
    a = Vector(anchor_bl)
    foot = Vector((a.x + foot_x_off, a.y + foot_y_off, 0.014))
    add_tube(bm, a, foot, 0.012, 0.009, seg=6)
    add_box(bm, foot, (0.042, 0.052, 0.020))


def verify_anchors(bike_id: str, objs_by_name: dict):
    anc = load_anchors(bike_id)
    errs = []
    # Check wheel centers & radii
    for b in anc["banh"]:
        nm = b["node"]
        obj = objs_by_name.get(nm)
        if not obj:
            errs.append(f"missing {nm}")
            continue
        lo, hi = c3d.world_bbox([obj])
        ctr = (lo + hi) / 2.0
        want = to_bl(b["tam"])
        d_ctr = float((Vector(ctr) - want).length)
        r_meas = max(hi[1] - lo[1], hi[2] - lo[2]) / 2.0
        d_r = abs(r_meas - b["r"])
        if d_ctr > 0.015:
            errs.append(f"{nm} center delta {d_ctr:.4f}m")
        if d_r > 0.015:
            errs.append(f"{nm} radius {r_meas:.4f} vs {b['r']:.4f}")
    # Check crank center
    if "crank" in objs_by_name:
        lo, hi = c3d.world_bbox([objs_by_name["crank"]])
        ctr = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2))
        want = to_bl(anc["dui_dia"])
        d = float((ctr - want).length)
        if d > 0.025:
            errs.append(f"crank center delta {d:.4f}m")
    return errs


def count_tris(objs):
    tot = 0
    for o in objs:
        for p in o.data.polygons:
            tot += max(1, len(p.vertices) - 2)
    return tot


def project_and_bake_multi(objs, concepts: dict, tex_path: str, size: int = 1024, samples: int = 16):
    """Project Flow concept views onto all bike parts cleanly and bake into 1 shared 1024px UV atlas."""
    sc = bpy.context.scene
    gpu_name = c3d.gpu(sc, samples)

    # First, create unified UV layout across a temporary combined mesh OR pack UV islands across all parts!
    # Easiest clean way with 1 shared material + 1 shared 1024px atlas:
    # 1) Create a temporary merged copy to project & smart-UV-pack? No! Each part keeps its own object + UV layer,
    #    we select ALL bike parts together in Edit Mode (Blender 4/5 multi-object edit!) and run uv.smart_project!
    #    Wait: smart_project across all selected objects packs all islands into [0,1]x[0,1] without overlap!
    # 2) For Generated coordinates used by c3d.project_texture: c3d uses Texture Coordinate -> Generated (per-object bbox!).
    #    So we project using WORLD bbox (Geometry -> Position mapped to global world bbox) instead of per-object Generated!
    lo, hi = c3d.world_bbox(objs)
    ext = hi - lo

    concepts = c3d.norm_views(concepts)
    # Build BVH occlusion on combined geometry for accurate occlusion across parts
    all_verts = []
    all_polys = []
    vert_offset = 0
    for o in objs:
        mw = o.matrix_world
        for v in o.data.vertices:
            all_verts.append(mw @ v.co)
        for p in o.data.polygons:
            all_polys.append(tuple(vi + vert_offset for vi in p.vertices))
        vert_offset += len(o.data.vertices)

    from mathutils.bvhtree import BVHTree
    bvh = BVHTree.FromPolygons(all_verts, all_polys)
    eps = max(1e-3, float((Vector(hi) - Vector(lo)).length) * 1e-4)
    dirs = [Vector(c3d.VIEWS[v]["axis"]) for v in c3d.VIEW_ORDER]

    for o in objs:
        me = o.data
        mw = o.matrix_world
        nmat = mw.to_3x3().inverted_safe().transposed()
        verts_w = [mw @ v.co for v in me.vertices]
        for aname in ("c3d_vis_0", "c3d_vis_1"):
            if aname in me.color_attributes:
                me.color_attributes.remove(me.color_attributes[aname])
        a0 = me.color_attributes.new("c3d_vis_0", "FLOAT_COLOR", "CORNER")
        a1 = me.color_attributes.new("c3d_vis_1", "FLOAT_COLOR", "CORNER")
        n_loops = len(me.loops)
        import numpy as np
        buf0 = np.ones((n_loops, 4), np.float32)
        buf1 = np.ones((n_loops, 4), np.float32)
        for poly in me.polygons:
            nw = (nmat @ poly.normal).normalized()
            fc = mw @ poly.center
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index
                pt = verts_w[vi].lerp(fc, 0.12) + nw * eps
                vis = []
                for d in dirs:
                    if nw.dot(d) <= 1e-4:
                        vis.append(0.0)
                        continue
                    _, _, hit_idx, hit_dist = bvh.ray_cast(pt, d)
                    if hit_idx is not None and hit_dist > eps * 1.5:
                        vis.append(0.0)
                    else:
                        vis.append(1.0)
                buf0[li, 0], buf0[li, 1], buf0[li, 2] = vis[0], vis[1], vis[2]
                buf1[li, 0], buf1[li, 1], buf1[li, 2] = vis[3], vis[4], vis[5]
        a0.data.foreach_set("color", buf0.ravel())
        a1.data.foreach_set("color", buf1.ravel())

    # Projection shader using World Position normalized to whole-bike bbox [lo, hi]
    mat = bpy.data.materials.new("c3d_bike_proj")
    mat.use_nodes = True
    nt = mat.node_tree
    N, L = nt.nodes, nt.links
    N.clear()
    out = N.new("ShaderNodeOutputMaterial")
    bsdf = N.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.72
    L.new(bsdf.outputs[0], out.inputs[0])

    geo = N.new("ShaderNodeNewGeometry")
    sub = N.new("ShaderNodeVectorMath")
    sub.operation = "SUBTRACT"
    sub.inputs[1].default_value = tuple(float(x) for x in lo)
    L.new(geo.outputs["Position"], sub.inputs[0])
    div = N.new("ShaderNodeVectorMath")
    div.operation = "DIVIDE"
    div.inputs[1].default_value = tuple(max(1e-4, float(x)) for x in ext)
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
        m = N.new("ShaderNodeMath")
        m.operation = op
        for i, x in enumerate((a, b, c)):
            if x is None:
                continue
            if isinstance(x, (int, float)):
                m.inputs[i].default_value = x
            else:
                L.new(x, m.inputs[i])
        return m.outputs[0]

    crops, acc_c, acc_w = {}, None, None
    dilated_paths = {}
    import numpy as np
    from collections import deque
    for src, p in concepts.items():
        arr = c3d.load_rgba(p)
        mask = c3d.concept_mask(arr)
        rgb = arr[..., :3].copy()
        H, W = mask.shape
        filled = mask.copy()
        # Full Voronoi BFS from all foreground pixels so 0 background pixels remain
        q = deque()
        ys_fg, xs_fg = np.nonzero(mask)
        if len(xs_fg) > 0:
            # Seed only boundary foreground pixels (adjacent to at least 1 bg pixel)
            pad_m = np.pad(mask, 1, constant_values=True)
            is_bnd = mask & (~(pad_m[:-2, 1:-1] & pad_m[2:, 1:-1] & pad_m[1:-1, :-2] & pad_m[1:-1, 2:]))
            by, bx = np.nonzero(is_bnd)
            for y, x in zip(by.tolist(), bx.tolist()):
                q.append((y, x))
            while q:
                y, x = q.popleft()
                c_val = rgb[y, x]
                for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                    if 0 <= ny < H and 0 <= nx < W and not filled[ny, nx]:
                        filled[ny, nx] = True
                        rgb[ny, nx] = c_val
                        q.append((ny, nx))
        dp = os.path.join(bpy.app.tempdir, f"proj_{src}_{os.path.basename(p)}.png")
        c3d.save_rgba(rgb, dp)
        dilated_paths[src] = dp
    sharp = 4.0
    for view, v in c3d.VIEWS.items():
        src = view if view in concepts else (c3d.OPP[view] if c3d.OPP[view] in concepts else None)
        if src is None:
            continue
        spec = c3d.VIEWS[src]
        cr = crops.setdefault(src, c3d._crop_norm(concepts[src]))
        g_u = sep_g.outputs["xyz".index(spec["u"][0])]
        g_v = sep_g.outputs["xyz".index(spec["v"][0])]
        u = mnode("MULTIPLY_ADD", g_u, -cr["du"] if spec["u"][1] else cr["du"], cr["u0"] + (cr["du"] if spec["u"][1] else 0))
        vv = mnode("MULTIPLY_ADD", g_v, -cr["dv"] if spec["v"][1] else cr["dv"], cr["v0"] + (cr["dv"] if spec["v"][1] else 0))
        comb = N.new("ShaderNodeCombineXYZ")
        L.new(u, comb.inputs[0])
        L.new(vv, comb.inputs[1])
        tex = N.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(dilated_paths[src], check_existing=True)
        tex.extension = "EXTEND"
        L.new(comb.outputs[0], tex.inputs[0])
        ax, sg = v["n"]
        nd = mnode("MULTIPLY", sep_n.outputs["xyz".index(ax)], float(sg))
        nw = mnode("POWER", mnode("MAXIMUM", nd, 0.0), sharp)
        if src == view and view in vis_socks:
            nw = mnode("MULTIPLY", nw, vis_socks[view])
        w = mnode("ADD", nw, 1e-4)
        sc_ = N.new("ShaderNodeVectorMath")
        sc_.operation = "SCALE"
        L.new(tex.outputs["Color"], sc_.inputs[0])
        L.new(w, sc_.inputs["Scale"])
        if acc_c is None:
            acc_c, acc_w = sc_.outputs[0], w
        else:
            ad = N.new("ShaderNodeVectorMath")
            ad.operation = "ADD"
            L.new(acc_c, ad.inputs[0])
            L.new(sc_.outputs[0], ad.inputs[1])
            acc_c, acc_w = ad.outputs[0], mnode("ADD", acc_w, w)

    inv = mnode("DIVIDE", 1.0, acc_w)
    fin = N.new("ShaderNodeVectorMath")
    fin.operation = "SCALE"
    L.new(acc_c, fin.inputs[0])
    L.new(inv, fin.inputs["Scale"])
    L.new(fin.outputs[0], bsdf.inputs["Base Color"])

    # Assign projection material & create packed shared UV atlas across all bike parts
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.data.materials.clear()
        o.data.materials.append(mat)
        uv = o.data.uv_layers.get("c3d_bake") or o.data.uv_layers.new(name="c3d_bake")
        o.data.uv_layers.active = uv
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004)
    bpy.ops.object.mode_set(mode="OBJECT")

    iname = os.path.splitext(os.path.basename(tex_path))[0]
    img = bpy.data.images.new(iname, size, size, alpha=False)
    tn = N.new("ShaderNodeTexImage")
    tn.image = img
    N.active = tn
    sc.render.bake.margin = 6
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_clear=True)
    os.makedirs(os.path.dirname(os.path.abspath(tex_path)), exist_ok=True)
    img.filepath_raw = os.path.abspath(tex_path)
    img.file_format = "PNG"
    img.save()

    # Replace with 1 shared clean Principled material using baked atlas
    m2 = bpy.data.materials.new("bike_mat")
    m2.use_nodes = True
    nt2 = m2.node_tree
    b2 = nt2.nodes.get("Principled BSDF")
    b2.inputs["Roughness"].default_value = 0.72
    t2 = nt2.nodes.new("ShaderNodeTexImage")
    t2.image = img
    uvn = nt2.nodes.new("ShaderNodeUVMap")
    uvn.uv_map = "c3d_bake"
    nt2.links.new(uvn.outputs[0], t2.inputs[0])
    nt2.links.new(t2.outputs["Color"], b2.inputs["Base Color"])
    for o in objs:
        o.data.materials.clear()
        o.data.materials.append(m2)
    return gpu_name


def export_bike_glb(objs, glb_path: str):
    os.makedirs(os.path.dirname(os.path.abspath(glb_path)), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(
        filepath=os.path.abspath(glb_path),
        export_format="GLB",
        use_selection=True,
        export_image_format="JPEG",
        export_image_quality=72,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
    )
    return round(os.path.getsize(glb_path) / 1024, 1)
