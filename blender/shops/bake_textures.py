"""Nướng UV Texture Atlas 2048x2048 từ Flow ortho concepts & tex-sheet cho Tiệm 3 & 4 (Cycles GPU).

Chạy:
  node "E:/CLAUDE CODE/scripts/gpu-chay.mjs" --card 1080 --vram 4 --ten bake-0304 -- ^
    "E:/apps/Blender-5.3/blender.exe" --background --python blender/shops/bake_textures.py
"""
import sys, os, math, json
import bpy, bmesh
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, r"E:\CLAUDE CODE\concept3d")
import c3d
import shop_kit as S

BASE = r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261207-004903-thi-cong-rubik-3d-blender-tiem-3-4-ngoai-noi-that-t"
BLEND_DIR = os.path.join(BASE, "blend")
CONCEPT_DIR = os.path.join(BASE, "concept")
EXT_DIR = r"C:\Users\Admin\.gemini\antigravity\brain\4fa4eccc-d15a-4318-968c-dd740b0f6587\scratch\ext_concepts"
TILE_DIR = r"C:\Users\Admin\.gemini\antigravity\brain\4fa4eccc-d15a-4318-968c-dd740b0f6587\scratch\tiles"
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GLB_DIR = os.path.join(REPO_ROOT, "client", "assets", "models", "shops")

ITEM_RULES = {
    "quay-thu-ngan": dict(sharp=12.0, occlude=True),
    "nguoi-ban": dict(sharp=8.0, occlude=True),
    "be-ca": dict(sharp=16.0, occlude=True),
    "ke-thuc-an": dict(sharp=14.0, occlude=True, front_back_y=0.15),
    "chuong-go": dict(sharp=14.0, occlude=True, split_roof_z=0.37),
    "long-sat": dict(sharp=12.0, occlude=True, front_back_y=0.12),
    "gio-do-choi": dict(sharp=14.0, occlude=False),
    "tru-cao-meo": dict(sharp=12.0, occlude=True),
    "cho-meo-tho": dict(sharp=14.0, occlude=False),
    "chum-bong-bay": dict(sharp=6.0, occlude=True),
    "ban-qua-banh": dict(sharp=14.0, occlude=True),
    "ke-hat-giong": dict(sharp=14.0, occlude=True),
    "gia-phao-giay": dict(sharp=14.0, occlude=True),
    "ke-den-qua": dict(sharp=14.0, occlude=True, front_back_y=0.12),
    "long-den": dict(sharp=16.0, occlude=True),
    "den-ong-sao": dict(sharp=12.0, occlude=True),
    "dieu-giay": dict(sharp=12.0, occlude=False),
}


def get_concepts(shop, rel):
    out = {}
    for v in ("front", "right", "top"):
        p_ext = os.path.join(EXT_DIR, f"{shop}_{rel.replace(os.sep, '_')}_{v}.png")
        p_src = os.path.join(CONCEPT_DIR, shop, rel, f"{v}.png")
        if os.path.exists(p_ext):
            out[v] = p_ext
        elif os.path.exists(p_src):
            out[v] = p_src
    return out


def make_tex_mat(name, img, uv_name="UVMap", rough=0.90, spec=0.0):
    m = bpy.data.materials.get(name)
    if m:
        bpy.data.materials.remove(m)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = rough
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = spec
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = img
    t.extension = "EXTEND"
    uvn = nt.nodes.new("ShaderNodeUVMap")
    uvn.uv_map = uv_name
    nt.links.new(uvn.outputs[0], t.inputs[0])
    nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m


def make_col_bake_mat(name, target_img, tex_sheet=None, mix_tex=0.0, tile_scale=(0.35, 0.35, 1.0)):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.95
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.0
    att = nt.nodes.new("ShaderNodeAttribute")
    att.attribute_name = "Col"
    col_sock = att.outputs["Color"]
    if tex_sheet and mix_tex > 0:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = tile_scale
        nt.links.new(tc.outputs["Object"], mp.inputs[0])
        tx = nt.nodes.new("ShaderNodeTexImage")
        tx.image = tex_sheet
        tx.extension = "REPEAT"
        nt.links.new(mp.outputs[0], tx.inputs[0])
        mx = nt.nodes.new("ShaderNodeMix")
        mx.data_type = "RGBA"
        mx.inputs["Factor"].default_value = mix_tex
        nt.links.new(col_sock, mx.inputs[6])
        nt.links.new(tx.outputs["Color"], mx.inputs[7])
        col_sock = mx.outputs[2]
    nt.links.new(col_sock, bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    tn = nt.nodes.new("ShaderNodeTexImage")
    tn.image = target_img
    nt.nodes.active = tn
    return m


def add_bake_target(mat, target_img):
    nt = mat.node_tree
    for n in list(nt.nodes):
        if n.type == "BSDF_PRINCIPLED":
            n.inputs["Roughness"].default_value = 0.95
            if "Specular IOR Level" in n.inputs:
                n.inputs["Specular IOR Level"].default_value = 0.0
    tn = nt.nodes.new("ShaderNodeTexImage")
    tn.image = target_img
    nt.nodes.active = tn


def parse_items_meta(raw_json):
    d = json.loads(raw_json or "{}")
    return [(int(k), v[0], v[1], float(v[2])) for k, v in d.items() if isinstance(v, list)]


def setup_sign_or_board(coll, shop, entries, kind):
    """Làm sạch chữ 3D nặng tam giác và dán texture Flow crisp (tex-bien.png / tex-bang-gia.png)."""
    matches = [(tid, c, rz) for (tid, nm, c, rz) in entries if nm == kind]
    if not matches:
        return None
    tid, (cx, cy, cz), rz = matches[0]
    rot_inv = Matrix.Rotation(-rz, 4, "Z")

    img_name = "tex-bien.png" if kind == "tex:bien" else "tex-bang-gia.png"
    img_path = os.path.join(CONCEPT_DIR, shop, img_name)
    img = bpy.data.images.load(img_path, check_existing=True)
    img.pack()
    mat_name = f"shop_{'bien' if kind == 'tex:bien' else 'bang'}_{shop}"
    mat = make_tex_mat(mat_name, img, uv_name="UVMap", rough=0.88, spec=0.0)

    for ob in list(coll.objects):
        if ob.type != "MESH" or "c3d_item" not in ob.data.attributes:
            continue
        me = ob.data
        attr = me.attributes["c3d_item"]
        if not any(d.value == tid for d in attr.data):
            continue
        bm = bmesh.new()
        bm.from_mesh(me)
        bm.faces.ensure_lookup_table()
        lay_it = bm.faces.layers.int.get("c3d_item")
        uv_lay = bm.loops.layers.uv.get("UVMap") or bm.loops.layers.uv.new("UVMap")

        del_faces = []
        front_faces = []
        for f in bm.faces:
            if f[lay_it] != tid:
                continue
            if kind == "tex:bien":
                c = f.calc_center_median()
                if c.y < -5.382:
                    del_faces.append(f)
                elif abs(c.y - (-5.38)) < 0.01 and f.normal.y < -0.9 and abs(c.x) < 1.52:
                    front_faces.append(f)
            else:
                # transform to chalkboard local coords
                lc = rot_inv @ (f.calc_center_median() - Vector((cx, cy, cz)))
                ln = (rot_inv.to_3x3() @ f.normal)
                if lc.y < -0.037:
                    del_faces.append(f)
                elif abs(lc.y - (-0.035)) < 0.008 and ln.y < -0.9:
                    front_faces.append(f)

        if front_faces:
            uvs = []
            for f in front_faces:
                for lp in f.loops:
                    v = lp.vert.co if kind == "tex:bien" else rot_inv @ (lp.vert.co - Vector((cx, cy, cz)))
                    uvs.append((v.x, v.z))
            xs = [p[0] for p in uvs]; zs = [p[1] for p in uvs]
            x0, x1 = min(xs), max(xs)
            z0, z1 = min(zs), max(zs)
            u0, u1 = (0.04, 0.96) if kind == "tex:bien" else (0.06, 0.94)
            v0, v1 = (0.08, 0.92) if kind == "tex:bien" else (0.06, 0.94)
            if mat.name not in [m.name for m in me.materials]:
                me.materials.append(mat)
            m_idx = [m.name for m in me.materials].index(mat.name)
            for f in front_faces:
                f.material_index = m_idx
                f[lay_it] = 0
                for lp in f.loops:
                    v = lp.vert.co if kind == "tex:bien" else rot_inv @ (lp.vert.co - Vector((cx, cy, cz)))
                    su = (v.x - x0) / max(x1 - x0, 1e-6)
                    sv = (v.z - z0) / max(z1 - z0, 1e-6)
                    lp[uv_lay].uv = (u0 + su * (u1 - u0), v0 + sv * (v1 - v0))
        else:
            print(f"WARN {shop}/{kind}: no front_faces matched")

        if del_faces:
            bmesh.ops.delete(bm, geom=del_faces, context="FACES")
            bm.faces.ensure_lookup_table()

        bm.to_mesh(me)
        bm.free()
        me.update()
    return mat


def bake_collection_atlas(shop, coll, is_ngoai, items_meta):
    sc = bpy.context.scene
    c3d.gpu(sc, samples=16)
    sc.view_settings.view_transform = "Standard"
    sc.render.bake.margin = 6

    objs = [o for o in coll.objects if o.type == "MESH"]
    vo_name = f"shop_vo"
    # Thu thập toàn bộ mặt thuộc shop_vo để trải UV chung vào 1 atlas 2048x2048
    bm_all = bmesh.new()
    lay_col_dst = bm_all.loops.layers.float_color.new("Col")
    lay_item_dst = bm_all.faces.layers.int.new("c3d_item")
    lay_grp_dst = bm_all.faces.layers.int.new("c3d_grp")  # 0=col, 1=vo_shell, 2=mai_shell, 3=floor_wood

    poly_records = []  # (ob_idx, orig_poly_idx, item_id, nhom)
    grp_names = []

    tex_go = bpy.data.images.load(os.path.join(TILE_DIR, f"{shop}_tex-go.png"), check_existing=True)
    tex_ngoi = bpy.data.images.load(os.path.join(TILE_DIR, f"{shop}_tex-ngoi.png"), check_existing=True)

    for ob_idx, ob in enumerate(objs):
        me = ob.data
        vo_slot = None
        for si, m in enumerate(me.materials):
            if m and m.name == vo_name:
                vo_slot = si
                break
        if vo_slot is None:
            continue
        nhom = ob.get("nhom", "vo")
        bm = bmesh.new()
        bm.from_mesh(me)
        bm.faces.ensure_lookup_table()
        col_src = bm.loops.layers.float_color.get("Col") or bm.loops.layers.color.get("Col")
        it_src = bm.faces.layers.int.get("c3d_item")

        if is_ngoai:
            if nhom == "mai":
                gtype = 2
            elif nhom in ("vo", "hang_via_he"):
                gtype = 1
            else:
                gtype = 0
        else:
            gtype = 3 if nhom == "san" else 0

        v_map = {}
        for f in bm.faces:
            if f.material_index != vo_slot:
                continue
            new_verts = []
            for v in f.verts:
                if v.index not in v_map:
                    v_map[v.index] = bm_all.verts.new(ob.matrix_world @ v.co)
                new_verts.append(v_map[v.index])
            try:
                nf = bm_all.faces.new(new_verts)
            except ValueError:
                continue
            nf[lay_item_dst] = f[it_src] if it_src else 0
            nf[lay_grp_dst] = gtype
            for lp_s, lp_d in zip(f.loops, nf.loops):
                if col_src:
                    lp_d[lay_col_dst] = lp_s[col_src]
            poly_records.append((ob_idx, f.index, nf[lay_item_dst], gtype))
        bm.free()

    me_all = bpy.data.meshes.new(f"bake_all_{shop}_{'ngoai' if is_ngoai else 'trong'}")
    bm_all.to_mesh(me_all)
    bm_all.free()
    uv_all = me_all.uv_layers.new(name="UVMap")
    me_all.uv_layers.active = uv_all
    ob_all = bpy.data.objects.new(me_all.name, me_all)
    sc.collection.objects.link(ob_all)

    # Smart UV project toàn bộ shop_vo cùng lúc → đóng gói 100% diện tích 2048x2048 không chồng
    bpy.ops.object.select_all(action="DESELECT")
    ob_all.select_set(True)
    bpy.context.view_layer.objects.active = ob_all
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.008)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Copy UVMap từ bake_all trả về từng object thật (giữ nguyên o["nhom"], shop_den, shop_kinh, shop_bien, Col)
    me_all.polygons.foreach_set("material_index", [0] * len(me_all.polygons))
    ob_uv_map = {}
    uv_data = me_all.uv_layers["UVMap"].data
    for p_idx, (ob_idx, orig_f_idx, _, _) in enumerate(poly_records):
        poly = me_all.polygons[p_idx]
        uvs = [tuple(uv_data[li].uv) for li in poly.loop_indices]
        ob_uv_map.setdefault(ob_idx, {})[orig_f_idx] = uvs

    for ob_idx, f_uvs in ob_uv_map.items():
        ob = objs[ob_idx]
        me = ob.data
        uv = me.uv_layers.get("UVMap") or me.uv_layers.new(name="UVMap")
        me.uv_layers.active = uv
        ud = uv.data
        for orig_f_idx, uvs in f_uvs.items():
            for li, uv_co in zip(me.polygons[orig_f_idx].loop_indices, uvs):
                ud[li].uv = uv_co
        me.update()

    tag = "ngoai" if is_ngoai else "trong"
    atlas_name = f"{shop}-{tag}_albedo"
    atlas_path = os.path.join(BLEND_DIR, f"{atlas_name}.png")
    old_img = bpy.data.images.get(atlas_name)
    if old_img:
        bpy.data.images.remove(old_img)
    atlas_img = bpy.data.images.new(atlas_name, 2048, 2048, alpha=False)

    # ---- PASS 1 (use_clear=True): Kiến trúc chung + vỏ ngoài + sàn gỗ + mái ngói sạch từ shell/right+top
    m_col = make_col_bake_mat("tmp_col", atlas_img)
    m_floor = make_col_bake_mat("tmp_floor", atlas_img, tex_sheet=tex_go, mix_tex=0.45, tile_scale=(0.35, 0.35, 1.0))
    mats_p1 = [m_col, m_floor]
    if is_ngoai:
        con_shell = get_concepts(shop, "shell")
        m_vo_sh = c3d.project_texture(ob_all, con_shell, sharp=10.0, name="tmp_sh_vo", occlude=True)
        add_bake_target(m_vo_sh, atlas_img)
        m_mai_sh = c3d.project_texture(ob_all, {"right": con_shell["right"], "top": con_shell["top"]},
                                       sharp=8.0, name="tmp_sh_mai", occlude=True)
        add_bake_target(m_mai_sh, atlas_img)
        mats_p1.extend([m_vo_sh, m_mai_sh])

    me_all.materials.clear()
    for m in mats_p1:
        me_all.materials.append(m)
    grp_attr = me_all.attributes["c3d_grp"].data
    for p_idx, p in enumerate(me_all.polygons):
        g = grp_attr[p_idx].value
        c = p.center
        if is_ngoai:
            if g == 2 and p.normal.z > 0.3:
                p.material_index = 3   # toàn bộ mái ngói (kể cả diềm mái z=6.5..6.85) chỉ chiếu right+top
            elif g == 1:
                is_awning = (c.y < -4.28 and 2.35 < c.z < 3.32)
                is_balcony_wall = (-4.28 < c.y < -4.02 and c.z > 3.4)
                p.material_index = 0 if (is_awning or is_balcony_wall) else 2
            else:
                p.material_index = 0
        else:
            p.material_index = 1 if g == 3 else 0
    me_all.update()

    bpy.ops.object.select_all(action="DESELECT")
    ob_all.select_set(True)
    bpy.context.view_layer.objects.active = ob_all
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_clear=True)

    # ---- PASS 2 (use_clear=False): Nướng từng món nội thất gắn tag c3d_item theo góc ortho chính chủ
    # Với ngoại thất, vỏ ngoài đã nướng từ shell/front,right,top cho điểm 9.5+ rồi; không ghi đè để khớp SHELL.
    if not is_ngoai:
        item_attr = me_all.attributes["c3d_item"].data
        for tid, nm, (cx, cy, cz), rz in items_meta:
            if nm.startswith("tex:") or nm in ("nguoi-ban", "cho-meo-tho", "chum-bong-bay"):
                continue
            con_it = get_concepts(shop, os.path.join("items", nm))
            if not con_it:
                continue
            p_indices = [i for i in range(len(me_all.polygons)) if item_attr[i].value == tid]
            if not p_indices:
                continue
            rot_inv = Matrix.Rotation(-rz, 4, "Z")
            pivot = Vector((cx, cy, 0.0))

            bm_it = bmesh.new()
            uv_it_dst = bm_it.loops.layers.uv.new("UVMap")
            uv_src = me_all.uv_layers["UVMap"].data
            vmap = {}
            for pi in p_indices:
                poly = me_all.polygons[pi]
                nvs = []
                for vi in poly.vertices:
                    if vi not in vmap:
                        co_canon = rot_inv @ (me_all.vertices[vi].co - pivot)
                        vmap[vi] = bm_it.verts.new(co_canon)
                    nvs.append(vmap[vi])
                try:
                    nf = bm_it.faces.new(nvs)
                except ValueError:
                    continue
                for li, lp_d in zip(poly.loop_indices, nf.loops):
                    lp_d[uv_it_dst].uv = uv_src[li].uv
            me_it = bpy.data.meshes.new(f"tmp_it_{nm}")
            bm_it.to_mesh(me_it)
            bm_it.free()
            ob_it = bpy.data.objects.new(me_it.name, me_it)
            sc.collection.objects.link(ob_it)

            rule = ITEM_RULES.get(nm, dict(sharp=12.0, occlude=True))
            m_it = c3d.project_texture(ob_it, con_it, sharp=rule["sharp"], name=f"tmp_mat_{nm}", occlude=rule["occlude"])
            add_bake_target(m_it, atlas_img)
            if rule.get("split_roof_z") is not None:
                m_rf = c3d.project_texture(ob_it, {"right": con_it["right"], "top": con_it["top"]},
                                           sharp=10.0, name=f"tmp_mat_{nm}_rf", occlude=rule["occlude"])
                add_bake_target(m_rf, atlas_img)
                ob_it.data.materials.clear()
                ob_it.data.materials.append(m_it); ob_it.data.materials.append(m_rf)
                for p in ob_it.data.polygons:
                    p.material_index = 1 if (p.center.z > rule["split_roof_z"] and p.normal.z > 0.25) else 0
            elif rule.get("front_back_y") is not None and "front" in con_it:
                m_fr = c3d.project_texture(ob_it, {"front": con_it["front"]}, sharp=1.0,
                                           name=f"tmp_mat_{nm}_fr", occlude=False)
                add_bake_target(m_fr, atlas_img)
                ob_it.data.materials.clear()
                ob_it.data.materials.append(m_it); ob_it.data.materials.append(m_fr)
                for p in ob_it.data.polygons:
                    p.material_index = 1 if (p.normal.y < -0.5 and p.center.y > rule["front_back_y"]) else 0

            bpy.ops.object.select_all(action="DESELECT")
            ob_it.select_set(True)
            bpy.context.view_layer.objects.active = ob_it
            bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_clear=False)

            bpy.data.objects.remove(ob_it, do_unlink=True)
            bpy.data.meshes.remove(me_it)

    bpy.data.objects.remove(ob_all, do_unlink=True)
    bpy.data.meshes.remove(me_all)

    atlas_img.filepath_raw = os.path.abspath(atlas_path)
    atlas_img.file_format = "PNG"
    atlas_img.save()
    atlas_img.pack()

    # Gán 1 vật liệu UV atlas duy nhất thay thế shop_vo trong collection này (giữ nguyên shop_kinh, shop_den, shop_bien, shop_bang)
    m_final = make_tex_mat(f"shop_vo_tex_{shop}_{tag}", atlas_img, uv_name="UVMap", rough=0.90, spec=0.0)
    for ob in objs:
        me = ob.data
        for si, m in enumerate(me.materials):
            if m and m.name == vo_name:
                me.materials[si] = m_final
        me.update()
    print(f"BAKED {shop}/{tag}: {atlas_path}")
    return atlas_path


def export_baked_glb(objs, path):
    """Xuất .glb Draco giữ COLOR_0 cho shop_den/shop_kinh, đặt COLOR_0=(1,1,1,1) trên lưới đã dán texture
    để Three.js GLTFLoader không nhân tối baseColorTexture × vertexColor."""
    bpy.ops.object.select_all(action="DESELECT")
    dup = []
    for o in objs:
        d = o.copy()
        d.data = o.data.copy()
        bpy.context.scene.collection.objects.link(d)
        dup.append(d)
    for d in dup:
        d.select_set(True)
    bpy.context.view_layer.objects.active = dup[0]
    bpy.ops.object.join()
    j = bpy.context.view_layer.objects.active
    names = []
    remap = {}
    for i, m in enumerate(j.data.materials):
        if m.name not in names:
            names.append(m.name)
        remap[i] = names.index(m.name)
    idx = [remap[p.material_index] for p in j.data.polygons]
    mats = [bpy.data.materials[n] for n in names]
    j.data.materials.clear()
    for m in mats:
        j.data.materials.append(m)
    j.data.polygons.foreach_set("material_index", idx)

    # Đặt Col = trắng trên các polygon có baseColorTexture để glTF hiển thị đúng độ sáng gốc
    textured_slots = {i for i, m in enumerate(mats) if any(k in m.name for k in ("shop_vo_tex", "shop_bien", "shop_bang"))}
    col_attr = j.data.color_attributes.get("Col")
    if col_attr and textured_slots:
        for p in j.data.polygons:
            if p.material_index in textured_slots:
                for li in p.loop_indices:
                    col_attr.data[li].color = (1.0, 1.0, 1.0, 1.0)
    j.data.update()

    os.makedirs(os.path.dirname(path), exist_ok=True)
    kw = dict(filepath=os.path.abspath(path), export_format="GLB", use_selection=True,
              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
              export_draco_position_quantization=14, export_draco_normal_quantization=10,
              export_draco_color_quantization=10, export_apply=True)
    try:
        bpy.ops.export_scene.gltf(export_vertex_color="NAME", export_vertex_color_name="Col",
                                  export_all_vertex_colors=False, **kw)
    except TypeError:
        kw.pop("export_draco_color_quantization", None)
        bpy.ops.export_scene.gltf(**kw)
    tris = S.tri_count([j])
    nmat = len(mats)
    bpy.data.objects.remove(j)
    return tris, nmat, os.path.getsize(path)


def process_shop(shop):
    blend_path = os.path.join(BLEND_DIR, f"{shop}.blend")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    sc = bpy.context.scene

    meta_ngoai = parse_items_meta(sc.get("c3d_items_ngoai", "{}"))
    meta_trong = parse_items_meta(sc.get("c3d_items_trong", "{}"))
    coll_ngoai = bpy.data.collections[f"ngoai_{shop}"]
    coll_trong = bpy.data.collections[f"trong_{shop}"]

    setup_sign_or_board(coll_ngoai, shop, meta_ngoai, "tex:bien")
    setup_sign_or_board(coll_trong, shop, meta_trong, "tex:bang_gia")

    bake_collection_atlas(shop, coll_ngoai, True, meta_ngoai)
    bake_collection_atlas(shop, coll_trong, False, meta_trong)

    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    objs_n = [o for o in coll_ngoai.objects if o.type == "MESH"]
    objs_t = [o for o in coll_trong.objects if o.type == "MESH"]
    glb_n = os.path.join(GLB_DIR, f"{shop}-ngoai.glb")
    glb_t = os.path.join(GLB_DIR, f"{shop}-trong.glb")
    tn, mn, kn_b = export_baked_glb(objs_n, glb_n)
    tt, mt, kt_b = export_baked_glb(objs_t, glb_t)

    json_path = os.path.join(GLB_DIR, f"{shop}.json")
    with open(json_path, "r", encoding="utf-8") as f:
        info = json.load(f)
    info["tam_giac"] = {"ngoai": tn, "trong": tt}
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(info, f, ensure_ascii=False, indent=1)

    rep = {"shop": shop,
           "ngoai": {"tam_giac": tn, "vat_lieu": mn, "kb": round(kn_b / 1024, 1)},
           "trong": {"tam_giac": tt, "vat_lieu": mt, "kb": round(kt_b / 1024, 1)}}
    print("BAKE_REPORT", json.dumps(rep, ensure_ascii=False))
    ok = tn <= 15000 and tt <= 30000 and mn <= 4 and mt <= 6
    print("BAKE_OK" if ok else "BAKE_FAIL")
    if not ok:
        raise RuntimeError(f"Over budget: {rep}")


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    shops = argv[argv.index("--shops") + 1].split(",") if "--shops" in argv else ["03", "04"]
    for sh in shops:
        process_shop(sh)
