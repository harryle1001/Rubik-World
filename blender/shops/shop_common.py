"""Shared handmade Blender 5.3 geometry, Flow texture atlas, concept3d match, and Draco GLB helpers for Rubik 3D shops."""
import os
import sys
import math
import json
import numpy as np

sys.path.insert(0, r"E:\CLAUDE CODE\concept3d")
import bpy
import bmesh
from mathutils import Matrix, Euler, Vector
import c3d

# Official 15-color palette (sRGB hex)
PALETTE = {
    "red":     "#d8433a",
    "green":   "#3f9f52",
    "blue":    "#3a6fcc",
    "yellow":  "#f0c232",
    "orange":  "#ef8530",
    "white":   "#f3efe6",
    "wood":    "#a8744a",
    "wood_dk": "#6e4a30",
    "brass":   "#c9a24a",
    "cream":   "#efe3c8",
    "pink":    "#ee93a8",
    "ink":     "#3d2b3f",
    "iron":    "#3a3344",
    "roof":    "#c45a3a",
    "shutter": "#3f8a73",
    "skin":    "#f7cfb5",
    "hair":    "#3d2b3f",
    "grey":    "#b8b2a6",
    "glass":   "#8ab9cc",
}


def hex_to_rgba(h, alpha=1.0):
    h = h.lstrip("#")
    r, g, b = int(h[0:2], 16) / 255.0, int(h[2:4], 16) / 255.0, int(h[4:6], 16) / 255.0
    return (r, g, b, alpha)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat_color(name, hex_col, roughness=0.78, metallic=0.0, alpha=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    r, g, b, a = hex_to_rgba(hex_col, alpha)
    # Convert sRGB to linear for Blender Base Color
    lin = tuple((c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in (r, g, b))
    bsdf.inputs["Base Color"].default_value = (*lin, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        m.blend_method = "BLEND" if hasattr(m, "blend_method") else "BLEND"
    return m


def make_mat_tex(name, img_path, uv_name="UVMap", roughness=0.82, alpha=1.0, emission_strength=0.0, spec=0.25):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    N.clear()
    out = N.new("ShaderNodeOutputMaterial")
    bsdf = N.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = spec
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
    L.new(bsdf.outputs[0], out.inputs[0])
    tex = N.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(os.path.abspath(img_path), check_existing=True)
    uv = N.new("ShaderNodeUVMap")
    uv.uv_map = uv_name
    L.new(uv.outputs[0], tex.inputs[0])
    L.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if emission_strength > 0.0:
        L.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return m


def get_concept_aspect(img_path):
    """Return (w_px, h_px, w/h) of object silhouette in concept image."""
    a = c3d.load_rgba(img_path)
    m = c3d.concept_mask(a)
    bb = c3d.bbox(m)
    if not bb:
        return (1, 1, 1.0)
    x0, y0, x1, y1 = bb
    w, h = x1 - x0 + 1, y1 - y0 + 1
    return w, h, w / float(h)


def new_mesh_obj(name, bm, mat=None, location=(0, 0, 0), rotation=(0, 0, 0)):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = rotation
    if mat is not None:
        me.materials.append(mat)
    return obj


def bm_box(bm, cx, cy, cz, sx, sy, sz, rot=(0, 0, 0), bevel=0.0):
    m = Matrix.Translation((cx, cy, cz)) @ Euler(rot, "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((sx, sy, sz, 1.0))
    res = bmesh.ops.create_cube(bm, size=1.0, matrix=m)
    if bevel > 0.0:
        verts = res["verts"]
        edges = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=1, affect="EDGES")
    return res["verts"]


def bm_cyl(bm, cx, cy, cz, r1, r2, h, segs=12, rot=(0, 0, 0), cap_ends=True):
    m = Matrix.Translation((cx, cy, cz)) @ Euler(rot, "XYZ").to_matrix().to_4x4()
    res = bmesh.ops.create_cone(
        bm, cap_ends=cap_ends, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=h, matrix=m
    )
    return res["verts"]


def bm_uvsphere(bm, cx, cy, cz, rx, ry, rz, u_segs=12, v_segs=8, rot=(0, 0, 0)):
    m = Matrix.Translation((cx, cy, cz)) @ Euler(rot, "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((rx, ry, rz, 1.0))
    res = bmesh.ops.create_uvsphere(bm, u_segments=u_segs, v_segments=v_segs, radius=1.0, matrix=m)
    return res["verts"]


def bm_torus(bm, cx, cy, cz, major_r, minor_r, maj_segs=16, min_segs=6, rot=(0, 0, 0)):
    rot_m = Euler(rot, "XYZ").to_matrix().to_4x4()
    trans = Matrix.Translation((cx, cy, cz)) @ rot_m
    rings = []
    created_verts = []
    for i in range(maj_segs):
        a = 2 * math.pi * i / maj_segs
        ca, sa = math.cos(a), math.sin(a)
        ring = []
        for j in range(min_segs):
            b = 2 * math.pi * j / min_segs
            rr = major_r + minor_r * math.cos(b)
            pt = trans @ Vector((rr * ca, rr * sa, minor_r * math.sin(b)))
            v = bm.verts.new(pt)
            ring.append(v)
            created_verts.append(v)
        rings.append(ring)
    for i in range(maj_segs):
        ni = (i + 1) % maj_segs
        for j in range(min_segs):
            nj = (j + 1) % min_segs
            bm.faces.new((rings[i][j], rings[ni][j], rings[ni][nj], rings[i][nj]))
    return created_verts


def bm_hemisphere(bm, cx, cy, cz, rx, ry, rz, u_segs=12, v_segs=5, rot=(0, 0, 0)):
    """Top hemisphere (z >= 0 in local space) closed at bottom."""
    rot_m = Euler(rot, "XYZ").to_matrix().to_4x4()
    trans = Matrix.Translation((cx, cy, cz)) @ rot_m @ Matrix.Diagonal((rx, ry, rz, 1.0))
    rings = []
    for iv in range(v_segs):
        phi = (math.pi / 2.0) * (iv / float(v_segs))
        cp, sp = math.cos(phi), math.sin(phi)
        ring = []
        for iu in range(u_segs):
            th = 2.0 * math.pi * iu / u_segs
            ring.append(bm.verts.new(trans @ Vector((cp * math.cos(th), cp * math.sin(th), sp))))
        rings.append(ring)
    top_v = bm.verts.new(trans @ Vector((0, 0, 1.0)))
    for iv in range(v_segs - 1):
        for iu in range(u_segs):
            ni = (iu + 1) % u_segs
            bm.faces.new((rings[iv][iu], rings[iv][ni], rings[iv + 1][ni], rings[iv + 1][iu]))
    for iu in range(u_segs):
        ni = (iu + 1) % u_segs
        bm.faces.new((rings[-1][iu], rings[-1][ni], top_v))
    bm.faces.new(list(reversed(rings[0])))


def build_part(name, builder_fn, mat_map, location=(0, 0, 0), rotation=(0, 0, 0)):
    """Build multi-material object via part callbacks: builder_fn(add_bm_fn) where add_bm_fn(mat_key) returns bmesh."""
    bms = {}
    def get_bm(mkey):
        if mkey not in bms:
            bms[mkey] = bmesh.new()
        return bms[mkey]

    builder_fn(get_bm)
    objs = []
    for mkey, bm in bms.items():
        if len(bm.verts) == 0:
            bm.free()
            continue
        mat = mat_map[mkey]
        o = new_mesh_obj(f"{name}_{mkey}", bm, mat=mat)
        objs.append(o)
    if not objs:
        bm = bmesh.new()
        bm_box(bm, 0, 0, 0.05, 0.1, 0.1, 0.1)
        return new_mesh_obj(name, bm)
    joined = c3d.prepare(objs, name=name, preserve_materials=True, copy=False)
    joined.location = location
    joined.rotation_euler = rotation
    return joined


def apply_box_uv(obj, uv_name="UVMap", tex_scale=1.0):
    """Assign clean box-projected UVs to all faces of obj."""
    me = obj.data
    uv = me.uv_layers.get(uv_name) or me.uv_layers.new(name=uv_name)
    me.uv_layers.active = uv
    for poly in me.polygons:
        n = poly.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            if az >= ax and az >= ay:
                u, v = co.x * tex_scale, co.y * tex_scale
            elif ay >= ax:
                u, v = co.x * tex_scale, co.z * tex_scale
            else:
                u, v = co.y * tex_scale, co.z * tex_scale
            uv.data[li].uv = (u, v)


def set_uv_rect_for_mat(obj, mat_name_substr, tile_rect, uv_name="UVMap", tile_repeat=(1.0, 1.0)):
    """Map faces using material matching mat_name_substr into tile_rect=(u0, v0, u1, v1) in [0,1] atlas."""
    me = obj.data
    uv = me.uv_layers.get(uv_name) or me.uv_layers.new(name=uv_name)
    u0, v0, u1, v1 = tile_rect
    du, dv = u1 - u0, v1 - v0
    # Compute local bbox of matching faces for clean normalized mapping if repeat=(0,0)
    matching_polys = [
        p for p in me.polygons
        if p.material_index < len(me.materials)
        and me.materials[p.material_index]
        and mat_name_substr in me.materials[p.material_index].name
    ]
    if not matching_polys:
        return
    if tile_repeat is None:
        # Normalized bbox fit (used for signs/panels)
        coords = [me.vertices[me.loops[li].vertex_index].co for p in matching_polys for li in p.loop_indices]
        xs = [c.x for c in coords]; ys = [c.y for c in coords]; zs = [c.z for c in coords]
        rx = max(1e-5, max(xs) - min(xs))
        ry = max(1e-5, max(ys) - min(ys))
        rz = max(1e-5, max(zs) - min(zs))
        x0, y0, z0 = min(xs), min(ys), min(zs)
        for p in matching_polys:
            n = p.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for li in p.loop_indices:
                c = me.vertices[me.loops[li].vertex_index].co
                if ay >= ax and ay >= az:
                    lu = (c.x - x0) / rx
                    lv = (c.z - z0) / rz
                elif ax >= ay and ax >= az:
                    lu = (c.y - y0) / ry
                    lv = (c.z - z0) / rz
                else:
                    lu = (c.x - x0) / rx
                    lv = (c.y - y0) / ry
                uv.data[li].uv = (u0 + lu * du, v0 + lv * dv)
    else:
        sx, sy = tile_repeat
        for p in matching_polys:
            n = p.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            # Get polygon-local bounds modulo tile
            pts = [me.vertices[me.loops[li].vertex_index].co for li in p.loop_indices]
            raw_u, raw_v = [], []
            for c in pts:
                if az >= ax and az >= ay:
                    raw_u.append(c.x * sx); raw_v.append(c.y * sy)
                elif ay >= ax:
                    raw_u.append(c.x * sx); raw_v.append(c.z * sy)
                else:
                    raw_u.append(c.y * sx); raw_v.append(c.z * sy)
            # Keep within [0, 1] by shifting integer part so tiles don't bleed into neighbor atlas cells
            umin, umax = min(raw_u), max(raw_u)
            vmin, vmax = min(raw_v), max(raw_v)
            uspan = umax - umin
            vspan = vmax - vmin
            bu = math.floor(umin)
            bv = math.floor(vmin)
            for li, ru, rv in zip(p.loop_indices, raw_u, raw_v):
                if uspan > 0.96:
                    lu = 0.02 + 0.96 * ((ru - umin) / max(1e-6, uspan))
                else:
                    lu = max(0.02, min(0.98, ru - bu))
                if vspan > 0.96:
                    lv = 0.02 + 0.96 * ((rv - vmin) / max(1e-6, vspan))
                else:
                    lv = max(0.02, min(0.98, rv - bv))
                uv.data[li].uv = (u0 + lu * du, v0 + lv * dv)


def build_shell_atlas(flow_dir, out_png, palette_hexes, tex_entries, repeats=None):
    """Build a 2048x2048 atlas PNG containing 4x4 grid cells of textures & flat palette swatches.
    repeats: optional dict key -> (nx, ny) tiling count inside the 512x512 cell.
    Returns dict mapping key -> (u0, v0, u1, v1) in Blender UV space (v=0 bottom, v=1 top).
    """
    from PIL import Image
    S = 2048
    cell = S // 4  # 512x512 per cell
    atlas = Image.new("RGB", (S, S), (239, 227, 200))
    rects = {}
    repeats = repeats or {}
    slots = []
    for k, fname in tex_entries:
        slots.append(("tex", k, os.path.join(flow_dir, fname)))
    for k, hx in palette_hexes:
        slots.append(("hex", k, hx))
    for idx, (kind, key, val) in enumerate(slots[:16]):
        gx = idx % 4
        gy = idx // 4  # 0 at top in PIL
        px0, py0 = gx * cell, gy * cell
        if kind == "tex" and os.path.isfile(val):
            nx, ny = repeats.get(key, (1, 1))
            src = Image.open(val).convert("RGB")
            if nx > 1 or ny > 1:
                tw, th = cell // nx, cell // ny
                tile = src.resize((tw, th), Image.LANCZOS)
                im = Image.new("RGB", (cell, cell))
                for ix in range(nx):
                    for iy in range(ny):
                        im.paste(tile, (ix * tw, iy * th))
            else:
                im = src.resize((cell, cell), Image.LANCZOS)
            atlas.paste(im, (px0, py0))
        else:
            hx = val.lstrip("#")
            rgb = (int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16))
            sw = Image.new("RGB", (cell, cell), rgb)
            atlas.paste(sw, (px0, py0))
        m = 6 / float(S)
        u0 = gx * 0.25 + m
        u1 = (gx + 1) * 0.25 - m
        v1 = 1.0 - gy * 0.25 - m
        v0 = 1.0 - (gy + 1) * 0.25 + m
        rects[key] = (u0, v0, u1, v1)
    os.makedirs(os.path.dirname(out_png), exist_ok=True)
    atlas.save(out_png)
    return rects


def pack_baked_items_atlas(item_results, out_png, size=2048):
    """Pack up to 9 (512x512) baked item PNGs into a 3x3 2048x2048 atlas and remap each item's UVMap.
    item_results: list of (obj, baked_png_path)
    """
    from PIL import Image
    atlas = Image.new("RGB", (size, size), (239, 227, 200))
    cols = 3
    cell = size // cols
    for idx, (obj, png_path) in enumerate(item_results):
        gx = idx % cols
        gy = idx // cols  # 0=top row in PIL
        im = Image.open(png_path).convert("RGB").resize((cell, cell), Image.LANCZOS)
        atlas.paste(im, (gx * cell, gy * cell))
        # Remap obj's c3d_bake UV layer into this cell
        me = obj.data
        uv = me.uv_layers.get("c3d_bake") or me.uv_layers.active
        if uv:
            u0 = gx / float(cols)
            v0 = 1.0 - (gy + 1) / float(cols)
            s = 1.0 / float(cols)
            # Keep tiny 1px inner pad
            pad = 2.0 / size
            for d in uv.data:
                u, v = max(0.0, min(1.0, d.uv[0])), max(0.0, min(1.0, d.uv[1]))
                d.uv = (u0 + pad + u * (s - 2 * pad), v0 + pad + v * (s - 2 * pad))
            uv.name = "UVMap"
            me.uv_layers.active = uv
    os.makedirs(os.path.dirname(out_png), exist_ok=True)
    atlas.save(out_png)
    return out_png


def _mask_aspect(img_path):
    """Return (w, h, w/h) of non-empty foreground mask from RGBA or corner-bg image."""
    from PIL import Image
    im = Image.open(img_path).convert("RGBA")
    arr = np.asarray(im, dtype=np.float32) / 255.0
    if arr[..., 3].min() < 0.5:
        mask = arr[..., 3] > 0.5
    else:
        bg = arr[0, 0, :3]
        diff = np.sqrt(np.sum((arr[..., :3] - bg) ** 2, axis=-1))
        mask = diff > 0.08
    ys, xs = np.where(mask)
    if len(xs) == 0:
        return None
    w = float(xs.max() - xs.min() + 1)
    h = float(ys.max() - ys.min() + 1)
    return w, h, w / max(1.0, h)


def fit_to_concept_proportions(obj, concept_dir):
    """Scale mesh vertices in X and Y (keeping Z height fixed, min Z=0, centered XY) to match concept 3-view aspect ratios."""
    af_info = _mask_aspect(os.path.join(concept_dir, "front.png"))
    ar_info = _mask_aspect(os.path.join(concept_dir, "right.png"))
    if not af_info or not ar_info:
        return
    af = af_info[2]  # X / Z
    ar = ar_info[2]  # Y / Z
    me = obj.data
    vs = [v.co for v in me.vertices]
    if not vs:
        return
    xs = [v.x for v in vs]; ys = [v.y for v in vs]; zs = [v.z for v in vs]
    dx = max(1e-4, max(xs) - min(xs))
    dy = max(1e-4, max(ys) - min(ys))
    dz = max(1e-4, max(zs) - min(zs))
    cx = 0.5 * (max(xs) + min(xs))
    cy = 0.5 * (max(ys) + min(ys))
    z0 = min(zs)
    sx = (dz * af) / dx
    sy = (dz * ar) / dy
    # Clamp extreme distortion only on degenerate inputs
    sx = max(0.35, min(2.8, sx))
    sy = max(0.35, min(2.8, sy))
    for v in me.vertices:
        v.co.x = (v.co.x - cx) * sx
        v.co.y = (v.co.y - cy) * sy
        v.co.z = v.co.z - z0
    me.update()


def texture_and_match_item(obj, concept_dir, eval_dir, tex_size=512, sharp=6.0, fit_ratios=True, side_view="right"):
    """Duplicate object, optionally fit XY proportions to 3-views, project Flow 3-view concept texture + bake + match."""
    con = {
        "front": os.path.join(concept_dir, "front.png"),
        side_view: os.path.join(concept_dir, "right.png"),
        "top": os.path.join(concept_dir, "top.png"),
    }
    # Work on origin-centered copy with rotation applied so c3d views align with item local front(-Y)/right(+X)/top(+Z)
    orig_name = obj.name
    dup = obj.copy()
    dup.data = obj.data.copy()
    bpy.context.collection.objects.link(dup)
    loc = tuple(dup.location)
    rot = tuple(dup.rotation_euler)
    dup.location = (0, 0, 0)
    dup.rotation_euler = (0, 0, 0)
    bpy.ops.object.select_all(action="DESELECT")
    dup.select_set(True)
    bpy.context.view_layer.objects.active = dup

    if fit_ratios:
        fit_to_concept_proportions(dup, concept_dir)

    os.makedirs(eval_dir, exist_ok=True)
    baked_png = os.path.join(eval_dir, f"{orig_name}_albedo.png")
    c3d.project_texture(dup, con, sharp=sharp, name=f"c3d_{orig_name}", occlude=True)
    c3d.bake_to_uv(dup, baked_png, size=tex_size, margin=6, samples=16)
    res = c3d.match([dup], con, eval_dir, res=512)

    dup.location = loc
    dup.rotation_euler = rot
    bpy.data.objects.remove(obj, do_unlink=True)
    dup.name = orig_name
    return dup, baked_png, res


def count_tris(objs):
    total = 0
    for o in objs:
        if o.type == "MESH":
            total += sum(max(0, len(p.vertices) - 2) for p in o.data.polygons)
    return total


def export_draco_glb(objs, glb_path):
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
        export_image_format="JPEG",
        export_image_quality=88,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
    )
    return round(os.path.getsize(glb_path) / 1024.0, 1)


def blender_to_gltf_box(cx, cy, w, d, ry=0.0):
    """Convert Blender Z-up (x, y, width_x, depth_y, rot_z) to glTF Y-up lot coords [cx, cz, w, d, ry]."""
    return [round(cx, 3), round(-cy, 3), round(w, 3), round(d, 3), round(ry, 4)]


# ==============================================================================
# Reusable detailed low-poly furniture / prop builders
# ==============================================================================
def build_counter(name, mat_map, with_mirror=True, with_bell=False):
    def _build(g):
        wood = g("wood"); dk = g("wood_dk"); brass = g("brass"); grey = g("grey"); glass = g("glass"); ink = g("ink")
        # Counter body & plinth
        bm_box(dk, 0, 0, 0.03, 1.38, 0.56, 0.06)
        bm_box(wood, 0, 0, 0.30, 1.34, 0.52, 0.48)
        for sx in (-0.45, -0.15, 0.15, 0.45):
            bm_box(dk, sx, -0.265, 0.30, 0.028, 0.015, 0.44)
        bm_box(wood, 0, 0, 0.56, 1.44, 0.60, 0.055, bevel=0.008)
        # Cash register on left (-X, +Y side) facing -Y
        reg_m = brass if with_mirror else grey
        bm_box(dk, -0.39, 0.04, 0.62, 0.44, 0.36, 0.06)
        bm_box(reg_m, -0.39, 0.04, 0.78, 0.39, 0.30, 0.26)
        bm_box(reg_m, -0.39, 0.12, 0.99, 0.35, 0.15, 0.19)
        bm_box(ink, -0.39, -0.09, 0.72, 0.26, 0.10, 0.07, rot=(0.45, 0, 0))
        if with_mirror:
            bm_cyl(brass, 0.40, -0.04, 0.61, 0.09, 0.11, 0.03, segs=12)
            bm_cyl(brass, 0.40, -0.04, 0.69, 0.024, 0.024, 0.14, segs=8)
            bm_cyl(brass, 0.40, -0.04, 0.89, 0.175, 0.205, 0.038, segs=16, rot=(math.pi / 2, 0, 0))
            bm_cyl(glass, 0.40, -0.058, 0.89, 0.145, 0.175, 0.015, segs=16, rot=(math.pi / 2, 0, 0))
        if with_bell:
            bm_cyl(dk, 0.40, -0.04, 0.605, 0.075, 0.075, 0.02, segs=12)
            bm_hemisphere(brass, 0.40, -0.04, 0.615, 0.065, 0.065, 0.065, u_segs=12, v_segs=4)
            bm_cyl(brass, 0.40, -0.04, 0.68, 0.015, 0.015, 0.018, segs=8)
    return build_part(name, _build, mat_map)


def build_chibi_person(name, mat_map, style="female_bow"):
    def _build(g):
        skin = g("skin"); hair = g("hair"); cream = g("cream"); ink = g("ink")
        apron_bm = g("pink") if style == "female_bow" else g("blue")
        skirt_bm = g("iron") if style == "female_bow" else g("blue")
        if style == "female_bow":
            for sx in (-0.095, 0.095):
                bm_uvsphere(ink, sx, -0.02, 0.042, 0.065, 0.095, 0.045, 10, 6)
                bm_cyl(skin, sx * 0.95, 0, 0.17, 0.054, 0.058, 0.22, segs=10)
            bm_cyl(skirt_bm, 0, 0, 0.34, 0.275, 0.145, 0.30, segs=16)
            bm_cyl(cream, 0, 0, 0.56, 0.155, 0.140, 0.24, segs=14)
            bm_cyl(apron_bm, 0, -0.015, 0.47, 0.24, 0.135, 0.34, segs=14)
            bm_cyl(skin, 0, 0, 0.71, 0.070, 0.070, 0.08, segs=10)
            for sx, ang in ((-0.165, 0.22), (0.165, -0.22)):
                bm_cyl(cream, sx, 0, 0.52, 0.044, 0.040, 0.22, segs=10, rot=(0, ang, 0))
                bm_uvsphere(skin, sx * 1.25, 0, 0.40, 0.045, 0.045, 0.048, 8, 6)
            bm_uvsphere(skin, 0, -0.01, 0.91, 0.265, 0.205, 0.225, 18, 12)
            for ex in (-0.255, 0.255):
                bm_uvsphere(skin, ex, 0.0, 0.90, 0.042, 0.035, 0.052, 8, 6)
            for sx in (-0.085, 0.085):
                bm_uvsphere(ink, sx, -0.21, 0.90, 0.022, 0.015, 0.028, 8, 6)
            bm_hemisphere(hair, 0, 0.01, 0.92, 0.275, 0.215, 0.235, 16, 8)
            bm_uvsphere(hair, 0, 0.06, 1.15, 0.115, 0.105, 0.10, 12, 8)
            bm_box(apron_bm, -0.075, 0.02, 1.22, 0.11, 0.045, 0.07, rot=(0, 0.22, 0))
            bm_box(apron_bm, 0.075, 0.02, 1.22, 0.11, 0.045, 0.07, rot=(0, -0.22, 0))
            bm_uvsphere(apron_bm, 0, 0.02, 1.22, 0.034, 0.034, 0.034, 8, 6)
        else:
            # Male mechanic: straight overall legs, broad t-shirt shoulders, forward curved arms, fuller cap back
            for sx in (-0.095, 0.095):
                bm_uvsphere(g("wood_dk"), sx, -0.045, 0.048, 0.082, 0.145, 0.050, 10, 6)
                bm_cyl(apron_bm, sx, 0, 0.25, 0.082, 0.084, 0.36, segs=10)
            bm_box(apron_bm, 0, 0, 0.49, 0.30, 0.21, 0.32, bevel=0.02)
            bm_box(cream, 0, 0, 0.66, 0.31, 0.19, 0.18, bevel=0.01)
            bm_cyl(skin, 0, 0, 0.78, 0.062, 0.062, 0.08, segs=10)
            for sx, ang in ((-0.195, 0.12), (0.195, -0.12)):
                bm_cyl(cream, sx, -0.015, 0.67, 0.060, 0.054, 0.14, segs=10, rot=(-0.25, ang, 0))
                bm_cyl(skin, sx * 1.12, -0.065, 0.49, 0.050, 0.044, 0.25, segs=10, rot=(-0.32, ang * 0.5, 0))
                bm_uvsphere(skin, sx * 1.18, -0.10, 0.34, 0.050, 0.052, 0.058, 8, 6)
            bm_uvsphere(skin, 0, -0.01, 0.93, 0.155, 0.165, 0.175, 16, 10)
            for ex in (-0.155, 0.155):
                bm_uvsphere(skin, ex, 0.0, 0.92, 0.030, 0.028, 0.042, 8, 6)
            bm_hemisphere(hair, 0, 0.03, 0.94, 0.162, 0.172, 0.165, 14, 6)
            bm_hemisphere(apron_bm, 0, 0.04, 0.99, 0.172, 0.215, 0.152, 14, 6)
            bm_cyl(apron_bm, 0, -0.15, 1.00, 0.14, 0.13, 0.024, segs=12)
    return build_part(name, _build, mat_map)


def add_cap_geom(g, color_key, cx, cy, cz, scale=1.0, rot_z=0.0):
    bm = g(color_key)
    bm_hemisphere(bm, cx, cy, cz, 0.11 * scale, 0.12 * scale, 0.095 * scale, u_segs=10, v_segs=4, rot=(0, 0, rot_z))
    vx = cx + math.sin(rot_z) * 0.11 * scale
    vy = cy - math.cos(rot_z) * 0.11 * scale
    bm_cyl(bm, vx, vy, cz + 0.01 * scale, 0.095 * scale, 0.095 * scale, 0.018 * scale, segs=10, rot=(0, 0, rot_z))


def add_straw_hat_geom(g, cx, cy, cz, scale=1.0, rot=(0, 0, 0)):
    bm = g("yellow"); band = g("wood")
    bm_cyl(bm, cx, cy, cz, 0.21 * scale, 0.21 * scale, 0.018 * scale, segs=14, rot=rot)
    bm_cyl(bm, cx, cy, cz + 0.05 * scale, 0.11 * scale, 0.09 * scale, 0.09 * scale, segs=14, rot=rot)
    bm_cyl(band, cx, cy, cz + 0.025 * scale, 0.114 * scale, 0.114 * scale, 0.022 * scale, segs=14, rot=rot)


def add_non_la_geom(g, cx, cy, cz, scale=1.0, rot=(0, 0, 0)):
    bm = g("cream")
    bm_cyl(bm, cx, cy, cz, 0.22 * scale, 0.01 * scale, 0.16 * scale, segs=16, rot=rot)


def add_bicycle_geom(g, frame_key, cx, cy, cz, scale=1.0, rot_z=0.0, complete=True):
    """Build detailed low-poly bicycle oriented along Y (facing -Y) at (cx, cy, cz)."""
    fbm = g(frame_key); tire = g("iron"); metal = g("grey"); seat = g("wood_dk")
    rot_m = Euler((0, 0, rot_z), "XYZ").to_matrix().to_4x4()
    trans = Matrix.Translation((cx, cy, cz)) @ rot_m @ Matrix.Scale(scale, 4)

    def xform(bm, verts):
        for v in verts:
            v.co = trans @ v.co

    def seg_cyl(bm, p0, p1, r, segs=8):
        d = Vector(p1) - Vector(p0)
        L = d.length
        if L < 1e-4:
            return
        mid = (Vector(p0) + Vector(p1)) * 0.5
        q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        m = Matrix.Translation(mid) @ q.to_matrix().to_4x4()
        res = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r, radius2=r, depth=L, matrix=m)
        xform(bm, res["verts"])

    def wheel_at(wy):
        # Wheel in YZ plane (normal along X) with 20 spokes
        xform(tire, bm_torus(tire, 0, wy, 0.34, 0.30, 0.038, 18, 6, rot=(0, math.pi / 2, 0)))
        xform(metal, bm_cyl(metal, 0, wy, 0.34, 0.036, 0.036, 0.08, segs=8, rot=(0, math.pi / 2, 0)))
        for si in range(10):
            ang = si * math.pi / 10.0
            dy, dz = math.cos(ang) * 0.29, math.sin(ang) * 0.29
            seg_cyl(metal, (0, wy - dy, 0.34 - dz), (0, wy + dy, 0.34 + dz), 0.0045, 4)

    if complete:
        wheel_at(-0.52)
        wheel_at(0.52)
    # Realistic sloping-top-tube + dropped-BB diamond bicycle frame
    bb = (0, 0.08, 0.26)
    st_top = (0, 0.22, 0.68)
    ht_top = (0, -0.34, 0.78)
    ht_bot = (0, -0.38, 0.60)
    rear_ax = (0, 0.52, 0.34)
    for a, b in [(bb, st_top), (st_top, ht_top), (bb, ht_bot), (ht_top, ht_bot), (bb, rear_ax), (st_top, rear_ax)]:
        seg_cyl(fbm, a, b, 0.025, 6)
    # Front fork
    for sx in (-0.04, 0.04):
        seg_cyl(fbm, (sx, -0.38, 0.60), (sx, -0.52, 0.34), 0.019, 6)
    # Seat post + curved saddle
    seg_cyl(metal, st_top, (0, 0.23, 0.78), 0.015, 6)
    xform(seat, bm_uvsphere(seat, 0, 0.24, 0.79, 0.07, 0.12, 0.032, 8, 4))
    # Handlebar stem + wide bar
    seg_cyl(metal, ht_top, (0, -0.35, 0.88), 0.016, 6)
    seg_cyl(metal, (-0.24, -0.32, 0.88), (0.24, -0.32, 0.88), 0.016, 6)
    for sx in (-0.24, 0.24):
        seg_cyl(tire, (sx, -0.32, 0.88), (sx * 1.08, -0.28, 0.88), 0.022, 6)
    if complete:
        # Pedals
        for sx, dz in ((-0.12, -0.10), (0.12, 0.10)):
            seg_cyl(metal, (0, 0.08, 0.34), (sx, 0.08, 0.34 + dz), 0.012, 5)
            xform(tire, bm_box(tire, sx, 0.08, 0.34 + dz, 0.08, 0.07, 0.025))


def _bm_quad(bm, pts):
    verts = [bm.verts.new(p) for p in pts]
    return bm.faces.new(verts)


def add_shutter_window(g, cx, cy, cz, w=1.05, h=1.85, rot_z=0.0, shutter_key="shutter"):
    """Build green louvered window frame + glass pane + open shutter wings."""
    sh = g(shutter_key); gl = g("glass"); dk = g("wood_dk")
    rot_m = Euler((0, 0, rot_z), "XYZ").to_matrix().to_4x4()
    trans = Matrix.Translation((cx, cy, cz)) @ rot_m

    def xform(bm, verts):
        for v in verts:
            v.co = trans @ v.co

    # Frame
    xform(sh, bm_box(sh, 0, 0, h * 0.5, w + 0.08, 0.12, 0.08))
    xform(sh, bm_box(sh, 0, 0, -h * 0.5, w + 0.12, 0.14, 0.08))
    for sx in (-w * 0.5, w * 0.5):
        xform(sh, bm_box(sh, sx, 0, 0, 0.08, 0.12, h))
    # Mullions + glass
    xform(sh, bm_box(sh, 0, 0, 0, 0.04, 0.06, h))
    xform(sh, bm_box(sh, 0, 0, 0.18, w, 0.05, 0.04))
    xform(sh, bm_box(sh, 0, 0, -0.22, w, 0.05, 0.04))
    xform(gl, bm_box(gl, 0, 0, 0, w - 0.06, 0.02, h - 0.06))
    # Open shutters left & right
    sw = w * 0.44
    for sx in (-w * 0.5 - sw * 0.55, w * 0.5 + sw * 0.55):
        xform(sh, bm_box(sh, sx, -0.05, 0, sw, 0.05, h - 0.04))
        for lz in (-0.6, -0.35, -0.1, 0.15, 0.4, 0.65):
            xform(dk, bm_box(dk, sx, -0.075, lz, sw - 0.06, 0.015, 0.02))


def build_shophouse_shell(name, mat_map, sign_mat, shop_extras_fn=None):
    """Build 2-story Vietnamese shophouse exterior: 6.8m wide x 8.5m lot, 2x3.4m floors, 0.55m dado, 0.5536 rad gable roof."""
    W = 6.80
    D_LOT = 8.50
    Y_FRONT = -2.85   # Front wall (1.40m open porch/awning in front to -4.25)
    Y_BACK = 4.25
    D_BLD = Y_BACK - Y_FRONT  # 7.10 m
    Y_MID = 0.5 * (Y_FRONT + Y_BACK)  # +0.70 m
    Z0 = 0.12         # Top of plinth slab
    H1 = 3.40
    H2 = 6.80
    SLOPE = 0.5536    # tan = 0.6180
    EAVE_OVER = 0.08
    HALF_R = D_BLD * 0.5 + EAVE_OVER  # 3.63 m
    RISE = HALF_R * math.tan(SLOPE)   # 2.24 m -> peak Z = 9.04 m

    bms = {}
    def get_bm(k):
        if k not in bms:
            bms[k] = bmesh.new()
        return bms[k]

    plinth = get_bm("plinth")
    cream = get_bm("cream")
    wood = get_bm("wood")
    dk = get_bm("wood_dk")
    roof = get_bm("roof")
    trim = get_bm("cream_trim")
    awning = get_bm("awning")
    shutter = get_bm("shutter")
    iron = get_bm("iron")
    green = get_bm("green")
    glimpse = get_bm("glimpse")

    # 1. Plinth base slab (6.80 x 8.50 x 0.12 m)
    bm_box(plinth, 0, 0, 0.06, W, D_LOT, 0.12)

    # 2. Main wall structural corner columns & horizontal belt beams
    for cx in (-W * 0.5 + 0.16, W * 0.5 - 0.16):
        for cy in (Y_FRONT + 0.16, Y_BACK - 0.16):
            bm_box(wood, cx, cy, (Z0 + H2) * 0.5, 0.32, 0.32, H2 - Z0)
            bm_box(dk, cx, cy, H2 - 0.14, 0.35, 0.35, 0.24)  # capital
    # Belt beams at floor 2 and eave
    bm_box(wood, 0, Y_MID, H1, W + 0.04, D_BLD + 0.04, 0.26)
    bm_box(wood, 0, Y_MID, H2 - 0.10, W + 0.06, D_BLD + 0.06, 0.22)

    # 3. Side, back & front ground-floor walls (with 0.55m lower base dado)
    # Back wall (Y = Y_BACK)
    bm_box(dk, 0, Y_BACK - 0.12, Z0 + 0.275, W - 0.4, 0.22, 0.55)
    bm_box(cream, 0, Y_BACK - 0.12, (Z0 + 0.55 + H2) * 0.5, W - 0.4, 0.20, H2 - Z0 - 0.55)
    # Left & right walls (X = +-3.40)
    for sx in (-W * 0.5 + 0.12, W * 0.5 - 0.12):
        bm_box(dk, sx, Y_MID, Z0 + 0.275, 0.22, D_BLD - 0.4, 0.55)
        bm_box(cream, sx, Y_MID, (Z0 + 0.55 + H2) * 0.5, 0.20, D_BLD - 0.4, H2 - Z0 - 0.55)
    # Upper front wall (Y = Y_FRONT, Z = 3.4..6.8)
    bm_box(cream, 0, Y_FRONT + 0.12, (H1 + H2) * 0.5, W - 0.4, 0.20, H2 - H1)
    # Ground front wall piers flanking 2.60m x 2.75m open entrance
    for px in (-2.30, 2.30):
        bm_box(dk, px, Y_FRONT + 0.12, Z0 + 0.275, 1.90, 0.22, 0.55)
        bm_box(cream, px, Y_FRONT + 0.12, (Z0 + 0.55 + H1) * 0.5, 1.90, 0.20, H1 - Z0 - 0.55)
    # Door lintel above 2.75m opening
    bm_box(wood, 0, Y_FRONT + 0.12, Z0 + 2.98, 2.80, 0.24, 0.46)
    # Folded green shutters at doorway sides (X = +-1.32)
    for sx in (-1.35, 1.35):
        bm_box(shutter, sx, Y_FRONT - 0.02, Z0 + 1.38, 0.24, 0.22, 2.74)

    # 4. Upper windows (3 front, 2 right, 2 left)
    for wx in (-2.05, 0.0, 2.05):
        add_shutter_window(get_bm, wx, Y_FRONT, 4.95, w=1.02, h=1.80, rot_z=0.0)
    for wy in (-0.45, 2.05):
        add_shutter_window(get_bm, W * 0.5, wy, 4.95, w=1.08, h=1.75, rot_z=math.pi / 2)
        add_shutter_window(get_bm, -W * 0.5, wy, 4.95, w=1.08, h=1.75, rot_z=-math.pi / 2)

    # 5. Balcony, railing, potted plants & signboard
    Y_BAL = -4.05
    bm_box(wood, 0, (Y_FRONT + Y_BAL) * 0.5, H1 + 0.02, W - 0.04, Y_FRONT - Y_BAL, 0.18)
    # Iron railing along front & sides of balcony
    bm_box(iron, 0, Y_BAL + 0.04, H1 + 0.96, W - 0.08, 0.06, 0.06)
    bm_box(iron, 0, Y_BAL + 0.04, H1 + 0.22, W - 0.08, 0.05, 0.05)
    for bx in np.linspace(-W * 0.5 + 0.12, W * 0.5 - 0.12, 27):
        bm_box(iron, float(bx), Y_BAL + 0.04, H1 + 0.59, 0.04, 0.04, 0.78)
    for sx in (-W * 0.5 + 0.08, W * 0.5 - 0.08):
        bm_box(iron, sx, (Y_FRONT + Y_BAL) * 0.5, H1 + 0.96, 0.05, Y_FRONT - Y_BAL, 0.06)
        for by in np.linspace(Y_BAL + 0.15, Y_FRONT - 0.15, 4):
            bm_box(iron, sx, float(by), H1 + 0.59, 0.04, 0.04, 0.78)
    # Potted green plants on balcony
    for px, r in ((-2.75, 0.34), (-0.75, 0.24), (0.65, 0.26), (2.75, 0.34)):
        bm_cyl(plinth, px, Y_BAL + 0.36, H1 + 0.28, r * 0.45, r * 0.55, 0.32, segs=10)
        bm_uvsphere(green, px, Y_BAL + 0.36, H1 + 0.62, r, r, r * 1.15, 8, 6)

    # 6. Striped sloped awning (Y: -4.20..-2.85): split X into 8 strips so UVs tile seamlessly without clamping/tearing
    aw_w = W - 0.22
    aw_n = 8
    for ai in range(aw_n):
        ax = -aw_w * 0.5 + (ai + 0.5) * (aw_w / aw_n)
        bm_box(awning, ax, -3.52, 2.94, aw_w / aw_n, 1.44, 0.08, rot=(0.44, 0, 0))
    # Scalloped valance edge placed cleanly below/front of awning lip (no intersection/z-fighting)
    n_scal = 16
    for si in range(n_scal):
        sx = -aw_w * 0.5 + (si + 0.5) * (aw_w / n_scal)
        bm_cyl(awning, sx, -4.19, 2.545, aw_w / (2.25 * n_scal), aw_w / (2.25 * n_scal), 0.06, segs=8, rot=(math.pi / 2, 0, 0))
    for sx in (-W * 0.5 + 0.16, W * 0.5 - 0.16):
        bm_box(wood, sx, -3.50, 2.86, 0.06, 1.30, 0.06, rot=(0.44, 0, 0))
        bm_box(wood, sx, -3.32, 2.48, 0.05, 0.85, 0.05, rot=(-0.65, 0, 0))

    # 7. Gable Roof (ridge along X at Y_MID, slope 0.5536 rad), subdivided across X to avoid UV clamping
    # Note: +SLOPE around +X lifts +Y (ridge) up and drops -Y (front eave) down!
    roof_w = W + 0.36
    sl_len = HALF_R / math.cos(SLOPE) + 0.14
    cf_y = Y_MID - HALF_R * 0.5
    cb_y = Y_MID + HALF_R * 0.5
    cz_mid = H2 + RISE * 0.5
    rf_n = 6
    for ri in range(rf_n):
        rx = -roof_w * 0.5 + (ri + 0.5) * (roof_w / rf_n)
        bm_box(roof, rx, cf_y, cz_mid, roof_w / rf_n, sl_len, 0.16, rot=(SLOPE, 0, 0))
        bm_box(roof, rx, cb_y, cz_mid, roof_w / rf_n, sl_len, 0.16, rot=(-SLOPE, 0, 0))
    # Ridge cap & gable end trims (terracotta ridge, cream gable trims)
    bm_box(roof, 0, Y_MID, H2 + RISE + 0.09, roof_w + 0.04, 0.34, 0.18)
    for gx in (-W * 0.5 - 0.12, W * 0.5 + 0.12):
        bm_box(trim, gx, cf_y, cz_mid + 0.06, 0.16, sl_len + 0.04, 0.18, rot=(SLOPE, 0, 0))
        bm_box(trim, gx, cb_y, cz_mid + 0.06, 0.16, sl_len + 0.04, 0.18, rot=(-SLOPE, 0, 0))
    # Gable triangular infill walls on X = +-3.30
    for gx in (-W * 0.5 + 0.12, W * 0.5 - 0.12):
        sign = 1 if gx > 0 else -1
        for dx in (-0.09, 0.09):
            p0 = (gx + dx, Y_FRONT + 0.05, H2)
            p1 = (gx + dx, Y_BACK - 0.05, H2)
            p2 = (gx + dx, Y_MID, H2 + RISE - 0.05)
            verts = [cream.verts.new(p) for p in (p0, p1, p2)]
            if (sign * dx) > 0:
                cream.faces.new(verts)
            else:
                cream.faces.new(list(reversed(verts)))

    # 8. Interior glimpse backdrop + wood floor visible dimly through the open front doorway
    bm_box(glimpse, 0, Y_MID + 0.4, Z0 + 1.50, 3.30, 0.08, 3.00)
    bm_box(wood, 0, Y_MID + 0.2, Z0 + 0.03, W - 0.6, D_BLD - 0.5, 0.06)

    # 9. Shop-specific porch & side wall props
    if shop_extras_fn:
        shop_extras_fn(get_bm)

    # Assemble into <= 4 materials:
    # 1) shell_atlas (all non-glass/glimpse/sign solid meshes merged!)
    # 2) mat_sign (signboard)
    # 3) mat_glass
    # 4) mat_interior_glimpse
    atlas_keys = [k for k in bms.keys() if k not in ("glass", "glimpse")]
    atlas_objs = []
    for k in atlas_keys:
        bm = bms[k]
        if len(bm.verts) == 0:
            bm.free()
            continue
        mat = mat_map[k]
        o = new_mesh_obj(f"{name}_{k}", bm, mat=mat)
        atlas_objs.append(o)
    shell_atlas_obj = c3d.prepare(atlas_objs, name=f"{name}_atlas", preserve_materials=True, copy=False)

    # Signboard mesh as dedicated mat_sign
    sign_bm = bmesh.new()
    bm_box(sign_bm, 0, Y_BAL - 0.06, H1 + 0.14, 2.75, 0.10, 0.84)
    sign_obj = new_mesh_obj(f"{name}_sign", sign_bm, mat=sign_mat)
    # Fit signboard UV cleanly to [0,1] on front face (-Y)
    apply_box_uv(sign_obj, "UVMap", tex_scale=1.0)
    set_uv_rect_for_mat(sign_obj, sign_mat.name, (0.01, 0.01, 0.99, 0.99), "UVMap", tile_repeat=None)

    extra_objs = [shell_atlas_obj, sign_obj]
    for k in ("glass", "glimpse"):
        if k in bms and len(bms[k].verts) > 0:
            o = new_mesh_obj(f"{name}_{k}", bms[k], mat=mat_map[k])
            apply_box_uv(o, "UVMap", tex_scale=0.5)
            if k == "glimpse":
                set_uv_rect_for_mat(o, mat_map[k].name, (0.01, 0.01, 0.99, 0.99), "UVMap", tile_repeat=None)
            extra_objs.append(o)
        elif k in bms:
            bms[k].free()

    return shell_atlas_obj, extra_objs


def build_room_enclosure(name, room_mat, shutter_mat, w=6.64, y_front=-4.20, y_back=4.20, h=3.35, door_w=2.40, door_h=2.72, has_ceiling=False):
    """Build 0N-trong interior room shell (tiled floor, 4 cutaway walls with 0.55m wainscot, open doorway + shutters; ceiling omitted by default)."""
    bms = {"floor": bmesh.new(), "wall": bmesh.new(), "wainscot": bmesh.new(), "shutter": bmesh.new()}
    if has_ceiling:
        bms["ceiling"] = bmesh.new()
    y_mid = 0.5 * (y_front + y_back)
    d = y_back - y_front
    z_fl = 0.12

    # Tiled floor slab (grid cells <= ~1.4m so plank UVs tile seamlessly without clamping/smudging)
    nx_f, ny_f = 5, 6
    cw, cd = w / nx_f, d / ny_f
    for ix in range(nx_f):
        for iy in range(ny_f):
            fx = -w * 0.5 + (ix + 0.5) * cw
            fy = y_front + (iy + 0.5) * cd
            bm_box(bms["floor"], fx, fy, z_fl - 0.06, cw, cd, 0.12)
    if has_ceiling:
        bm_box(bms["ceiling"], 0, y_mid, z_fl + h + 0.06, w, d, 0.12)
    # Back wall
    bm_box(bms["wainscot"], 0, y_back - 0.06, z_fl + 0.275, w, 0.12, 0.55)
    bm_box(bms["wall"], 0, y_back - 0.06, z_fl + 0.55 + (h - 0.55) * 0.5, w, 0.12, h - 0.55)
    # Left & Right walls
    for sx in (-w * 0.5 + 0.06, w * 0.5 - 0.06):
        bm_box(bms["wainscot"], sx, y_mid, z_fl + 0.275, 0.12, d, 0.55)
        bm_box(bms["wall"], sx, y_mid, z_fl + 0.55 + (h - 0.55) * 0.5, 0.12, d, h - 0.55)
    # Front wall flanking door_w x door_h opening
    pier_w = (w - door_w) * 0.5
    for sx in (-door_w * 0.5 - pier_w * 0.5, door_w * 0.5 + pier_w * 0.5):
        bm_box(bms["wainscot"], sx, y_front + 0.06, z_fl + 0.275, pier_w, 0.12, 0.55)
        bm_box(bms["wall"], sx, y_front + 0.06, z_fl + 0.55 + (h - 0.55) * 0.5, pier_w, 0.12, h - 0.55)
    # Lintel above door
    bm_box(bms["wall"], 0, y_front + 0.06, z_fl + door_h + (h - door_h) * 0.5, door_w + 0.1, 0.14, h - door_h)
    # Green doorway shutters folded inward/outward
    for sx in (-door_w * 0.5 - 0.05, door_w * 0.5 + 0.05):
        bm_box(bms["shutter"], sx, y_front + 0.16, z_fl + door_h * 0.5, 0.20, 0.34, door_h)
    bm_box(bms["shutter"], 0, y_front + 0.12, z_fl + door_h + 0.08, door_w + 0.4, 0.16, 0.16)

    return bms

