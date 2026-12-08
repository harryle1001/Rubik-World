"""Kit đá + vách + đá vôi + san hô + rạn đá ngầm 3D hoạt hình cho Pháo Hạm.

Chạy (Blender 5.3 không giao diện, Cycles GPU):
    "E:/Apps/Blender-5.3/blender.exe" -b --python Tools/art/dao_da.py -- Assets/Resources/Dao Tools/art/xem

Tuỳ chọn swarm theo 3 nhóm (mặc định dựng cả 15 vật):
    DAO_NHOM=vach | davoi | nho | all
"""
import bpy
import bmesh
import math
import os
import random
import sys
import time
import numpy as np
from mathutils import Vector, Matrix, noise

PHI = 1.61803398875
TERRACE_STEP = PHI * PHI  # 2.618034 m

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT_DIR = os.path.abspath(ARGS[0] if len(ARGS) >= 1 else "Assets/Resources/Dao")
XEM_DIR = os.path.abspath(ARGS[1] if len(ARGS) >= 2 else "Tools/art/xem")
XEM_TONG = os.path.join(os.path.dirname(os.path.normpath(XEM_DIR)), "xem_dao_da.jpg")
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(XEM_DIR, exist_ok=True)


# ───────────────────────────── màu sRGB → tuyến tính & bảng màu
def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_lin(h):
    h = h.lstrip("#")
    return tuple(srgb_to_lin(int(h[i:i + 2], 16) / 255.0) for i in (0, 2, 4))


def lerp3(a, b, t):
    t = max(0.0, min(1.0, t))
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


def clamp01(x):
    return 0.0 if x < 0.0 else 1.0 if x > 1.0 else x


def smoothstep(e0, e1, x):
    t = clamp01((x - e0) / (e1 - e0)) if e1 != e0 else 0.0
    return t * t * (3.0 - 2.0 * t)


PAL = {
    "vach_toi": hex_lin("#8F653E"),
    "vach_giua": hex_lin("#B98C5E"),
    "vach_sang": hex_lin("#E3C28E"),
    "vach_uot": hex_lin("#6B492C"),
    "vach_khe": hex_lin("#5C3F27"),
    "davoi_toi": hex_lin("#A69676"),
    "davoi_giua": hex_lin("#D8C9A6"),
    "davoi_sang": hex_lin("#F2E5C4"),
    "davoi_uot": hex_lin("#6E5D45"),
    "davoi_khe": hex_lin("#594935"),
    "da_toi": hex_lin("#8C6948"),
    "da_giua": hex_lin("#C29D72"),
    "da_sang": hex_lin("#E6CB9A"),
    "da_uot": hex_lin("#694E35"),
    "reu": hex_lin("#6FA84A"),
    "reu_sang": hex_lin("#8ECA5B"),
    "la_toi": hex_lin("#3E9E3A"),
    "la_giua": hex_lin("#5DBB3F"),
    "la_sang": hex_lin("#9BE05A"),
    "sanho_cam": hex_lin("#FF7A6B"),
    "sanho_vang": hex_lin("#FFB347"),
    "sanho_tim": hex_lin("#B86BFF"),
    "sanho_hong": hex_lin("#FF5E99"),
    "ran_ngam": hex_lin("#596858"),
    "ran_da": hex_lin("#9C7D5A"),
    "ran_bot": hex_lin("#FFF9ED"),
}


# ───────────────────────────── Cycles GPU (OPTIX -> CUDA, chỉ bật 4060)
def setup_cycles_gpu(samples=64):
    sc = bpy.context.scene
    prefs = bpy.context.preferences.addons["cycles"].preferences
    chosen = None
    for dtype in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = dtype
            prefs.get_devices()
            devs = [d for d in prefs.devices if "4060" in d.name]
            if devs:
                for d in prefs.devices:
                    d.use = ("4060" in d.name)
                chosen = dtype
                break
        except Exception:
            continue
    if chosen is None:
        raise RuntimeError("Không tìm thấy GPU RTX 4060 cho Cycles!")
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "Standard"
    return chosen


def ensure_mat_dat(with_col_attr=True, undo_fbx_double_gamma=False):
    mat = bpy.data.materials.get("Mat_Dat")
    if mat is None:
        mat = bpy.data.materials.new("Mat_Dat")
    if mat.node_tree is None:
        mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.85
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.25
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    if with_col_attr:
        attr = nt.nodes.new("ShaderNodeAttribute")
        attr.attribute_name = "Col"
        if undo_fbx_double_gamma:
            gam = nt.nodes.new("ShaderNodeGamma")
            gam.inputs["Gamma"].default_value = 1.0 / 2.2
            nt.links.new(attr.outputs["Color"], gam.inputs["Color"])
            nt.links.new(gam.outputs["Color"], bsdf.inputs["Base Color"])
        else:
            nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def assign_single_mat(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    for pg in obj.data.polygons:
        pg.material_index = 0


# ───────────────────────────── công cụ hình học & điêu khắc đá
def obj_from_bm(name, bm, mat=None, coll=None):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    (coll or bpy.context.scene.collection).objects.link(obj)
    if mat is not None:
        obj.data.materials.append(mat)
    return obj


def add_attr_float(bm_or_me, name, default_val=0.0):
    if isinstance(bm_or_me, bmesh.types.BMesh):
        lay = bm_or_me.verts.layers.float.get(name) or bm_or_me.verts.layers.float.new(name)
        for v in bm_or_me.verts:
            v[lay] = default_val
        return lay
    attr = bm_or_me.attributes.get(name) or bm_or_me.attributes.new(name=name, type="FLOAT", domain="POINT")
    attr.data.foreach_set("value", [default_val] * len(bm_or_me.vertices))
    return attr


def set_mesh_attr_const(me, name, val):
    attr = me.attributes.get(name) or me.attributes.new(name=name, type="FLOAT", domain="POINT")
    attr.data.foreach_set("value", [float(val)] * len(me.vertices))


def apply_mod(obj, mod):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=mod.name)


def tri_count(me):
    me.calc_loop_triangles()
    return len(me.loop_triangles)


def make_noise_tex(name, tex_type, scale, **kw):
    tex = bpy.data.textures.new(name, type=tex_type)
    tex.noise_scale = scale
    for k, v in kw.items():
        if hasattr(tex, k):
            setattr(tex, k, v)
    return tex


def apply_terrace_and_facets(obj, mode="vach", seed=0, step=TERRACE_STEP, step_in=0.55,
                             step_strength=0.68, flute_amp=0.45, z_floor=0.0):
    """Tạo mặt cắt tầng nấc bước 2,618 m + gân đứng kiểu vịnh đá vôi."""
    me = obj.data
    off = Vector((seed * 13.7, seed * 7.3, seed * 3.1))
    verts = me.vertices
    n = len(verts)
    cos = np.empty(n * 3, dtype=np.float32)
    verts.foreach_get("co", cos)
    cos = cos.reshape((n, 3))

    for i in range(n):
        x, y, z = float(cos[i, 0]), float(cos[i, 1]), float(cos[i, 2])
        p = Vector((x, y, z)) + off
        # gợn nhẹ đường tầng để tự nhiên, vẫn rõ lớp 2.618 m
        z_wave = 0.20 * noise.noise(Vector((p.x * 0.09, p.y * 0.09, 1.3)))
        zw = max(0.0, z - z_floor + z_wave)
        k = math.floor(zw / step)
        u = (zw / step) - k  # 0..1 trong mỗi tầng

        # nén đoạn [0..0.40] thành mặt thềm phẳng rõ, đoạn [0.40..1.0] thành vách dựng
        if u < 0.40:
            u_new = (u / 0.40) * 0.05
        else:
            u_new = 0.05 + ((u - 0.40) / 0.60) * 0.95
        z_t = z_floor + (k + u_new) * step - z_wave * 0.55
        z = z * (1.0 - step_strength) + z_t * step_strength

        # lùi giật cấp vào trong theo tầng & tạo gân đá đứng
        if mode == "vach":
            ledge_pull = k * step_in + smoothstep(0.0, 0.36, u) * (step_in * 0.65)
            # mặt lộ ra hướng -Y nên đẩy về +Y khi lên cao
            y += ledge_pull * 0.85
            flute = noise.noise(Vector((p.x * 0.24, p.y * 0.24, p.z * 0.045))) * flute_amp
            y += flute * 0.65
            x += flute * 0.28
        elif mode == "davoi":
            r = math.hypot(x, y)
            if r > 1e-4:
                nx, ny = x / r, y / r
                ang = math.atan2(y, x)
                rib = abs(math.sin(ang * 5.0 + noise.noise(Vector((x * 0.12, y * 0.12, seed))) * 1.4))
                radial_delta = -ledge_step_radial(k, u, step_in * 0.72) + (rib - 0.5) * flute_amp
                x += nx * radial_delta
                y += ny * radial_delta
        elif mode == "da":
            flute = noise.noise(Vector((p.x * 0.5, p.y * 0.5, p.z * 0.4))) * flute_amp
            z += flute * 0.25

        cos[i, 0] = x
        cos[i, 1] = y
        cos[i, 2] = max(z_floor, z) if z_floor >= 0.0 else z

    verts.foreach_set("co", cos.ravel())
    me.update()


def ledge_step_radial(k, u, amt):
    return (k * 0.35 + smoothstep(0.0, 0.25, u) * 0.45) * amt


def sculpt_rock_pipeline(obj, target_tris, voxel_size, voronoi_strength=0.45, voronoi_scale=2.8,
                         musgrave_strength=0.35, musgrave_scale=4.5, mode="vach", seed=0,
                         step_in=0.55, step_strength=0.70, flute_amp=0.45,
                         bevel_width=0.10, z_floor=0.0):
    """Đá: khối thô → Voronoi + Musgrave → voxel remesh → tầng nấc 2,618 m → decimate → bevel 2 đoạn."""
    # 1. Voxel remesh lần đầu để gộp các khối chồng lấn thành 1 khối kín
    rem = obj.modifiers.new("Remesh", "REMESH")
    rem.mode = "VOXEL"
    rem.voxel_size = voxel_size
    rem.adaptivity = 0.0
    apply_mod(obj, rem)

    # 2. Displace Voronoi (tạo mảng phẳng/khía đá) + Musgrave (lồi lõm tự nhiên)
    t_vor = make_noise_tex(f"Vor_{seed}", "VORONOI", voronoi_scale,
                           distance_metric="DISTANCE", minkowski_exponent=2.0)
    m_vor = obj.modifiers.new("DispVor", "DISPLACE")
    m_vor.texture = t_vor
    m_vor.texture_coords = "GLOBAL"
    m_vor.strength = voronoi_strength
    m_vor.mid_level = 0.5
    apply_mod(obj, m_vor)

    t_mus = make_noise_tex(f"Mus_{seed}", "MUSGRAVE", musgrave_scale,
                           musgrave_type="MULTIFRACTAL", dimension_max=1.6, lacunarity=2.1)
    m_mus = obj.modifiers.new("DispMus", "DISPLACE")
    m_mus.texture = t_mus
    m_mus.texture_coords = "GLOBAL"
    m_mus.strength = musgrave_strength
    m_mus.mid_level = 0.5
    apply_mod(obj, m_mus)

    # 3. Mặt cắt tầng nấc 2,618 m
    if step_strength > 0.0:
        apply_terrace_and_facets(obj, mode=mode, seed=seed, step=TERRACE_STEP,
                                 step_in=step_in, step_strength=step_strength,
                                 flute_amp=flute_amp, z_floor=z_floor)

    # 4. Voxel remesh nhẹ nếu mặt tự cắt, hoặc decimate thẳng về ngân sách (chừa chỗ cho bevel)
    pre_bevel_target = int(target_tris * 0.68) if bevel_width > 0 else target_tris
    cur = tri_count(obj.data)
    if cur > pre_bevel_target:
        dec = obj.modifiers.new("Decimate", "DECIMATE")
        dec.ratio = max(0.05, min(1.0, pre_bevel_target / float(cur)))
        apply_mod(obj, dec)

    # 5. Bevel 2 đoạn mềm cạnh
    if bevel_width > 0:
        bev = obj.modifiers.new("Bevel", "BEVEL")
        bev.width = bevel_width
        bev.segments = 2
        bev.limit_method = "ANGLE"
        bev.angle_limit = math.radians(32.0)
        bev.use_clamp_overlap = True
        apply_mod(obj, bev)

    # Bảo đảm không vượt ngân sách
    cur2 = tri_count(obj.data)
    if cur2 > target_tris:
        dec2 = obj.modifiers.new("DecimateCap", "DECIMATE")
        dec2.ratio = max(0.05, (target_tris * 0.96) / float(cur2))
        apply_mod(obj, dec2)

    for pg in obj.data.polygons:
        pg.use_smooth = True

    bpy.data.textures.remove(t_vor)
    bpy.data.textures.remove(t_mus)
    return obj


def clamp_z_bottom(obj, target_zmin=0.0):
    me = obj.data
    n = len(me.vertices)
    cos = np.empty(n * 3, dtype=np.float32)
    me.vertices.foreach_get("co", cos)
    cos = cos.reshape((n, 3))
    zmin = float(cos[:, 2].min())
    cos[:, 2] += (target_zmin - zmin)
    me.vertices.foreach_set("co", cos.ravel())
    me.update()


# ───────────────────────────── bụi cây hoạt hình (alpha lay ở lá)
def create_bush_cluster_bm(bm, center, radius, rng, sway_max=0.90, zone_val=1.0, lobes=4, subdiv=1):
    """Dựng 1 cụm bụi cây mềm từ nhiều khối cầu dẹt chồng nhau; trả về số đỉnh."""
    lay_zone = bm.verts.layers.float.get("Zone") or bm.verts.layers.float.new("Zone")
    lay_sway = bm.verts.layers.float.get("Sway") or bm.verts.layers.float.new("Sway")
    c = Vector(center)
    for li in range(lobes):
        ang = rng.uniform(0, math.tau)
        dist = radius * (0.0 if li == 0 else rng.uniform(0.32, 0.72))
        r_lobe = radius * (0.85 if li == 0 else rng.uniform(0.52, 0.78))
        dz = r_lobe * (0.35 if li == 0 else rng.uniform(0.05, 0.42))
        pos = c + Vector((math.cos(ang) * dist, math.sin(ang) * dist, dz))
        res = bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=r_lobe)
        verts = res["verts"]
        sx = rng.uniform(0.90, 1.18)
        sy = rng.uniform(0.90, 1.18)
        sz = rng.uniform(0.68, 0.92)
        for v in verts:
            local = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
            # nhăn nhẹ từng múi lá
            n_off = noise.noise((pos + local) * 0.85) * 0.16 * r_lobe
            local += local.normalized() * n_off if local.length > 1e-4 else Vector()
            v.co = pos + local
            # độ lay = 0 ở đáy tiếp xúc đá → sway_max ở rìa/ngọn bụi
            rel_h = clamp01((local.z + r_lobe * 0.65) / (r_lobe * 1.45))
            radial = clamp01(Vector((local.x, local.y, 0.0)).length / max(r_lobe, 1e-4))
            sway = clamp01((0.65 * rel_h + 0.35 * radial) * sway_max)
            if rel_h < 0.15:
                sway = 0.0
            v[lay_zone] = zone_val
            v[lay_sway] = sway


def merge_bushes_onto(rock_obj, bush_specs, rng, sway_max=0.90, subdiv=1):
    """Gộp các bụi cây vào lưới đá (giữ thuộc tính Zone và Sway)."""
    me_r = rock_obj.data
    set_mesh_attr_const(me_r, "Zone", 0.0)
    set_mesh_attr_const(me_r, "Sway", 0.0)
    if not bush_specs:
        return rock_obj

    bm = bmesh.new()
    bm.verts.layers.float.new("Zone")
    bm.verts.layers.float.new("Sway")
    for pos, rad, lobes in bush_specs:
        create_bush_cluster_bm(bm, pos, rad, rng, sway_max=sway_max, zone_val=1.0, lobes=lobes, subdiv=subdiv)

    bush_obj = obj_from_bm("Tmp_Bushes", bm, mat=me_r.materials[0] if me_r.materials else None)
    for pg in bush_obj.data.polygons:
        pg.use_smooth = True

    bpy.ops.object.select_all(action="DESELECT")
    rock_obj.select_set(True)
    bush_obj.select_set(True)
    bpy.context.view_layer.objects.active = rock_obj
    bpy.ops.object.join()
    return rock_obj


# ───────────────────────────── Bake AO Cycles GPU → thuộc tính Col
def bake_ao_gpu_to_col(obj, color_fn, samples=32, res=512, add_ground_plane=True):
    """Bake AO bằng Cycles GPU rồi lấy mẫu vào màu đỉnh Col (FLOAT_COLOR, CORNER, tuyến tính)."""
    t0 = time.time()
    sc = bpy.context.scene
    setup_cycles_gpu(samples=samples)

    # Tạm thời ẩn các object khác nếu có để không che AO giả
    hidden = []
    for o in list(sc.objects):
        if o != obj and o.type == "MESH" and not o.hide_render:
            o.hide_render = True
            hidden.append(o)

    ground = None
    if add_ground_plane:
        bpy.ops.mesh.primitive_plane_add(size=140.0, location=(0.0, 0.0, -0.01))
        ground = bpy.context.active_object
        gmat = bpy.data.materials.new("Tmp_Ground")
        ground.data.materials.append(gmat)

    # UV Smart Project cho lưới đã decimate
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    if not obj.data.uv_layers:
        obj.data.uv_layers.new(name="UV_AO")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.025)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Chuẩn bị ảnh tạm trong node tree của Mat_Dat
    mat = obj.data.materials[0]
    nt = mat.node_tree
    img = bpy.data.images.new("Tmp_AO_Bake", width=res, height=res)
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    tex_node.image = img
    for n in nt.nodes:
        n.select = False
    tex_node.select = True
    nt.nodes.active = tex_node

    sc.cycles.bake_type = "AO"
    if sc.world is None:
        sc.world = bpy.data.worlds.new("BakeWorld")
    sc.world.light_settings.distance = 8.0
    bpy.ops.object.bake(type="AO", margin=4)
    bake_sec = time.time() - t0

    # Đọc ảnh AO vào mảng numpy (res, res, 4)
    pix = np.empty(res * res * 4, dtype=np.float32)
    img.pixels.foreach_get(pix)
    pix = pix.reshape((res, res, 4))

    nt.nodes.remove(tex_node)
    bpy.data.images.remove(img)
    if ground is not None:
        gdata = ground.data
        bpy.data.objects.remove(ground, do_unlink=True)
        bpy.data.meshes.remove(gdata)
        bpy.data.materials.remove(bpy.data.materials["Tmp_Ground"])
    for o in hidden:
        o.hide_render = False

    # Chuyển kết quả AO + phân vùng màu → Col (FLOAT_COLOR, CORNER, tuyến tính)
    me = obj.data
    me.calc_tangents() if False else None
    n_verts = len(me.vertices)
    n_loops = len(me.loops)

    v_co = np.empty(n_verts * 3, dtype=np.float32)
    me.vertices.foreach_get("co", v_co)
    v_co = v_co.reshape((n_verts, 3))

    v_no = np.empty(n_verts * 3, dtype=np.float32)
    me.vertices.foreach_get("normal", v_no)
    v_no = v_no.reshape((n_verts, 3))

    z_attr = me.attributes.get("Zone")
    v_zone = np.zeros(n_verts, dtype=np.float32)
    if z_attr is not None:
        z_attr.data.foreach_get("value", v_zone)

    s_attr = me.attributes.get("Sway")
    v_sway = np.zeros(n_verts, dtype=np.float32)
    if s_attr is not None:
        s_attr.data.foreach_get("value", v_sway)

    loop_vidx = np.empty(n_loops, dtype=np.int32)
    me.loops.foreach_get("vertex_index", loop_vidx)

    uv_layer = me.uv_layers.active
    uvs = np.empty(n_loops * 2, dtype=np.float32)
    uv_layer.data.foreach_get("uv", uvs)
    uvs = uvs.reshape((n_loops, 2))

    # Tra cứu AO theo UV
    ui = np.clip((uvs[:, 0] % 1.0) * (res - 1), 0, res - 1).astype(np.int32)
    vi = np.clip((uvs[:, 1] % 1.0) * (res - 1), 0, res - 1).astype(np.int32)
    ao_vals = pix[vi, ui, 0]

    # Tạo Col FLOAT_COLOR CORNER
    while me.color_attributes:
        me.color_attributes.remove(me.color_attributes[0])
    col_attr = me.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="CORNER")
    out_rgba = np.empty((n_loops, 4), dtype=np.float32)

    zmin = float(v_co[:, 2].min())
    zmax = float(v_co[:, 2].max())
    for li in range(n_loops):
        vi_vert = int(loop_vidx[li])
        co = v_co[vi_vert]
        no = v_no[vi_vert]
        ao = float(ao_vals[li])
        zone = float(v_zone[vi_vert])
        sway = float(v_sway[vi_vert])
        r, g, b, a = color_fn(co, no, ao, zone, sway, zmin, zmax)
        out_rgba[li, 0] = r
        out_rgba[li, 1] = g
        out_rgba[li, 2] = b
        out_rgba[li, 3] = a

    col_attr.data.foreach_set("color", out_rgba.ravel())

    # Xoá các attribute tạm & UV tạm nếu không cần
    for tmp_name in ("Zone", "Sway"):
        a = me.attributes.get(tmp_name)
        if a is not None:
            me.attributes.remove(a)
    me.update()
    return bake_sec


# ───────────────────────────── hàm tô màu đỉnh theo từng dòng kit
def color_rock_factory(style="vach", seed=0):
    if style == "davoi":
        c_khe, c_toi, c_giua, c_sang, c_uot = (
            PAL["davoi_khe"], PAL["davoi_toi"], PAL["davoi_giua"], PAL["davoi_sang"], PAL["davoi_uot"]
        )
    elif style == "da":
        c_khe, c_toi, c_giua, c_sang, c_uot = (
            PAL["vach_khe"], PAL["da_toi"], PAL["da_giua"], PAL["da_sang"], PAL["da_uot"]
        )
    else:
        c_khe, c_toi, c_giua, c_sang, c_uot = (
            PAL["vach_khe"], PAL["vach_toi"], PAL["vach_giua"], PAL["vach_sang"], PAL["vach_uot"]
        )

    def fn(co, no, ao, zone, sway, zmin, zmax):
        x, y, z = float(co[0]), float(co[1]), float(co[2])
        nz = float(no[2])
        h_span = max(1.0, zmax - zmin)
        ht = clamp01((z - zmin) / h_span)

        if zone >= 0.5:  # Bụi cây / tán lá
            sun_t = clamp01(0.42 + 0.58 * nz) * (0.45 + 0.55 * ao)
            c = lerp3(PAL["la_toi"], PAL["la_giua"], clamp01(sun_t * 1.2))
            if sun_t > 0.55:
                c = lerp3(c, PAL["la_sang"], (sun_t - 0.55) / 0.45)
            # Làm tối khe sâu bên trong bụi cây
            c = lerp3(PAL["la_toi"], c, 0.38 + 0.62 * ao)
            return (*c, clamp01(sway))

        # Đá: gradient sáng theo độ cao & hướng lên trên + AO khe
        n_var = noise.noise(Vector((x * 0.25 + seed, y * 0.25, z * 0.25))) * 0.5 + 0.5
        up_lit = clamp01(0.28 + 0.48 * ht + 0.36 * max(0.0, nz) + (n_var - 0.5) * 0.16)
        c = lerp3(c_toi, c_giua, clamp01(up_lit * 1.4))
        if up_lit > 0.52:
            c = lerp3(c, c_sang, (up_lit - 0.52) / 0.48)

        # Vệt rêu xanh ở mặt trên tầng nấc (loang từng mảng tự nhiên, không kẻ sọc đều)
        moss_h = smoothstep(1.6, 2.8, z) if zmax > 3.5 else smoothstep(0.3, 0.9, z)
        moss_slope = smoothstep(0.62, 0.86, nz)
        moss_patch = smoothstep(0.46, 0.74, noise.noise(Vector((x * 0.22, y * 0.22, z * 0.14 + seed))) * 0.5 + 0.5)
        moss_w = moss_h * moss_slope * moss_patch
        if moss_w > 0.02:
            c_moss = lerp3(PAL["reu"], PAL["reu_sang"], clamp01(n_var))
            c = lerp3(c, c_moss, moss_w * 0.90)

        # Vệt ướt sẫm 0–1.6 m sát mặt nước
        wet_top = min(1.618, zmax * 0.42)
        if z < wet_top:
            wet_w = (1.0 - smoothstep(0.0, wet_top, z)) * 0.82
            c = lerp3(c, c_uot, wet_w)

        # AO tối ở chân & khe hốc (tương phản rõ để nổi bật tầng nấc)
        ao_shaped = clamp01(0.14 + 0.86 * (ao ** 1.55))
        c = lerp3(c_khe, c, ao_shaped)
        return (*c, 0.0)

    return fn


def color_sanho_factory(palette_order, seed=0):
    def fn(co, no, ao, zone, sway, zmin, zmax):
        x, y, z = float(co[0]), float(co[1]), float(co[2])
        nz = float(no[2])
        n_var = noise.noise(Vector((x * 0.65 + seed, y * 0.65, z * 0.65))) * 0.5 + 0.5
        if zone < 0.5:
            # Gốc đá ngầm chìm tới -4.2 m
            t = clamp01((z - zmin) / max(1.0, zmax - zmin))
            c = lerp3(PAL["ran_ngam"], PAL["ran_da"], t * 0.85)
            c = lerp3(PAL["davoi_khe"], c, 0.32 + 0.68 * ao)
            return (*c, 0.0)

        idx = min(len(palette_order) - 1, max(0, int(round(zone)) - 1))
        base_c = palette_order[idx]
        tip_c = lerp3(base_c, (1.0, 0.92, 0.85), 0.38)
        tip_t = clamp01(0.30 + 0.45 * max(0.0, nz) + 0.30 * n_var)
        c = lerp3(base_c, tip_c, tip_t)
        c = lerp3((base_c[0] * 0.35, base_c[1] * 0.28, base_c[2] * 0.35), c, 0.35 + 0.65 * ao)
        return (*c, clamp01(sway))

    return fn


def color_ran_fn(co, no, ao, zone, sway, zmin, zmax):
    x, y, z = float(co[0]), float(co[1]), float(co[2])
    nz = float(no[2])
    n_foam = noise.noise(Vector((x * 0.55, y * 0.55, z * 0.8))) * 0.16
    zf = z + n_foam

    if z < -0.25:
        t = clamp01((z - zmin) / max(0.5, -0.25 - zmin))
        c = lerp3(PAL["ran_ngam"], PAL["ran_da"], t * 0.8)
    else:
        c = lerp3(PAL["vach_uot"], PAL["vach_giua"], clamp01((z - 0.1) / 0.8))
        if nz > 0.55:
            c = lerp3(c, PAL["reu"], 0.45)

    # Dải bọt trắng ở mép nước z ≈ 0
    foam_band = 1.0 - smoothstep(0.08, 0.36, abs(zf))
    foam_w = clamp01(foam_band * (0.72 + 0.28 * clamp01(nz + 0.4)))
    c = lerp3(PAL["vach_khe"], c, 0.35 + 0.65 * ao)
    c = lerp3(c, PAL["ran_bot"], foam_w)
    return (*c, 0.0)


# ───────────────────────────── dựng từng nhóm vật thể
def _build_vach_base(name, H, arc_len, arc_deg, thick, seed, mat):
    """Khối vách đá cong cung 60–90°, mặt lộ ra quay -Y, lưng +Y áp vào đảo."""
    rng = random.Random(seed)
    arc_rad = math.radians(arc_deg)
    R = arc_len / arc_rad
    # Tâm cung ở (0, +R_center, 0) sao cho đỉnh giữa mặt trước gần y = -thick/2
    cy = R

    bm = bmesh.new()
    segs_u = 28
    segs_v = 14
    rib_freq = rng.uniform(4.5, 6.5)
    rib_phase = rng.uniform(0.0, math.tau)

    # Tạo lưới khối vách đặc cong + bậc giật cấp
    grid_front = []
    grid_back = []
    for iv in range(segs_v + 1):
        tv = iv / segs_v
        z = tv * H
        taper = tv * (H * 0.14)  # đỉnh nghiêng giật lùi nhẹ về phía đảo (+Y)
        row_f = []
        row_b = []
        for iu in range(segs_u + 1):
            tu = iu / segs_u - 0.5
            ang = tu * arc_rad
            # hai đầu vách thấp dần tự nhiên để cắm vào bờ đảo
            end_drop = smoothstep(0.32, 0.50, abs(tu))
            z_local = z * (1.0 - 0.38 * end_drop)
            # gân vách dọc lồi ra ở mặt trước (-Y)
            rib = 0.9 * math.sin(tu * rib_freq * math.pi + rib_phase) + 0.55 * math.cos(tu * 11.0 - rib_phase)
            r_out = R + thick * 0.5 - taper * 0.55 + rib * (1.0 - end_drop * 0.6)
            r_in = R - thick * 0.5 + taper * 0.35

            sx = math.sin(ang)
            sy = -math.cos(ang)  # trung tâm ang=0 hướng -Y
            vf = bm.verts.new((sx * r_out, cy + sy * r_out, z_local))
            vb = bm.verts.new((sx * r_in, cy + sy * r_in, z_local))
            row_f.append(vf)
            row_b.append(vb)
        grid_front.append(row_f)
        grid_back.append(row_b)

    for iv in range(segs_v):
        for iu in range(segs_u):
            bm.faces.new((grid_front[iv][iu], grid_front[iv][iu + 1],
                          grid_front[iv + 1][iu + 1], grid_front[iv + 1][iu]))
            bm.faces.new((grid_back[iv][iu + 1], grid_back[iv][iu],
                          grid_back[iv + 1][iu], grid_back[iv + 1][iu + 1]))
    # Nắp đáy, nắp đỉnh, hai đầu hông
    for iu in range(segs_u):
        bm.faces.new((grid_back[0][iu], grid_back[0][iu + 1],
                      grid_front[0][iu + 1], grid_front[0][iu]))
        bm.faces.new((grid_front[segs_v][iu], grid_front[segs_v][iu + 1],
                      grid_back[segs_v][iu + 1], grid_back[segs_v][iu]))
    for iv in range(segs_v):
        bm.faces.new((grid_back[iv][0], grid_front[iv][0],
                      grid_front[iv + 1][0], grid_back[iv + 1][0]))
        bm.faces.new((grid_front[iv][segs_u], grid_back[iv][segs_u],
                      grid_back[iv + 1][segs_u], grid_front[iv + 1][segs_u]))

    # Thêm các trụ đá phụ ôm sát chân & sườn vách để có nhiều tầng khối
    n_spurs = 5
    for si in range(n_spurs):
        tu = (si + 0.5) / n_spurs - 0.5 + rng.uniform(-0.04, 0.04)
        ang = tu * arc_rad * 0.82
        sx, sy = math.sin(ang), -math.cos(ang)
        h_spur = H * rng.uniform(0.32, 0.72)
        r_spur = R + thick * 0.42
        px, py = sx * r_spur, cy + sy * r_spur
        res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
        sx_s = rng.uniform(2.8, 4.4)
        sy_s = rng.uniform(2.2, 3.6)
        sz_s = h_spur * 0.55
        mat_s = Matrix.Translation((px, py, sz_s * 0.85)) @ Matrix.Rotation(ang, 4, "Z") @ Matrix.Diagonal((sx_s, sy_s, sz_s, 1))
        bmesh.ops.transform(bm, matrix=mat_s, verts=res["verts"])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from_bm(name, bm, mat=mat)


def _sample_vach_bushes(obj, H, count, rng):
    """Chọn các điểm mặt trên đỉnh vách (trải đều trái-giữa-phải) và thềm phẳng hướng -Y."""
    me = obj.data
    cands_top = []
    cands_ledge = []
    for p in me.polygons:
        c = p.center
        if c.z > H * 0.78 and p.normal.z > 0.55:
            cands_top.append((c.copy(), p.area))
        elif 2.5 < c.z <= H * 0.78 and p.normal.z > 0.78 and c.y < 3.5:
            cands_ledge.append((c.copy(), p.area))

    chosen = []
    # Rải đều mũ cây dọc theo toàn bộ chiều dài đỉnh vách từ trái sang phải
    n_top = max(5, (count * 2) // 3)
    if cands_top:
        cands_top.sort(key=lambda item: item[0].x)
        xmin, xmax = cands_top[0][0].x, cands_top[-1][0].x
        for bi in range(n_top):
            tx = xmin + (xmax - xmin) * ((bi + 0.5) / n_top)
            near = [pt for pt, _ in cands_top if abs(pt.x - tx) < (xmax - xmin) / max(1, n_top) * 0.85]
            pt = rng.choice(near) if near else min(cands_top, key=lambda it: abs(it[0].x - tx))[0]
            rad = rng.uniform(1.7, 2.7)
            chosen.append((pt + Vector((0, 0.25, rad * 0.14)), rad, 3))

    # Vài bụi cây bám thềm tầng nấc thật phẳng
    rng.shuffle(cands_ledge)
    min_ledge = max(3.2, H * 0.20)
    for pt, _ in cands_ledge:
        if len(chosen) >= count:
            break
        if any((pt - q[0]).length < min_ledge for q in chosen):
            continue
        rad = rng.uniform(1.05, 1.65)
        chosen.append((pt + Vector((0, 0.35, rad * 0.10)), rad, 3))
    return chosen


def build_vach(name, H, arc_len, arc_deg, thick, rock_tris, bush_count, seed):
    mat = ensure_mat_dat(True)
    rng = random.Random(seed)
    obj = _build_vach_base(name, H, arc_len, arc_deg, thick, seed, mat)
    sculpt_rock_pipeline(
        obj, target_tris=rock_tris, voxel_size=max(0.38, H / 56.0),
        voronoi_strength=0.72, voronoi_scale=3.2,
        musgrave_strength=0.45, musgrave_scale=5.0,
        mode="vach", seed=seed, step_in=0.78, step_strength=0.84,
        flute_amp=0.68, bevel_width=0.11, z_floor=0.0,
    )
    clamp_z_bottom(obj, 0.0)
    bushes = _sample_vach_bushes(obj, H, bush_count, rng)
    merge_bushes_onto(obj, bushes, rng, sway_max=0.92, subdiv=2)
    clamp_z_bottom(obj, 0.0)
    bake_sec = bake_ao_gpu_to_col(obj, color_rock_factory("vach", seed), samples=32, res=512, add_ground_plane=True)
    return obj, bake_sec


def tao_vach_a():
    return build_vach("Dao_Vach_A", H=29.03, arc_len=46.0, arc_deg=82.0, thick=6.85,
                      rock_tris=7200, bush_count=12, seed=101)


def tao_vach_b():
    return build_vach("Dao_Vach_B", H=17.94, arc_len=36.0, arc_deg=72.0, thick=6.85,
                      rock_tris=7000, bush_count=10, seed=102)


def tao_vach_c():
    return build_vach("Dao_Vach_C", H=11.09, arc_len=29.03, arc_deg=62.0, thick=6.85,
                      rock_tris=6800, bush_count=8, seed=103)


def _build_davoi_base(name, H, max_diam, seed, mat):
    """Cột đá vôi kiểu vịnh: chân khoét sóng lõm, thân thắt eo, gân dọc."""
    rng = random.Random(seed)
    R = max_diam * 0.5
    bm = bmesh.new()
    segs_r = 24
    segs_z = 28
    lean_x = rng.uniform(-0.06, 0.06) * H
    lean_y = rng.uniform(-0.04, 0.04) * H

    rings = []
    for iz in range(segs_z + 1):
        t = iz / segs_z
        z = t * H
        # Đường kính cột: chân loe -> khoét sóng lõm sâu (z~0.8-3.0m) -> phình bụng -> thắt eo (t~0.52) -> vai -> chỏm
        notch_h = min(3.2, H * 0.13)
        notch = 1.0 - 0.40 * math.exp(-((z - notch_h * 0.65) / (notch_h * 0.52)) ** 2)
        base_flare = 1.0 + 0.12 * math.exp(-(z / 0.85) ** 2)
        waist = 1.0 - 0.38 * math.exp(-((t - 0.52) / 0.18) ** 2)
        shoulder = 1.0 + 0.12 * math.exp(-((t - 0.80) / 0.12) ** 2)
        crown_cap = 1.0 - 0.55 * smoothstep(0.86, 1.0, t)
        if t > 0.98:
            crown_cap = 0.16

        r_z = R * base_flare * notch * waist * shoulder * crown_cap
        cx = lean_x * math.sin(t * math.pi * 0.85)
        cy = lean_y * math.sin(t * math.pi * 0.85)

        ring = []
        for ir in range(segs_r):
            ang = ir * math.tau / segs_r
            # méo bất đối xứng tự nhiên + các mũi gân dọc
            asym = 1.0 + 0.14 * math.cos(ang * 2.0 + seed) + 0.10 * math.sin(ang * 3.0 - seed * 0.5)
            flute = 1.0 + 0.09 * math.cos(ang * 6.0 + t * 1.6)
            rr = max(0.35, r_z * asym * flute)
            ring.append(bm.verts.new((cx + math.cos(ang) * rr, cy + math.sin(ang) * rr, z)))
        rings.append(ring)

    for iz in range(segs_z):
        a, b = rings[iz], rings[iz + 1]
        for ir in range(segs_r):
            ir1 = (ir + 1) % segs_r
            bm.faces.new((a[ir], a[ir1], b[ir1], b[ir]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

    # Thêm 2 trụ phụ thấp ôm quanh chân cột (bắt đầu từ trên mực khoét sóng để không lấp vết sóng)
    for si in range(2):
        ang = rng.uniform(0, math.tau)
        dist = R * rng.uniform(0.58, 0.80)
        res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
        sh = H * rng.uniform(0.18, 0.30)
        sr = R * rng.uniform(0.30, 0.42)
        m = Matrix.Translation((math.cos(ang) * dist, math.sin(ang) * dist, sh * 0.55 + 1.8)) @ Matrix.Diagonal((sr, sr, sh * 0.45, 1))
        bmesh.ops.transform(bm, matrix=m, verts=res["verts"])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj_from_bm(name, bm, mat=mat)


def _sample_davoi_bushes(obj, H, max_diam, rng):
    me = obj.data
    top_pts = [p.center.copy() for p in me.polygons if p.center.z > H * 0.82 and p.normal.z > 0.35]
    ledge_pts = [p.center.copy() for p in me.polygons if H * 0.30 < p.center.z < H * 0.78 and p.normal.z > 0.65]
    rng.shuffle(top_pts)
    rng.shuffle(ledge_pts)

    chosen = []
    min_d = max_diam * 0.16
    for pt in top_pts:
        if len(chosen) >= 5:
            break
        if any((pt - q[0]).length < min_d for q in chosen):
            continue
        rad = rng.uniform(max_diam * 0.16, max_diam * 0.25)
        chosen.append((pt + Vector((0, 0, rad * 0.22)), rad, 3))
    # Đảm bảo chỏm đỉnh luôn có tán cây dày
    if top_pts:
        top_max = max(top_pts, key=lambda p: p.z)
        chosen.append((top_max + Vector((0, 0, max_diam * 0.08)), max_diam * 0.26, 4))

    ledge_added = 0
    for pt in ledge_pts:
        if ledge_added >= 3:
            break
        if any((pt - q[0]).length < min_d * 1.2 for q in chosen):
            continue
        rad = rng.uniform(max_diam * 0.09, max_diam * 0.15)
        chosen.append((pt + Vector((0, 0, rad * 0.2)), rad, 2))
        ledge_added += 1
    return chosen


def build_davoi(name, H, max_diam, rock_tris, seed):
    mat = ensure_mat_dat(True)
    rng = random.Random(seed)
    obj = _build_davoi_base(name, H, max_diam, seed, mat)
    sculpt_rock_pipeline(
        obj, target_tris=rock_tris, voxel_size=max(0.32, H / 68.0),
        voronoi_strength=0.65, voronoi_scale=3.0,
        musgrave_strength=0.42, musgrave_scale=4.2,
        mode="davoi", seed=seed, step_in=0.65, step_strength=0.76,
        flute_amp=0.62, bevel_width=0.10, z_floor=0.0,
    )
    clamp_z_bottom(obj, 0.0)
    bushes = _sample_davoi_bushes(obj, H, max_diam, rng)
    merge_bushes_onto(obj, bushes, rng, sway_max=0.90, subdiv=2)
    clamp_z_bottom(obj, 0.0)
    bake_sec = bake_ao_gpu_to_col(obj, color_rock_factory("davoi", seed), samples=32, res=512, add_ground_plane=True)
    return obj, bake_sec


def tao_davoi_a():
    return build_davoi("Dao_DaVoi_A", H=47.0, max_diam=17.94, rock_tris=7400, seed=201)


def tao_davoi_b():
    return build_davoi("Dao_DaVoi_B", H=29.03, max_diam=14.0, rock_tris=7200, seed=202)


def tao_davoi_c():
    return build_davoi("Dao_DaVoi_C", H=17.94, max_diam=11.09, rock_tris=6800, seed=203)


def build_da(name, diam, target_tris, seed):
    """Tảng đá bờ lẻ, tròn trịa, có rêu; 1.6 / 2.6 / 4.2 / 6.8 m."""
    mat = ensure_mat_dat(True)
    rng = random.Random(seed)
    bm = bmesh.new()
    rx, ry, rz = diam * 0.50, diam * rng.uniform(0.40, 0.48), diam * rng.uniform(0.32, 0.38)
    res = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0, 0, rz * 0.72)) @ Matrix.Diagonal((rx, ry, rz, 1)), verts=res["verts"])
    # Khối đá phụ gối cạnh tạo dáng tự nhiên
    for k in range(2):
        ang = rng.uniform(0, math.tau)
        off = Vector((math.cos(ang) * rx * 0.48, math.sin(ang) * ry * 0.48, rz * 0.45))
        s = rng.uniform(0.45, 0.65)
        r2 = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
        bmesh.ops.transform(bm, matrix=Matrix.Translation(off) @ Matrix.Diagonal((rx * s, ry * s, rz * s, 1)), verts=r2["verts"])
    # Cắt phẳng đáy để bám mặt đất z = 0
    for v in bm.verts:
        if v.co.z < 0.0:
            v.co.z *= 0.15
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = obj_from_bm(name, bm, mat=mat)

    sculpt_rock_pipeline(
        obj, target_tris=target_tris, voxel_size=max(0.06, diam / 26.0),
        voronoi_strength=diam * 0.095, voronoi_scale=max(0.8, diam * 0.45),
        musgrave_strength=diam * 0.055, musgrave_scale=max(1.1, diam * 0.7),
        mode="da", seed=seed, step_in=0.35, step_strength=0.45 if diam > 3.5 else 0.15,
        flute_amp=diam * 0.07, bevel_width=max(0.03, diam * 0.018), z_floor=0.0,
    )
    clamp_z_bottom(obj, 0.0)
    set_mesh_attr_const(obj.data, "Zone", 0.0)
    set_mesh_attr_const(obj.data, "Sway", 0.0)
    bake_sec = bake_ao_gpu_to_col(obj, color_rock_factory("da", seed), samples=32, res=512, add_ground_plane=True)
    return obj, bake_sec


def tao_da_a():
    return build_da("Dao_Da_A", diam=1.618, target_tris=1100, seed=301)


def tao_da_b():
    return build_da("Dao_Da_B", diam=2.618, target_tris=1600, seed=302)


def tao_da_c():
    return build_da("Dao_Da_C", diam=4.236, target_tris=2400, seed=303)


def tao_da_d():
    return build_da("Dao_Da_D", diam=6.854, target_tris=3400, seed=304)


# ───────────────────────────── San hô (A: sừng hươu, B: não, C: quạt), gốc chìm tới -4.2 m
def _add_tube_branch(bm, pts, r0, r1, segs, zone_val, sway_max):
    lay_zone = bm.verts.layers.float.get("Zone") or bm.verts.layers.float.new("Zone")
    lay_sway = bm.verts.layers.float.get("Sway") or bm.verts.layers.float.new("Sway")
    rings = []
    n_pts = len(pts)
    for i, p in enumerate(pts):
        t = i / max(1, n_pts - 1)
        r = r0 + (r1 - r0) * t
        if i == 0:
            tangent = (pts[1] - pts[0]).normalized()
        elif i == n_pts - 1:
            tangent = (pts[-1] - pts[-2]).normalized()
        else:
            tangent = (pts[i + 1] - pts[i - 1]).normalized()
        ref = Vector((1, 0, 0)) if abs(tangent.x) < 0.85 else Vector((0, 1, 0))
        u = tangent.cross(ref).normalized()
        v = tangent.cross(u).normalized()
        ring = []
        for s in range(segs):
            a = s * math.tau / segs
            vert = bm.verts.new(p + (u * math.cos(a) + v * math.sin(a)) * r)
            vert[lay_zone] = zone_val
            vert[lay_sway] = sway_max * t
            ring.append(vert)
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for s in range(segs):
            s1 = (s + 1) % segs
            bm.faces.new((a[s], a[s1], b[s1], b[s]))
    # Nắp tròn đầu nhánh
    tip_c = pts[-1] + (pts[-1] - pts[-2]).normalized() * (r1 * 0.7)
    tip_v = bm.verts.new(tip_c)
    tip_v[lay_zone] = zone_val
    tip_v[lay_sway] = sway_max
    for s in range(segs):
        s1 = (s + 1) % segs
        bm.faces.new((rings[-1][s], rings[-1][s1], tip_v))
    bm.faces.new(list(reversed(rings[0])))


def _make_coral_pedestal(name, diam, seed, mat):
    """Đế đá san hô thuôn nhỏ dần khi chìm xuống z = -4.2 m, đỉnh đế rộng ở z = -1.25 m."""
    rng = random.Random(seed)
    bm = bmesh.new()
    rx, ry = diam * 0.40, diam * 0.38
    rings = []
    zs = [-4.20, -3.20, -2.20, -1.55, -1.20]
    scales = [0.42, 0.62, 0.82, 0.94, 0.84]
    segs = 14
    for z, sc in zip(zs, scales):
        ring = []
        for s in range(segs):
            a = s * math.tau / segs
            wob = 1.0 + 0.18 * math.sin(a * 3.0 + seed) + 0.12 * math.cos(a * 5.0 - z)
            ring.append(bm.verts.new((math.cos(a) * rx * sc * wob, math.sin(a) * ry * sc * wob, z)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for s in range(segs):
            s1 = (s + 1) % segs
            bm.faces.new((a[s], a[s1], b[s1], b[s]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = obj_from_bm(name, bm, mat=mat)
    sculpt_rock_pipeline(
        obj, target_tris=1200, voxel_size=0.30,
        voronoi_strength=0.45, voronoi_scale=1.6,
        musgrave_strength=0.32, musgrave_scale=2.2,
        mode="da", seed=seed, step_strength=0.0,
        flute_amp=0.20, bevel_width=0.06, z_floor=-4.2,
    )
    clamp_z_bottom(obj, -4.2)
    set_mesh_attr_const(obj.data, "Zone", 0.0)
    set_mesh_attr_const(obj.data, "Sway", 0.0)
    return obj


def _join_coral_bm_onto(pedestal, bm_coral, mat):
    coral_obj = obj_from_bm("Tmp_Coral", bm_coral, mat=mat)
    for pg in coral_obj.data.polygons:
        pg.use_smooth = True
    bpy.ops.object.select_all(action="DESELECT")
    pedestal.select_set(True)
    coral_obj.select_set(True)
    bpy.context.view_layer.objects.active = pedestal
    bpy.ops.object.join()
    return pedestal


def tao_sanho_a():
    """San hô sừng hươu (cam/hồng) + cụm não nhỏ, đk ~4,24 m, gốc chìm -4,2 m."""
    mat = ensure_mat_dat(True)
    rng = random.Random(401)
    obj = _make_coral_pedestal("Dao_SanHo_A", 4.236, 401, mat)
    bm = bmesh.new()
    bm.verts.layers.float.new("Zone")
    bm.verts.layers.float.new("Sway")

    # 13 nhánh sừng hươu toả rộng, phân nhánh đôi
    for i in range(13):
        ang = i * math.tau / 13.0 + rng.uniform(-0.15, 0.15)
        r_base = rng.uniform(0.15, 1.25)
        p0 = Vector((math.cos(ang) * r_base, math.sin(ang) * r_base, -1.40))
        dir_xy = Vector((math.cos(ang), math.sin(ang), 0.0))
        h1 = rng.uniform(1.05, 1.65)
        p1 = p0 + dir_xy * 0.50 + Vector((0, 0, h1 * 0.55))
        p2 = p1 + dir_xy * 0.42 + Vector((0, 0, h1 * 0.45))
        z_zone = 1.0 if i % 3 != 0 else (2.0 if i % 2 == 0 else 3.0)
        _add_tube_branch(bm, [p0, p1, p2], 0.24, 0.11, 7, z_zone, 0.25)
        side = Vector((-dir_xy.y, dir_xy.x, 0.0)) * (1 if i % 2 == 0 else -1)
        p3 = p1 + (dir_xy * 0.45 + side * 0.65).normalized() * 0.65 + Vector((0, 0, 0.52))
        _add_tube_branch(bm, [p1, (p1 + p3) * 0.5 + Vector((0, 0, 0.12)), p3], 0.16, 0.08, 6, z_zone, 0.30)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    _join_coral_bm_onto(obj, bm, mat)
    clamp_z_bottom(obj, -4.2)
    bake_sec = bake_ao_gpu_to_col(
        obj, color_sanho_factory([PAL["sanho_cam"], PAL["sanho_vang"], PAL["sanho_hong"]], 401),
        samples=32, res=512, add_ground_plane=False,
    )
    return obj, bake_sec


def tao_sanho_b():
    """San hô não (tím/hồng/cam) nhiều khối rãnh uốn lượn, đk ~5,4 m, gốc chìm -4,2 m."""
    mat = ensure_mat_dat(True)
    rng = random.Random(402)
    obj = _make_coral_pedestal("Dao_SanHo_B", 5.40, 402, mat)
    bm = bmesh.new()
    lay_zone = bm.verts.layers.float.new("Zone")
    lay_sway = bm.verts.layers.float.new("Sway")

    domes = [
        (Vector((0.0, 0.0, -0.78)), 1.55, 0.98, 1.0),
        (Vector((-1.35, 0.55, -0.92)), 1.12, 0.82, 2.0),
        (Vector((1.30, -0.45, -0.95)), 1.05, 0.78, 3.0),
        (Vector((0.35, 1.25, -1.02)), 0.95, 0.72, 1.0),
    ]
    for idx, (c, rx, rz, zval) in enumerate(domes):
        res = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
        for v in res["verts"]:
            d = v.co.normalized()
            # Rãnh san hô não sâu rõ kiểu mê cung
            groove = math.sin((d.x * 11.0 + math.sin(d.y * 6.0 + idx) * 2.1)) * math.cos(d.z * 9.0 + d.y * 7.0)
            rad_mul = 1.0 + 0.14 * groove
            v.co = c + Vector((v.co.x * rx * rad_mul, v.co.y * rx * 0.92 * rad_mul, v.co.z * rz * rad_mul))
            v[lay_zone] = zval
            v[lay_sway] = 0.0

    # Vài cành nhỏ viền quanh chân khối não
    for i in range(5):
        ang = i * math.tau / 5.0 + 0.3
        p0 = Vector((math.cos(ang) * 1.5, math.sin(ang) * 1.5, -1.25))
        p1 = p0 + Vector((math.cos(ang) * 0.45, math.sin(ang) * 0.45, 0.55))
        _add_tube_branch(bm, [p0, (p0 + p1) * 0.5 + Vector((0, 0, 0.12)), p1], 0.16, 0.08, 6, 2.0, 0.28)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    _join_coral_bm_onto(obj, bm, mat)
    clamp_z_bottom(obj, -4.2)
    bake_sec = bake_ao_gpu_to_col(
        obj, color_sanho_factory([PAL["sanho_tim"], PAL["sanho_hong"], PAL["sanho_cam"]], 402),
        samples=32, res=512, add_ground_plane=False,
    )
    return obj, bake_sec


def _add_fan_frond(bm, base, yaw, tilt, height, width, zone_val):
    """Dựng 1 tấm san hô quạt gợn sóng có gân nhánh rẽ quạt."""
    lay_zone = bm.verts.layers.float.get("Zone") or bm.verts.layers.float.new("Zone")
    lay_sway = bm.verts.layers.float.get("Sway") or bm.verts.layers.float.new("Sway")
    rot = Matrix.Rotation(yaw, 4, "Z") @ Matrix.Rotation(tilt, 4, "X")
    nx, nz = 9, 7
    thick = 0.07
    front = []
    back = []
    for iz in range(nz + 1):
        tv = iz / nz
        w_row = width * (0.20 + 0.80 * math.sin(tv * math.pi * 0.68))
        row_f, row_b = [], []
        for ix in range(nx + 1):
            tu = ix / nx - 0.5
            x = tu * w_row
            scallop = 0.12 * math.sin(tu * 14.0) * tv
            z = (tv + scallop) * height * (1.0 - 0.22 * (tu * 2.0) ** 2)
            rib = 0.06 * math.sin(tu * 18.0) * (0.3 + 0.7 * tv)
            wave = math.sin(tu * 7.5 + tv * 3.0) * 0.22 + math.cos(tv * 6.0) * 0.08
            p_f = base + (rot @ Vector((x, wave - thick * 0.5 - rib, z)))
            p_b = base + (rot @ Vector((x, wave + thick * 0.5 + rib, z)))
            vf = bm.verts.new(p_f)
            vb = bm.verts.new(p_b)
            for vv in (vf, vb):
                vv[lay_zone] = zone_val
                vv[lay_sway] = clamp01(tv * 0.45)
            row_f.append(vf)
            row_b.append(vb)
        front.append(row_f)
        back.append(row_b)
    for iz in range(nz):
        for ix in range(nx):
            bm.faces.new((front[iz][ix], front[iz][ix + 1], front[iz + 1][ix + 1], front[iz + 1][ix]))
            bm.faces.new((back[iz][ix + 1], back[iz][ix], back[iz + 1][ix], back[iz + 1][ix + 1]))
    for ix in range(nx):
        bm.faces.new((front[nz][ix], front[nz][ix + 1], back[nz][ix + 1], back[nz][ix]))
        bm.faces.new((back[0][ix], back[0][ix + 1], front[0][ix + 1], front[0][ix]))
    for iz in range(nz):
        bm.faces.new((back[iz][0], front[iz][0], front[iz + 1][0], back[iz + 1][0]))
        bm.faces.new((front[iz][nx], back[iz][nx], back[iz + 1][nx], front[iz + 1][nx]))


def tao_sanho_c():
    """San hô quạt (vàng cam / hồng / tím) + nhánh sừng hươu, đk ~6,85 m, gốc chìm -4,2 m."""
    mat = ensure_mat_dat(True)
    rng = random.Random(403)
    obj = _make_coral_pedestal("Dao_SanHo_C", 6.854, 403, mat)
    bm = bmesh.new()
    bm.verts.layers.float.new("Zone")
    bm.verts.layers.float.new("Sway")

    fans = [
        (Vector((-0.6, -0.4, -1.3)), 0.25, 0.16, 2.25, 2.8, 1.0),
        (Vector((0.85, 0.25, -1.25)), -0.75, 0.20, 2.05, 2.5, 2.0),
        (Vector((0.1, 0.95, -1.30)), 1.9, -0.15, 1.95, 2.3, 3.0),
        (Vector((-1.5, 0.65, -1.35)), 1.0, 0.22, 1.65, 2.0, 2.0),
    ]
    for base, yaw, tilt, h, w, zv in fans:
        _add_fan_frond(bm, base, yaw, tilt, h, w, zv)

    for i in range(4):
        ang = i * math.tau / 4.0 + 0.5
        p0 = Vector((math.cos(ang) * 1.9, math.sin(ang) * 1.9, -1.35))
        p1 = p0 + Vector((math.cos(ang) * 0.5, math.sin(ang) * 0.5, 0.72))
        _add_tube_branch(bm, [p0, (p0 + p1) * 0.5 + Vector((0, 0, 0.14)), p1], 0.19, 0.09, 6, 1.0, 0.30)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    _join_coral_bm_onto(obj, bm, mat)
    clamp_z_bottom(obj, -4.2)
    bake_sec = bake_ao_gpu_to_col(
        obj, color_sanho_factory([PAL["sanho_vang"], PAL["sanho_hong"], PAL["sanho_tim"]], 403),
        samples=32, res=512, add_ground_plane=False,
    )
    return obj, bake_sec


# ───────────────────────────── Rạn đá ngầm (A: 11 m, B: 18 m, mép bọt trắng)
def build_ran(name, length, width, z_bot, z_top, target_tris, seed):
    mat = ensure_mat_dat(True)
    rng = random.Random(seed)
    bm = bmesh.new()
    # Chuỗi khối đá kéo dài dọc trục X, nhô nhẹ trên mặt nước z = 0
    n_blobs = 6 if length < 13.0 else 9
    for i in range(n_blobs):
        t = (i / max(1, n_blobs - 1)) - 0.5
        x = t * length * 0.78
        y = math.sin(t * math.pi * 1.8 + seed) * width * 0.18 + rng.uniform(-0.35, 0.35)
        peak = 1.0 - 0.45 * (t * 2.0) ** 2
        if i % 3 == 1:
            peak *= 0.65  # tạo kẽ hở nước tràn qua rạn
        z_hi = z_top * peak
        z_center = (z_bot + z_hi) * 0.5
        sx = (length / n_blobs) * rng.uniform(0.85, 1.25)
        sy = width * rng.uniform(0.32, 0.48)
        sz = (z_hi - z_bot) * 0.52
        res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
        rot = Matrix.Rotation(rng.uniform(-0.35, 0.35), 4, "Z")
        bmesh.ops.transform(bm, matrix=Matrix.Translation((x, y, z_center)) @ rot @ Matrix.Diagonal((sx, sy, sz, 1)), verts=res["verts"])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    obj = obj_from_bm(name, bm, mat=mat)
    sculpt_rock_pipeline(
        obj, target_tris=target_tris, voxel_size=0.26,
        voronoi_strength=0.68, voronoi_scale=1.9,
        musgrave_strength=0.45, musgrave_scale=2.8,
        mode="da", seed=seed, step_strength=0.0,
        flute_amp=0.35, bevel_width=0.07, z_floor=z_bot,
    )
    clamp_z_bottom(obj, z_bot)
    set_mesh_attr_const(obj.data, "Zone", 0.0)
    set_mesh_attr_const(obj.data, "Sway", 0.0)
    bake_sec = bake_ao_gpu_to_col(obj, color_ran_fn, samples=32, res=512, add_ground_plane=False)
    return obj, bake_sec


def tao_ran_a():
    return build_ran("Dao_Ran_A", length=11.09, width=5.2, z_bot=-2.618, z_top=0.62, target_tris=3800, seed=501)


def tao_ran_b():
    return build_ran("Dao_Ran_B", length=17.94, width=7.5, z_bot=-3.20, z_top=0.85, target_tris=4800, seed=502)


# ───────────────────────────── xuất FBX & dựng tàu thước 18 m cho ảnh xem
def export_fbx_single(obj, out_dir):
    fbx_path = os.path.join(out_dir, f"{obj.name}.fbx")
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.fbx(
        filepath=fbx_path,
        use_selection=True,
        apply_scale_options="FBX_SCALE_ALL",
        bake_space_transform=True,
        object_types={"EMPTY", "MESH"},
        mesh_smooth_type="FACE",
        add_leaf_bones=False,
        bake_anim=False,
        colors_type="LINEAR",
    )
    return fbx_path


def build_scale_ship_18m(loc):
    """Tàu buồm 18 m (khối giản lược) làm thước tỉ lệ cho xem_dao_da.jpg (KHÔNG xuất FBX)."""
    bm = bmesh.new()
    L, B, H = 18.0, 5.2, 2.4
    # Thân tàu dài 18 m dọc trục Y
    n_sec = 9
    rings = []
    for i in range(n_sec):
        t = i / (n_sec - 1) - 0.5  # -0.5 mũi (-Y) .. +0.5 đuôi (+Y)
        y = t * L
        w = B * 0.5 * max(0.08, math.sqrt(max(0.0, 1.0 - (abs(t * 2.0)) ** (1.6 if t < 0 else 2.6))))
        sheer = H * (0.85 + 0.35 * (t * 2.0) ** 2)
        pts = [
            (-w * 0.55, y, -0.7), (-w, y, sheer * 0.55), (-w * 0.92, y, sheer),
            (w * 0.92, y, sheer), (w, y, sheer * 0.55), (w * 0.55, y, -0.7),
        ]
        rings.append([bm.verts.new(p) for p in pts])
    for a, b in zip(rings, rings[1:]):
        for k in range(len(a)):
            k1 = (k + 1) % len(a)
            bm.faces.new((a[k], a[k1], b[k1], b[k]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

    # Hai cột buồm + buồm căng gió
    for ym, h_m, w_s in ((-2.2, 13.5, 6.8), (3.5, 10.5, 5.2)):
        res = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=8, radius1=0.26, radius2=0.14, depth=h_m)
        bmesh.ops.transform(bm, matrix=Matrix.Translation((0, ym, H * 0.8 + h_m * 0.5)), verts=res["verts"])
        # Cánh buồm đơn giản
        s_res = bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.transform(bm, matrix=Matrix.Translation((0, ym - 0.45, H + h_m * 0.52)) @ Matrix.Diagonal((w_s, 0.22, h_m * 0.52, 1)), verts=s_res["verts"])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("ScaleShip_18m")
    bm.to_mesh(me)
    bm.free()

    # Tô màu đỉnh gỗ nâu + buồm kem
    col = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
    c_hull = hex_lin("#8A5A32")
    c_sail = hex_lin("#FFF4DE")
    rgba = []
    for lp in me.loops:
        co = me.vertices[lp.vertex_index].co
        c = c_sail if co.z > 4.0 else c_hull
        rgba.extend((*c, 0.0))
    col.data.foreach_set("color", rgba)

    obj = bpy.data.objects.new("ScaleShip_18m", me)
    bpy.context.scene.collection.objects.link(obj)
    ship_mat = bpy.data.materials.new("Mat_ShipPreview")
    if ship_mat.node_tree is None:
        ship_mat.use_nodes = True
    nt = ship_mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    attr = nt.nodes.new("ShaderNodeAttribute")
    attr.attribute_name = "Col"
    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    obj.data.materials.append(ship_mat)
    obj.location = loc
    return obj


# ───────────────────────────── render xem trước GPU 64 mẫu + denoise
def setup_preview_env():
    sc = bpy.context.scene
    wld = sc.world or bpy.data.worlds.new("SkyWorld")
    sc.world = wld
    if wld.node_tree is None:
        wld.use_nodes = True
    nt = wld.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg_cam = nt.nodes.new("ShaderNodeBackground")
    bg_cam.inputs[0].default_value = (*hex_lin("#8FD1F2"), 1.0)
    bg_cam.inputs[1].default_value = 0.95
    bg_amb = nt.nodes.new("ShaderNodeBackground")
    bg_amb.inputs[0].default_value = (*hex_lin("#9ECBE6"), 1.0)
    bg_amb.inputs[1].default_value = 0.38
    lp = nt.nodes.new("ShaderNodeLightPath")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lp.outputs["Is Camera Ray"], mix.inputs["Fac"])
    nt.links.new(bg_amb.outputs["Background"], mix.inputs[1])
    nt.links.new(bg_cam.outputs["Background"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])

    sun = bpy.data.objects.get("XemSun")
    if sun is None:
        sun = bpy.data.objects.new("XemSun", bpy.data.lights.new("XemSun", "SUN"))
        sc.collection.objects.link(sun)
    sun.data.energy = 2.15
    sun.data.color = (1.0, 0.94, 0.82)
    sun.data.angle = math.radians(2.5)
    sun.rotation_euler = (math.radians(52), math.radians(12), math.radians(-38))

    cam = bpy.data.objects.get("XemCam")
    if cam is None:
        cam = bpy.data.objects.new("XemCam", bpy.data.cameras.new("XemCam"))
        sc.collection.objects.link(cam)
    sc.camera = cam
    return cam


def render_single_preview(obj, out_png):
    t0 = time.time()
    sc = bpy.context.scene
    setup_cycles_gpu(samples=64)
    cam = setup_preview_env()

    # Tạm ẩn mọi mesh khác
    hidden = []
    for o in list(sc.objects):
        if o != obj and o.type == "MESH" and not o.hide_render:
            o.hide_render = True
            hidden.append(o)

    # Tính khung bao đối tượng để đặt camera 3/4 nhìn về mặt trước -Y
    pts = [obj.matrix_world @ Vector(b) for b in obj.bound_box]
    bmin = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    bmax = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    ctr = (bmin + bmax) * 0.5
    span = max((bmax - bmin).length, 2.0)

    cam.data.type = "PERSP"
    cam.data.lens = 38.0
    view_dir = Vector((-0.55, -1.0, 0.42)).normalized()
    cam.location = ctr + view_dir * (span * 1.48)
    cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", "Y").to_euler()

    sc.render.resolution_x = 1280
    sc.render.resolution_y = 800
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = out_png
    bpy.ops.render.render(write_still=True)

    for o in hidden:
        o.hide_render = False
    return time.time() - t0


def render_overview_jpg(fbx_paths, out_jpg):
    """Dựng cảnh tổng quan gồm toàn bộ 15 kit + tàu 18 m làm thước, render Cycles GPU 64 mẫu."""
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    setup_cycles_gpu(samples=64)
    sc = bpy.context.scene
    cam = setup_preview_env()
    mat_dat = ensure_mat_dat(True, undo_fbx_double_gamma=True)

    # Nạp lại các FBX để đặt vào bố cục trưng bày
    loaded = {}
    for p in fbx_paths:
        ten = os.path.splitext(os.path.basename(p))[0]
        before = set(sc.objects)
        bpy.ops.import_scene.fbx(filepath=p)
        new_objs = [o for o in sc.objects if o not in before and o.type == "MESH"]
        if new_objs:
            o = new_objs[0]
            assign_single_mat(o, mat_dat)
            loaded[ten] = o

    # Bố trí 3 hàng:
    # Hàng sau (y = +40): Vách A, B, C
    # Hàng giữa (y = 0): Đá Vôi A, B, C + Tàu thước 18 m
    # Hàng trước (y = -32): Đá A..D + San Hô A..C + Rạn A..B
    layout = {
        "Dao_Vach_A": (-44.0, 40.0, 0.0),
        "Dao_Vach_B": (2.0, 40.0, 0.0),
        "Dao_Vach_C": (42.0, 40.0, 0.0),
        "Dao_DaVoi_A": (-38.0, 4.0, 0.0),
        "Dao_DaVoi_B": (-14.0, 4.0, 0.0),
        "Dao_DaVoi_C": (7.0, 4.0, 0.0),
        "Dao_Da_A": (-44.0, -24.0, 0.0),
        "Dao_Da_B": (-37.0, -24.0, 0.0),
        "Dao_Da_C": (-28.0, -24.0, 0.0),
        "Dao_Da_D": (-16.0, -24.0, 0.0),
        "Dao_SanHo_A": (-2.0, -24.0, 1.8),  # nâng nhẹ chỉ trong ảnh tổng để thấy rõ gốc san hô
        "Dao_SanHo_B": (8.0, -24.0, 1.8),
        "Dao_SanHo_C": (18.0, -24.0, 1.8),
        "Dao_Ran_A": (31.0, -24.0, 0.0),
        "Dao_Ran_B": (49.0, -24.0, 0.0),
    }
    for ten, loc in layout.items():
        if ten in loaded:
            loaded[ten].location = loc

    # Tàu thước 18 m đặt ngay cạnh cột Đá Vôi C và Đá D
    build_scale_ship_18m((28.0, 2.0, 0.0))

    # Mặt biển xanh ngọc bán trong suốt ở z = 0 để thấy cả phần ngầm lẫn bọt rạn
    bpy.ops.mesh.primitive_plane_add(size=320.0, location=(2.0, 6.0, 0.0))
    sea = bpy.context.active_object
    sea_mat = bpy.data.materials.new("SeaPreview")
    if sea_mat.node_tree is None:
        sea_mat.use_nodes = True
    bsdf = next(n for n in sea_mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*hex_lin("#19A8BA"), 1.0)
    bsdf.inputs["Roughness"].default_value = 0.15
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = 0.55
    sea.data.materials.append(sea_mat)

    cam.data.type = "PERSP"
    cam.data.lens = 30.0
    ctr = Vector((2.0, 6.0, 13.0))
    cam.location = Vector((2.0, -118.0, 64.0))
    cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", "Y").to_euler()

    sc.render.resolution_x = 1600
    sc.render.resolution_y = 1000
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 92
    sc.render.filepath = out_jpg
    bpy.ops.render.render(write_still=True)
    return time.time() - t0


# ───────────────────────────── danh mục 3 nhóm swarmable
NHOM = {
    "vach": [tao_vach_a, tao_vach_b, tao_vach_c],
    "davoi": [tao_davoi_a, tao_davoi_b, tao_davoi_c],
    "nho": [tao_da_a, tao_da_b, tao_da_c, tao_da_d, tao_sanho_a, tao_sanho_b, tao_sanho_c, tao_ran_a, tao_ran_b],
}


def main():
    nhom_chon = os.environ.get("DAO_NHOM", "all").lower()
    if nhom_chon == "all":
        builders = NHOM["vach"] + NHOM["davoi"] + NHOM["nho"]
    else:
        builders = NHOM[nhom_chon]

    total_bake = 0.0
    total_render = 0.0
    fbx_all = []
    t_start = time.time()

    for fn in builders:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        obj, bake_sec = fn()
        total_bake += bake_sec
        fbx = export_fbx_single(obj, OUT_DIR)
        fbx_all.append(fbx)
        tris = tri_count(obj.data)
        out_png = os.path.join(XEM_DIR, f"dao_da_{obj.name}.png")
        ren_sec = render_single_preview(obj, out_png)
        total_render += ren_sec
        print(f"[DAO-DA] {obj.name:14s} tris={tris:5d} bake_GPU={bake_sec:.2f}s render_GPU={ren_sec:.2f}s -> {fbx}")

    if nhom_chon == "all":
        ov_sec = render_overview_jpg(fbx_all, XEM_TONG)
        total_render += ov_sec
        print(f"[DAO-DA] Tong quan xem_dao_da.jpg render_GPU={ov_sec:.2f}s -> {XEM_TONG}")

    print(f"[DAO-DA] HOAN TAT {len(fbx_all)} vat | tong_bake_GPU={total_bake:.2f}s | tong_render_GPU={total_render:.2f}s | tong_thoi_gian={time.time() - t_start:.2f}s")


if __name__ == "__main__":
    main()
