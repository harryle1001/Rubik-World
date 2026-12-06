"""Material + contoured shape helpers for detailed bike builders 07-13."""
import math
import bpy
import bmesh
from mathutils import Vector, Matrix


def get_mat(name: str, hex_col: str, rough: float = 0.55, metallic: float = 0.0):
    m = bpy.data.materials.get(name)
    if m is not None:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    h = hex_col.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    # Convert sRGB to linear for Blender Principled Base Color
    lin = tuple(((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92 for c in (r, g, b))
    bsdf.inputs["Base Color"].default_value = (*lin, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    if "Metallic" in bsdf.inputs:
        bsdf.inputs["Metallic"].default_value = metallic
    return m


def assign_region_mat(obj, mat):
    """Add material to obj and assign to any faces currently at slot 0 if only 1 slot, or return slot index."""
    if mat.name not in [m.name for m in obj.data.materials if m]:
        obj.data.materials.append(mat)
    return [m.name for m in obj.data.materials].index(mat.name)


class MatBmesh:
    """Wrapper around BMesh that tracks per-face material tags cleanly before converting to Object."""

    def __init__(self):
        self.bm = bmesh.new()
        self.mats = []
        self.mat_idx = {}

    def mat(self, name: str, hex_col: str, rough: float = 0.55, metallic: float = 0.0) -> int:
        if name not in self.mat_idx:
            m = get_mat(name, hex_col, rough, metallic)
            self.mat_idx[name] = len(self.mats)
            self.mats.append(m)
        return self.mat_idx[name]

    def paint_new(self, prev_faces: int, idx: int):
        self.bm.faces.ensure_lookup_table()
        for f in self.bm.faces[prev_faces:]:
            f.material_index = idx

    def run(self, idx: int, fn, *args, **kwargs):
        before = set(self.bm.faces)
        res = fn(self.bm, *args, **kwargs)
        for f in self.bm.faces:
            if f not in before:
                f.material_index = idx
        return res

    def to_object(self, name: str):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(m)
        for p in me.polygons:
            p.use_smooth = True
        obj = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(obj)
        return obj


def add_contoured_saddle(bm, pos, style="sport", sprung=False, width=0.135, length=0.25):
    """Build a tapered bicycle saddle whose TOP surface sits right at `pos.z`."""
    p = Vector(pos)
    # 4 cross-section slices from nose (-Y in Blender = front) to tail (+Y = rear)
    # Wait: in Blender -Y is FRONT (+Z in Three.js), +Y is REAR (-Z in Three.js)
    if style == "cruiser":
        slices = [
            (-0.46 * length, 0.24 * width, -0.022, 0.026),
            (-0.14 * length, 0.42 * width, -0.020, 0.030),
            (0.20 * length,  0.96 * width, -0.024, 0.034),
            (0.48 * length,  0.84 * width, -0.018, 0.032),
        ]
    elif style == "bmx":
        slices = [
            (-0.45 * length, 0.34 * width, -0.022, 0.026),
            (-0.12 * length, 0.56 * width, -0.020, 0.028),
            (0.22 * length,  0.94 * width, -0.016, 0.030),
            (0.46 * length,  0.80 * width, -0.008, 0.028),
        ]
    else:  # sport
        slices = [
            (-0.48 * length, 0.22 * width, -0.018, 0.020),
            (-0.14 * length, 0.38 * width, -0.018, 0.024),
            (0.22 * length,  0.98 * width, -0.016, 0.026),
            (0.48 * length,  0.82 * width, -0.012, 0.024),
        ]
    rings = []
    for dy, w, z_mid, th in slices:
        hw = w * 0.5
        ht = th * 0.5
        c = p + Vector((0.0, dy, z_mid))
        # 6-point rounded cross section, top vertices at z_mid + ht <= p.z
        pts = [
            c + Vector((0.0, 0.0, ht)),
            c + Vector((hw * 0.78, 0.0, ht * 0.72)),
            c + Vector((hw, 0.0, -ht * 0.1)),
            c + Vector((hw * 0.65, 0.0, -ht)),
            c + Vector((-hw * 0.65, 0.0, -ht)),
            c + Vector((-hw, 0.0, -ht * 0.1)),
            c + Vector((-hw * 0.78, 0.0, ht * 0.72)),
        ]
        rings.append([bm.verts.new(pt) for pt in pts])
    m = len(rings[0])
    for k in range(len(rings) - 1):
        a, b = rings[k], rings[k + 1]
        for j in range(m):
            jn = (j + 1) % m
            bm.faces.new((a[j], a[jn], b[jn], b[j]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

    if sprung:
        from bike_common import add_tube
        for s in (-1, 1):
            add_tube(bm, p + Vector((s * width * 0.28, length * 0.28, -0.068)),
                     p + Vector((s * width * 0.28, length * 0.28, -0.022)), 0.013, 0.013, seg=6)


def add_handlebar_grip(bm, grip_center_bl, axis_dir, length=0.115, r=0.019):
    """Add contoured handlebar grip centered at `grip_center_bl` along `axis_dir`."""
    from bike_common import add_tube, add_disc
    d = Vector(axis_dir).normalized()
    p0 = Vector(grip_center_bl) - d * (length * 0.5)
    p1 = Vector(grip_center_bl) + d * (length * 0.5)
    add_tube(bm, p0, p1, r, r * 1.04, seg=8, cap=True)
    # Grip flange rings
    add_tube(bm, p0, p0 + d * 0.012, r * 1.22, r * 1.22, seg=8, cap=True)
    add_tube(bm, p1 - d * 0.008, p1, r * 1.15, r * 1.15, seg=8, cap=True)


def add_brake_lever(bm, mount_pt, lever_dir, blade_dir):
    """Add realistic brake lever perch + curved blade."""
    from bike_common import add_tube, add_box
    mp = Vector(mount_pt)
    add_box(bm, mp, (0.026, 0.028, 0.022))
    p1 = mp + Vector(lever_dir).normalized() * 0.032 + Vector(blade_dir).normalized() * 0.072
    add_tube(bm, mp + Vector(lever_dir).normalized() * 0.015, p1, 0.006, 0.005, seg=4)


def add_bell(bm, pos, r=0.022):
    from bike_common import add_disc
    p = Vector(pos)
    add_disc(bm, p, r, 0.016, axis="Z", seg=10)
    add_disc(bm, p + Vector((0.0, 0.0, 0.009)), r * 0.72, 0.008, axis="Z", seg=10)


def add_lamp(bm, pos, direction=(0.0, -1.0, 0.0), r=0.038, length=0.056, bullet=False):
    """Headlamp aimed along `direction` (default -Y forward)."""
    from bike_common import add_tube
    p = Vector(pos)
    d = Vector(direction).normalized()
    p_back = p - d * (length * 0.45)
    p_front = p + d * (length * 0.45)
    add_tube(bm, p_back, p_front, r * (0.45 if bullet else 0.82), r, seg=10, cap=True)
    return p_front, d


def add_derailleur(bm, axle_bl, xs=-0.068):
    """Rear derailleur hanger + jockey cage under rear axle (-X right side)."""
    from bike_common import add_tube, add_disc, add_box
    ax = Vector(axle_bl)
    p_top = Vector((xs, ax.y + 0.015, ax.z - 0.032))
    p_bot = Vector((xs, ax.y + 0.038, ax.z - 0.095))
    add_box(bm, Vector((xs, ax.y + 0.008, ax.z - 0.016)), (0.014, 0.022, 0.032))
    add_tube(bm, p_top, p_bot, 0.011, 0.009, seg=4)
    add_disc(bm, p_top, 0.018, 0.008, axis="X", seg=8)
    add_disc(bm, p_bot, 0.018, 0.008, axis="X", seg=8)
