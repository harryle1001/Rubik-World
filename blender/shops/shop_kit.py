"""shop_kit — bộ dựng tay (bmesh) cho 5 tiệm phố Rubik 3D: vỏ nhà 2 tầng chung + đồ vật nội thất.

Quy ước: 1 đơn vị = 1 m, gốc = tâm đáy lô, Blender Z-up, MẶT TIỀN (cửa) hướng -Y (glTF xuất ra +Z, Y-up).
Không texture ảnh: màu đặt theo đỉnh-góc (thuộc tính "Col", glTF COLOR_0) → 1 vật liệu/loại, ít draw call;
texture Flow (khi Anti có lượt) sẽ chiếu thêm qua concept3d — xem BAO-CAO.
Mỗi chi tiết thuộc 1 NHÓM (group) để render cắt lớp (ẩn trần/tường trước) mà vẫn xuất 1 lưới gộp.
"""
import bpy, bmesh, math, os, json
from mathutils import Matrix, Vector, Euler

PHI = 1.61803

# ---------------------------------------------------------------- bảng màu chốt (sRGB hex → linear)
HEX = dict(
    do="d8433a", luc="3f9f52", lam="3a6fcc", vang="f0c232", cam="ef8530", trang="f3efe6",
    go="a8744a", go_toi="6e4a30", dong="c9a24a", kem="efe3c8", hong="ee93a8", muc="3d2b3f",
    sat="3a3344", ngoi="c45a3a", chop="3f8a73",
    # sắc phụ (pha từ bảng chính, giữ cùng tông)
    ngoi_toi="9e4430", kem_toi="d9c9a8", go_sang="bf8a5c", da="f2c9a0", kinh="bfe3e6",
    nuoc="7cc7d6", kinh_toi="4a5566", vang_nhat="f6dc82", xanh_la="5bb86a", nau_dat="8a5a3a",
)


def lin(h):
    if isinstance(h, tuple):
        return h
    h = HEX.get(h, h)
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    f = lambda x: x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4
    return (f(c[0]), f(c[1]), f(c[2]), 1.0)


def mix(a, b, t):
    A, B = lin(a), lin(b)
    return tuple(A[i] * (1 - t) + B[i] * t for i in range(4))


def M(c=(0, 0, 0), s=(1, 1, 1), r=(0, 0, 0)):
    return Matrix.Translation(Vector(c)) @ Euler(r, "XYZ").to_matrix().to_4x4() @ Matrix.Diagonal((*s, 1.0))


class Kit:
    """Gom lưới theo (nhóm, vật liệu). Vật liệu: 'vo' đục, 'kinh' trong suốt, 'den' phát sáng nhẹ."""

    def __init__(self):
        self.parts = {}        # (group, mat) -> (bm, layer)
        self.group = "chung"
        self.solids = []       # hộp va chạm [cx, cy, w, d, rz] hệ Blender
        self.marks = {}        # điểm đánh dấu (cận cảnh, người bán...)
        self.base = Matrix.Identity(4)   # ma trận cha (đặt cụm đồ vật)
        self.lod = 1.0                   # hệ số bớt mặt cho cầu/trụ (vỏ ngoài nhìn từ phố)
        self._item_id = 0                # id cụm đồ đang dựng (0 = vỏ/mặc định)
        self.item_names = {}             # id -> (name, center, rz)

    def item(self, name, center=(0, 0, 0), rz=0.0):
        """Gắn nhãn c3d_item cho toàn bộ mặt dựng trong block để tách chấm concept3d từng món."""
        kit = self
        iid = len(self.item_names) + 1
        self.item_names[iid] = (name, tuple(center), float(rz))

        class _ItemCtx:
            def __enter__(s):
                s.prev = kit._item_id
                kit._item_id = iid

            def __exit__(s, *a):
                kit._item_id = s.prev
        return _ItemCtx()

    # ------------------------------------------------ nền
    def _bm(self, mat):
        key = (self.group, mat)
        if key not in self.parts:
            bm = bmesh.new()
            self.parts[key] = (bm, bm.loops.layers.float_color.new("Col"))
        bm, lay = self.parts[key]
        if not bm.faces.layers.int.get("c3d_item"):
            bm.faces.layers.int.new("c3d_item")
        return bm, lay

    def _paint(self, mat, n0, col, shade=True):
        """Tô màu TOÀN BỘ lưới tạm của khối vừa dựng rồi gộp vào lưới (nhóm, vật liệu).
        (Không dựa vào thứ tự mặt: bmesh tái dùng ô nhớ của mặt bị xoá → 'mặt mới = đuôi' sai.)"""
        tb, lay = self._tmp
        c = lin(col) if isinstance(col, str) else col
        for f in tb.faces:
            k = 1.0
            if shade:  # tô bóng nhẹ theo hướng mặt (giống concept tô cel) — mặt dưới tối hơn
                f.normal_update()
                k = 0.86 + 0.14 * max(0.0, f.normal.z) if f.normal.z >= -0.5 else 0.78
            for l in f.loops:
                l[lay] = (c[0] * k, c[1] * k, c[2] * k, c[3])
        if self._item_id:
            ilay = tb.faces.layers.int.new("c3d_item")
            for f in tb.faces:
                f[ilay] = self._item_id
        bm, _ = self._bm(mat)
        if not hasattr(self, "_me"):
            self._me = bpy.data.meshes.new("_kit_tmp")
        tb.to_mesh(self._me)
        bm.from_mesh(self._me)
        tb.free()
        self._tmp = None

    def _begin(self, mat):
        tb = bmesh.new()
        self._tmp = (tb, tb.loops.layers.float_color.new("Col"))
        return tb, 0

    def at(self, c=(0, 0, 0), rz=0.0):
        """Ngữ cảnh đặt cụm: with k.at((x,y,z), rz): ... (toạ độ con tương đối)."""
        kit = self

        class _Ctx:
            def __enter__(s):
                s.old = kit.base
                kit.base = kit.base @ M(c, r=(0, 0, rz))

            def __exit__(s, *a):
                kit.base = s.old
        return _Ctx()

    # ------------------------------------------------ khối cơ bản
    def box(self, c, s, col, r=(0, 0, 0), mat="vo", shade=True):
        bm, n0 = self._begin(mat)
        bmesh.ops.create_cube(bm, size=1.0, matrix=self.base @ M(c, s, r))
        self._paint(mat, n0, col, shade)

    def cyl(self, c, r, h, col, seg=8, r2=None, rot=(0, 0, 0), mat="vo", caps=True, sx=1.0, sy=1.0):
        seg = max(4, int(round(seg * self.lod)))
        if r2 is not None and r2 < 0.002:   # nón nhọn: bán kính 0 làm bmesh xoá đỉnh trùng → lệch thứ tự mặt
            r2 = 0.002
        bm, n0 = self._begin(mat)
        bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r,
                              radius2=r if r2 is None else r2, depth=h,
                              matrix=self.base @ M(c, (sx, sy, 1), rot))
        self._paint(mat, n0, col)

    def ball(self, c, r, col, seg=10, rings=6, s=(1, 1, 1), rot=(0, 0, 0), mat="vo"):
        seg = max(5, int(round(seg * self.lod)))
        rings = max(3, int(round(rings * self.lod)))
        bm, n0 = self._begin(mat)
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r,
                                  matrix=self.base @ M(c, s, rot))
        self._paint(mat, n0, col)

    def poly(self, pts, col, mat="vo", thick=0.0, both=False):
        """Đa giác phẳng (toạ độ 3D, đã qua self.base); thick>0 → đùn theo pháp tuyến."""
        bm, n0 = self._begin(mat)
        vs = [bm.verts.new(self.base @ Vector(p)) for p in pts]
        f = bm.faces.new(vs)
        f.normal_update()
        if thick > 0:
            r = bmesh.ops.extrude_face_region(bm, geom=[f], use_keep_orig=True)
            nv = [e for e in r["geom"] if isinstance(e, bmesh.types.BMVert)]
            bmesh.ops.translate(bm, verts=nv, vec=f.normal * thick)
            bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        elif both:
            bm.faces.new([bm.verts.new(v.co) for v in reversed(vs)])
        self._paint(mat, n0, col)

    def prism(self, pts2d, z0, z1, col, plane="XY", mat="vo"):
        """Lăng trụ từ đa giác 2D (đùn theo trục pháp). plane XY: đùn theo Z; XZ: đùn theo Y; YZ: đùn theo X."""
        def P(u, v, w):
            return {"XY": (u, v, w), "XZ": (u, w, v), "YZ": (w, u, v)}[plane]
        bm, n0 = self._begin(mat)
        bot = [bm.verts.new(self.base @ Vector(P(u, v, z0))) for u, v in pts2d]
        top = [bm.verts.new(self.base @ Vector(P(u, v, z1))) for u, v in pts2d]
        n = len(pts2d)
        bm.faces.new(list(reversed(bot)))
        bm.faces.new(top)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new([bot[i], bot[j], top[j], top[i]])
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        self._paint(mat, n0, col)

    def bar(self, a, b, w, col, mat="vo", h=None):
        """Thanh hộp nối 2 điểm (thanh sắt, dây, thanh gỗ chéo)."""
        a, b = Vector(a), Vector(b)
        d = b - a
        L = d.length
        if L < 1e-6:
            return
        q = d.normalized().to_track_quat("Z", "Y")
        bm, n0 = self._begin(mat)
        bmesh.ops.create_cube(bm, size=1.0, matrix=self.base @ Matrix.Translation((a + b) / 2) @ q.to_matrix().to_4x4()
                              @ Matrix.Diagonal((w, h or w, L, 1)))
        self._paint(mat, n0, col)

    def text(self, s, size, c, col, font=r"C:\Windows\Fonts\timesbd.ttf", depth=0.02, rot=(math.pi / 2, 0, 0),
             mat="vo", res=3, spacing=1.0):
        """Chữ tiếng Việt ĐÚNG DẤU (font Times New Roman Bold, chuỗi NFC) → lưới, căn giữa tại c."""
        cu = bpy.data.curves.new("txt", "FONT")
        cu.body = s
        cu.font = bpy.data.fonts.load(font, check_existing=True)
        cu.size = size
        cu.extrude = depth
        cu.align_x = "CENTER"
        cu.align_y = "CENTER"
        cu.resolution_u = res
        cu.space_character = spacing
        ob = bpy.data.objects.new("txt", cu)
        bpy.context.scene.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        bm, n0 = self._begin(mat)
        me.transform(self.base @ M(c, r=rot))
        bm.from_mesh(me)
        bpy.data.objects.remove(ob)
        bpy.data.curves.remove(cu)
        bpy.data.meshes.remove(me)
        self._paint(mat, n0, col, shade=False)

    # ------------------------------------------------ va chạm / đánh dấu
    def solid(self, cx, cy, w, d, rz=0.0):
        p = self.base @ Vector((cx, cy, 0))
        rz0 = self.base.to_euler().z
        self.solids.append([round(p.x, 3), round(p.y, 3), round(w, 3), round(d, 3), round(rz + rz0, 4)])

    def mark(self, name, c):
        p = self.base @ Vector(c)
        self.marks[name] = [round(p.x, 3), round(p.y, 3), round(p.z, 3)]

    # ------------------------------------------------ xuất
    def materials(self):
        mats = {}
        for name, (alpha, emit, rough) in {"vo": (1.0, 0.0, 0.78), "kinh": (0.32, 0.0, 0.08),
                                            "den": (1.0, 0.9, 0.6)}.items():
            m = bpy.data.materials.get("shop_" + name) or bpy.data.materials.new("shop_" + name)
            m.use_nodes = True
            nt = m.node_tree
            nt.nodes.clear()
            out = nt.nodes.new("ShaderNodeOutputMaterial")
            bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
            att = nt.nodes.new("ShaderNodeVertexColor")
            att.layer_name = "Col"
            nt.links.new(att.outputs["Color"], bsdf.inputs["Base Color"])
            bsdf.inputs["Roughness"].default_value = rough
            bsdf.inputs["Alpha"].default_value = alpha
            if emit > 0:   # glTF không xuất emission theo màu đỉnh → hệ số ấm cố định (emissiveFactor)
                bsdf.inputs["Emission Color"].default_value = (0.42, 0.26, 0.12, 1.0)
                bsdf.inputs["Emission Strength"].default_value = emit
            nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
            if alpha < 1:
                try:
                    m.surface_render_method = "BLENDED"
                except Exception:
                    m.blend_method = "BLEND"
                m.use_backface_culling = False
            mats[name] = m
        return mats

    def build(self, prefix, coll_name):
        """Tạo 1 object/nhóm trong collection mới; trả về list object."""
        coll = bpy.data.collections.new(coll_name)
        bpy.context.scene.collection.children.link(coll)
        mats = self.materials()
        groups = {}
        for (g, mat), (bm, lay) in self.parts.items():
            groups.setdefault(g, []).append((mat, bm))
        objs = []
        for g, lst in groups.items():
            me = bpy.data.meshes.new(f"{prefix}_{g}")
            bmall = bmesh.new()
            slots = []
            for mat, bm in sorted(lst, key=lambda t: ["vo", "den", "kinh"].index(t[0])):
                tmp = bpy.data.meshes.new("tmp")
                bm.to_mesh(tmp)
                for p in tmp.polygons:
                    p.material_index = len(slots)
                n0 = len(bmall.faces)
                bmall.from_mesh(tmp)
                bpy.data.meshes.remove(tmp)
                slots.append(mat)
            bmall.to_mesh(me)
            bmall.free()
            for mat in slots:
                me.materials.append(mats[mat])
            if me.color_attributes.get("Col"):
                me.color_attributes.active_color = me.color_attributes["Col"]
            ob = bpy.data.objects.new(f"{prefix}_{g}", me)
            ob["nhom"] = g
            coll.objects.link(ob)
            objs.append(ob)
        for bm, _ in self.parts.values():
            bm.free()
        self.parts = {}
        return objs


def tri_count(objs):
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs)


def export_glb(objs, path):
    """Nhân bản + gộp tất cả object → 1 lưới, xuất .glb nén Draco (giữ COLOR_0)."""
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
    # gộp vật liệu trùng tên (mỗi nhóm có slot riêng) → mỗi vật liệu 1 primitive
    names = []
    remap = {}
    for i, m in enumerate(j.data.materials):
        if m.name not in names:
            names.append(m.name)
        remap[i] = names.index(m.name)
    idx = [remap[p.material_index] for p in j.data.polygons]
    mats = [bpy.data.materials[n] for n in names]
    j.data.materials.clear()            # clear() đặt lại material_index → gán lại SAU khi nạp vật liệu
    for m in mats:
        j.data.materials.append(m)
    j.data.polygons.foreach_set("material_index", idx)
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
    tris = tri_count([j])
    nmat = len(mats)
    bpy.data.objects.remove(j)
    return tris, nmat, os.path.getsize(path)


# ================================================================ VỎ NHÀ CHUNG (tiệm 2 tầng kiểu phố cổ)
W, D, H1, H2 = 6.8, 8.5, 3.4, 3.4
SLOPE = 0.5536
FRONT = -D / 2          # mặt tiền y = -4.25
DOOR_W, DOOR_H = 1.6, 2.6
OPEN_X = 2.4            # ô mở mặt tiền tầng trệt |x| ≤ 2.4
OPEN_H = 2.9
WT = 0.2                # dày tường


def louver(k, c, w, h, col="chop", n=None, axis="x", depth=0.05):
    """Cánh cửa chớp: khung + nan nghiêng. axis='x' → cánh nằm trong mặt XZ (mặt tiền), 'y' → mặt YZ (hông)."""
    n = n or max(5, int(h / 0.24))
    x, y, z = c
    if axis == "x":
        k.box((x, y, z), (w, depth, h), mix(col, "muc", 0.25))
        for i in range(n):
            zz = z - h / 2 + 0.12 + i * (h - 0.24) / (n - 1)
            k.box((x, y - depth * 0.6, zz), (w - 0.08, 0.02, 0.1), col, r=(0.6, 0, 0))
    else:
        k.box((x, y, z), (depth, w, h), mix(col, "muc", 0.25))
        sgn = 1 if x > 0 else -1
        for i in range(n):
            zz = z - h / 2 + 0.12 + i * (h - 0.24) / (n - 1)
            k.box((x + sgn * depth * 0.6, y, zz), (0.02, w - 0.08, 0.1), col, r=(0, -0.6 * sgn, 0))


def window2(k, x, z, w=1.0, h=1.85, side=None):
    """Cửa sổ kép kính + khung xanh + 2 cánh chớp mở áp tường (tầng 2)."""
    if side is None:   # mặt tiền
        y = FRONT - 0.02
        k.box((x, y + 0.03, z), (w + 0.16, 0.06, h + 0.16), "chop")
        k.box((x, y - 0.0, z), (w, 0.04, h), "kinh_toi")
        for dx in (-w / 4, w / 4):          # đố dọc + ngang
            k.box((x + dx, y - 0.03, z), (0.05, 0.03, h), "chop")
        k.box((x, y - 0.03, z), (0.07, 0.03, h), "chop")
        k.box((x, y - 0.03, z + h * 0.18), (w, 0.03, 0.05), "chop")
        k.box((x, y - 0.03, z - h * 0.22), (w, 0.03, 0.05), "chop")
        k.box((x, y - 0.06, z - h / 2 - 0.1), (w + 0.3, 0.14, 0.07), "go")     # bậu
        k.box((x, y - 0.03, z + h / 2 + 0.12), (w + 0.3, 0.1, 0.1), "go")      # lanh tô
        for sg in (-1, 1):
            louver(k, (x + sg * (w / 2 + 0.06 + w / 4), y - 0.06, z), w / 2, h, axis="x")
    else:
        sg = side
        xx = sg * (W / 2 + 0.02)
        k.box((xx - sg * 0.03, x, z), (0.06, w + 0.16, h + 0.16), "chop")
        k.box((xx, x, z), (0.04, w, h), "kinh_toi")
        k.box((xx + sg * 0.03, x, z), (0.03, 0.07, h), "chop")
        k.box((xx + sg * 0.03, x, z + h * 0.18), (0.03, w, 0.05), "chop")
        k.box((xx + sg * 0.06, x, z - h / 2 - 0.1), (0.14, w + 0.3, 0.07), "go")
        for s2 in (-1, 1):
            louver(k, (xx + sg * 0.06, x + s2 * (w / 2 + 0.06 + w / 4), z), w / 2, h, axis="y")


def plant(k, c, s=1.0, pot="sat", leaf="luc"):
    x, y, z = c
    k.cyl((x, y, z + 0.13 * s), 0.13 * s, 0.26 * s, pot, seg=8, r2=0.16 * s)
    k.cyl((x, y, z + 0.25 * s), 0.14 * s, 0.02, "nau_dat", seg=8)
    for i in range(9):
        a = i * 2.39996
        tilt = 0.45 + 0.15 * (i % 2)
        L = (0.42 + 0.1 * (i % 3)) * s
        k.cyl((x + math.cos(a) * 0.08 * s, y + math.sin(a) * 0.08 * s, z + 0.26 * s + L * 0.45), 0.055 * s, L,
              leaf if i % 2 else mix(leaf, "vang", 0.2), seg=4, r2=0.0,
              rot=(math.cos(a + 1.57) * -tilt, math.sin(a + 1.57) * tilt, 0))


def shell(k, awning="luc", sign="BẠN NHỎ BỐN CHÂN", sign_size=0.34, apron_y=-0.78, apron_w=W + 1.32, apron_d=D + 1.62):
    """Vỏ nhà ngoài: tường, cột gỗ, ban công sắt + cây, cửa sổ chớp, biển hiệu, mái hiên sọc, mái ngói."""
    k.group = "vo"
    k.box((0, apron_y, 0.02), (apron_w, apron_d, 0.04), mix("kem_toi", "kinh_toi", 0.35))                 # bó vỉa & nền đá quanh nhà (khớp plan/top)
    zt = H1 + H2
    # --- tường kem 3 mặt + sau (2 tầng), chân tường gỗ 0,55 m
    k.box((0, D / 2 - WT / 2, zt / 2), (W, WT, zt), "kem")                        # sau
    for sg in (-1, 1):
        k.box((sg * (W / 2 - WT / 2), 0, zt / 2), (WT, D, zt), "kem")            # hông
        k.box((sg * (W / 2 + 0.01), 0, 0.275), (0.04, D, 0.55), "go")            # chân tường hông
        k.box((sg * (W / 2 + 0.015), 0, 0.56), (0.05, D, 0.05), "go_toi")
    k.box((0, D / 2 + 0.01, 0.275), (W, 0.04, 0.55), "go")
    k.box((0, FRONT + WT / 2, H1 + H2 / 2), (W, WT, H2), "kem")                    # mặt tiền tầng 2
    # --- tầng trệt mặt tiền: dầm đầu cửa + 2 mảng cửa chớp xếp + ô kính bày hàng + khung cửa đi
    k.box((0, FRONT + 0.1, OPEN_H + (H1 - OPEN_H) / 2), (W, 0.3, H1 - OPEN_H), "go")
    for sg in (-1, 1):
        xc = sg * (OPEN_X + (W / 2 - 0.25 - OPEN_X) / 2)
        k.box((xc, FRONT + 0.12, OPEN_H / 2), (W / 2 - 0.25 - OPEN_X, 0.2, OPEN_H), "kem")
        for i in range(3):   # cửa chớp xếp (3 cánh dựng đứng)
            louver(k, (sg * (OPEN_X + 0.13 + i * 0.002), FRONT - 0.02 - i * 0.05, OPEN_H / 2), 0.26, OPEN_H - 0.1,
                   axis="x", n=12)
        # ô kính bày hàng (thấy lờ mờ bên trong) + khung gỗ + bệ
        x0, x1 = sg * DOOR_W / 2, sg * OPEN_X
        xm = (x0 + x1) / 2
        k.box((xm, FRONT + 0.15, 0.3), (abs(x1 - x0), 0.24, 0.6), "go_toi")
        k.box((xm, FRONT + 0.15, 0.62), (abs(x1 - x0) + 0.04, 0.3, 0.05), "go")
        k.box((xm, FRONT + 0.15, 1.75), (abs(x1 - x0), 0.03, 2.25), "kinh", mat="kinh")
        k.box((xm, FRONT + 0.13, 1.75), (0.05, 0.06, 2.25), "go")
        k.box((xm, FRONT + 0.13, 2.0), (abs(x1 - x0), 0.06, 0.05), "go")
        k.box((sg * (DOOR_W / 2 + 0.04), FRONT + 0.13, OPEN_H / 2), (0.08, 0.12, OPEN_H), "go_toi")   # khung cửa
        # cánh cửa đi mở hẳn vào trong (áp vào ô kính)
        k.box((sg * (DOOR_W / 2 - 0.02), FRONT + 0.2 + 0.4, DOOR_H / 2), (0.05, 0.78, DOOR_H), "go")
        k.box((sg * (DOOR_W / 2 - 0.05), FRONT + 0.2 + 0.4, DOOR_H * 0.62), (0.02, 0.52, 1.1), "kinh", mat="kinh")
    k.box((0, FRONT + 0.13, DOOR_H + 0.05), (DOOR_W + 0.16, 0.12, 0.1), "go_toi")
    k.box((0, FRONT + 0.25, 0.02), (DOOR_W, 0.5, 0.04), "go_toi")                    # ngưỡng
    # --- cột gỗ 4 góc + dầm tầng + dầm mái + mũ cột
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.box((sx * (W / 2 - 0.12), sy * (D / 2 - 0.12), zt / 2), (0.34, 0.34, zt), "go")
            k.box((sx * (W / 2 - 0.12), sy * (D / 2 - 0.12), zt - 0.08), (0.46, 0.46, 0.2), "go_toi")
    k.box((0, FRONT - 0.03, zt - 0.17), (W + 0.1, 0.16, 0.34), "go")
    for sg in (-1, 1):
        k.box((sg * (W / 2 + 0.03), 0, zt - 0.17), (0.16, D + 0.1, 0.34), "go")
        k.box((sg * (W / 2 + 0.03), 0, H1 + 0.12), (0.12, D, 0.24), "go")
    # --- ban công: sàn + diềm + lan can sắt + chậu cây
    by0, by1 = FRONT - 0.95, FRONT
    k.box((0, (by0 + by1) / 2, H1 + 0.1), (W - 0.2, by1 - by0, 0.2), "go")
    k.box((0, by0 + 0.03, H1 + 0.1), (W - 0.15, 0.1, 0.3), "go_toi")
    for sg in (-1, 1):     # con-sơn đỡ ban công
        for xx in (sg * 1.2, sg * 2.9):
            k.poly([(xx - 0.05, by1, H1 - 0.5), (xx - 0.05, by1, H1), (xx - 0.05, by0 + 0.2, H1)], "go_toi", thick=0.1)
    zr0, zr1 = H1 + 0.25, H1 + 1.05
    xs = W / 2 - 0.15
    for z in (zr0, zr1, zr1 - 0.12):
        k.box((0, by0 + 0.06, z), (2 * xs, 0.05, 0.05), "sat")
        for sg in (-1, 1):
            k.box((sg * xs, (by0 + by1) / 2, z), (0.05, by1 - by0, 0.05), "sat")
    n = 38
    for i in range(n + 1):
        x = -xs + i * 2 * xs / n
        k.box((x, by0 + 0.06, (zr0 + zr1) / 2), (0.025, 0.025, zr1 - zr0), "sat")
    for i in range(0, n, 2):   # vòng trang trí giữa 2 nan
        x = -xs + (i + 1) * 2 * xs / n
        k.box((x, by0 + 0.06, zr1 - 0.06), (0.06, 0.02, 0.06), "sat", r=(0, 0.785, 0))
    for sg in (-1, 1):
        for j in range(6):
            y = by0 + 0.06 + j * (by1 - by0 - 0.1) / 5
            k.box((sg * xs, y, (zr0 + zr1) / 2), (0.025, 0.025, zr1 - zr0), "sat")
    for x, s, pot in ((-2.7, 1.7, "sat"), (-0.85, 1.0, "lam"), (-0.2, 1.15, "trang"), (0.5, 1.05, "kem_toi"),
                      (2.7, 1.7, "sat")):
        plant(k, (x, by0 + 0.45, H1 + 0.2), s, pot=pot)
    # --- tầng 2: 3 cửa sổ mặt tiền + cửa sổ 2 hông + cửa ban công giữa
    zw = H1 + 1.65
    window2(k, -1.95, zw, 1.0, 1.95)
    window2(k, 0.0, zw - 0.05, 0.85, 1.75)
    window2(k, 1.95, zw, 1.0, 1.95)
    for sg in (-1, 1):
        window2(k, 0.2, zw, 0.95, 1.75, side=sg)
    # --- biển hiệu gỗ tối, viền đồng, chữ đúng dấu
    sy = by0 - 0.12
    with k.item("tex:bien", (0, sy - 0.06, H1 + 0.62)):
        k.box((0, sy, H1 + 0.62), (3.2, 0.08, 0.72), "dong")
        k.box((0, sy - 0.03, H1 + 0.62), (3.04, 0.06, 0.58), "go_toi")
        for sg in (-1, 1):
            k.box((sg * 1.62, sy - 0.02, H1 + 0.62), (0.14, 0.1, 0.84), "dong")
        k.text(sign, sign_size, (0, sy - 0.065, H1 + 0.6), "vang_nhat", depth=0.0, res=1)
    # --- mái hiên sọc + diềm lượn sóng + thanh chống gỗ
    ax0, ax1 = -W / 2 + 0.1, W / 2 - 0.1
    ya, yb = FRONT - 0.02, FRONT - 1.75
    za, zb = 3.22, 2.62
    ns = 16
    sw = (ax1 - ax0) / ns
    ang = math.atan2(za - zb, ya - yb)
    L = math.hypot(ya - yb, za - zb)
    for i in range(ns):
        x = ax0 + (i + 0.5) * sw
        col = awning if i % 2 == 0 else "trang"
        k.box((x, (ya + yb) / 2, (za + zb) / 2), (sw, L, 0.03), col, r=(ang, 0, 0))
        # diềm: nửa vòng cung dưới mỗi sọc
        pts = [(x - sw / 2, yb - 0.01, zb)]
        for t in range(7):
            a = math.pi + t * math.pi / 6
            pts.append((x + math.cos(a) * sw / 2, yb - 0.01, zb - 0.16 + math.sin(a) * 0.12))
        pts.append((x + sw / 2, yb - 0.01, zb))
        k.poly(list(reversed(pts)), col, thick=0.02)
    k.box((0, yb + 0.02, zb + 0.01), (ax1 - ax0, 0.04, 0.05), "go_toi")
    for sg in (-1, 1):
        k.bar((sg * (W / 2 - 0.15), FRONT - 0.02, 1.9), (sg * (W / 2 - 0.15), yb + 0.08, zb - 0.02), 0.06, "go")
        k.bar((sg * (W / 2 - 0.15), yb + 0.08, zb - 0.02), (sg * (W / 2 - 0.15), yb + 0.08, zb + 0.05), 0.07, "go_toi")
    # --- mái ngói 2 dốc (bờ nóc dọc X) + đầu hồi + diềm trắng
    k.group = "mai"
    ov = 0.45
    rise = (D / 2) * math.tan(SLOPE)
    ztop = zt + rise
    run = D / 2 + ov
    Ls = run / math.cos(SLOPE)
    xr = W / 2 + 0.28
    for sg in (-1, 1):   # sg=-1 dốc trước
        yc = sg * (run / 2)
        zc = ztop - (run / 2) * math.tan(SLOPE) + 0.08
        rx = -sg * SLOPE
        k.box((0, yc, zc), (2 * xr, Ls, 0.12), "ngoi_toi", r=(rx, 0, 0))
        # hàng ngói ống chạy theo dốc
        nc = 26
        for i in range(nc):
            x = -xr + (i + 0.5) * 2 * xr / nc
            k.cyl((x, yc, zc + 0.08 * math.cos(SLOPE)), 0.085, Ls - 0.05, "ngoi" if i % 3 else mix("ngoi", "cam", 0.18),
                  seg=6, rot=(rx + math.pi / 2, 0, 0), caps=False, sy=0.7)
        nr = 11
        for j in range(nr):   # gờ hàng ngói (nhịp lớp)
            t = (j + 0.5) / nr
            yy = sg * (t * run)
            zz = ztop - t * run * math.tan(SLOPE) + 0.17
            k.box((0, yy, zz), (2 * xr, 0.05, 0.05), "ngoi_toi", r=(rx, 0, 0))
        # diềm mái trước/sau (sơn trắng như concept)
        ye = sg * run
        ze = ztop - run * math.tan(SLOPE) + 0.02
        k.box((0, ye, ze), (2 * xr + 0.04, 0.08, 0.2), "trang")
    k.cyl((0, 0, ztop + 0.24), 0.13, 2 * xr + 0.1, "ngoi_toi", seg=8, rot=(0, math.pi / 2, 0))   # bờ nóc
    for sg in (-1, 1):
        k.box((sg * (xr + 0.08), 0, ztop + 0.3), (0.2, 0.36, 0.34), "trang")                 # đầu bờ nóc
        k.box((sg * (xr + 0.08), 0, ztop + 0.52), (0.14, 0.2, 0.14), "trang")
        # tường hồi tam giác
        k.poly([(sg * (W / 2 - 0.02), -D / 2, zt), (sg * (W / 2 - 0.02), D / 2, zt),
                (sg * (W / 2 - 0.02), 0, ztop)][::(1 if sg > 0 else -1)], "kem", thick=0.18)
        # ván diềm hồi (trắng) theo 2 dốc
        for sy2 in (-1, 1):
            k.bar((sg * (xr + 0.02), sy2 * (run + 0.02), ztop - run * math.tan(SLOPE) + 0.05),
                  (sg * (xr + 0.02), 0, ztop + 0.18), 0.08, "trang", h=0.24)
        # đầu đuôi diềm cong nhẹ (chi tiết đầu đao nhỏ)
        for sy2 in (-1, 1):
            k.box((sg * (xr + 0.03), sy2 * (run + 0.05), ztop - run * math.tan(SLOPE) + 0.16), (0.12, 0.16, 0.22),
                  "trang", r=(sy2 * -0.4, 0, 0))
        k.box((sg * (W / 2 + 0.02), 0, zt + rise * 0.42), (0.06, 0.55, 0.38), "go_toi")          # lỗ thông gió hồi
        k.box((sg * (W / 2 + 0.05), 0, zt + rise * 0.42), (0.03, 0.42, 0.26), "chop")
    k.group = "vo"


def inner_room(k, dim=0.0, window_wall="trai", window_y=-1.0, front=True):
    """Phòng trong tầng trệt (vỏ trong): sàn ván, 4 tường kem + chân tường gỗ tối + cột, trần ván + dầm.
    dim>0 → tối bớt (bản mờ nhìn qua kính ở vỏ ngoài)."""
    ix, iy = W / 2 - WT, D / 2 - WT
    c = lambda h: mix(h, "muc", dim) if dim else h
    k.group = "san"
    nplank = 22
    pw = 2 * ix / nplank
    for i in range(nplank):
        x = -ix + (i + 0.5) * pw
        col = "go" if i % 3 == 0 else ("go_sang" if i % 3 == 1 else mix("go", "go_toi", 0.25))
        k.box((x, 0, 0.02), (pw - 0.012, 2 * iy, 0.04), c(col))
    for j in range(1, 4):   # mạch nối ván so le
        for i in range(0, nplank, 2):
            x = -ix + (i + 0.5 + (j % 2)) * pw
            if x < ix:
                k.box((x, -iy + j * 2 * iy / 4, 0.041), (pw - 0.02, 0.015, 0.003), c("go_toi"))
    # tường trong
    k.group = "tuong_sau"
    k.box((0, iy + 0.01, H1 / 2), (2 * ix, 0.02, H1), c("kem"))
    k.box((0, iy - 0.02, 0.14), (2 * ix, 0.05, 0.28), c("go_toi"))
    k.box((0, iy - 0.03, H1 - 0.15), (2 * ix, 0.08, 0.3), c("go"))
    for sg in (-1, 1):
        k.group = "tuong_phai" if sg > 0 else "tuong_trai"
        k.box((sg * (ix + 0.01), 0, H1 / 2), (0.02, 2 * iy, H1), c("kem"))
        k.box((sg * (ix - 0.02), 0, 0.14), (0.05, 2 * iy, 0.28), c("go_toi"))
        k.box((sg * (ix - 0.03), 0, H1 - 0.15), (0.08, 2 * iy, 0.3), c("go"))
        for yy in (-iy + 0.12, 0.0, iy - 0.12):
            k.box((sg * (ix - 0.1), yy, H1 / 2), (0.22, 0.24, H1), c("go"))
    if front:
        k.group = "tuong_truoc"
        y = -iy - 0.01
        for sg in (-1, 1):
            k.box((sg * (OPEN_X + (ix - OPEN_X) / 2), y, H1 / 2), (ix - OPEN_X, 0.02, H1), c("kem"))
            x0, x1 = sg * DOOR_W / 2, sg * OPEN_X
            xm = (x0 + x1) / 2
            k.box((xm, y + 0.12, 0.3), (abs(x1 - x0), 0.24, 0.6), c("go_toi"))
            k.box((xm, y + 0.12, 0.62), (abs(x1 - x0) + 0.04, 0.3, 0.05), c("go"))
            k.box((xm, y + 0.02, 1.75), (abs(x1 - x0), 0.03, 2.25), "kinh", mat="kinh")
            k.box((xm, y + 0.04, 1.75), (0.05, 0.05, 2.25), c("go"))
            k.box((xm, y + 0.04, 2.0), (abs(x1 - x0), 0.05, 0.05), c("go"))
            k.box((sg * (DOOR_W / 2 + 0.04), y + 0.04, OPEN_H / 2), (0.08, 0.1, OPEN_H), c("go_toi"))
            k.box((sg * (DOOR_W / 2 - 0.02), y + 0.45, DOOR_H / 2), (0.05, 0.78, DOOR_H), c("go"))
            k.box((sg * (DOOR_W / 2 - 0.05), y + 0.45, DOOR_H * 0.62), (0.02, 0.52, 1.1), "kinh", mat="kinh")
            k.box((sg * (ix - 0.1), y + 0.12, H1 / 2), (0.22, 0.24, H1), c("go"))
        k.box((0, y, OPEN_H + (H1 - OPEN_H) / 2), (2 * ix, 0.02, H1 - OPEN_H), c("kem"))
        k.box((0, y + 0.03, OPEN_H + 0.05), (2 * OPEN_X + 0.1, 0.08, 0.12), c("go"))
    k.group = "tran"
    k.box((0, 0, H1 - 0.02), (2 * ix, 2 * iy, 0.04), c(mix("go_sang", "kem", 0.35)))
    for j in range(5):
        k.box((0, -iy + (j + 0.5) * 2 * iy / 5, H1 - 0.12), (2 * ix, 0.16, 0.18), c("go"))
    k.group = "noi"


def wall_window(k, side, y, z=1.55, w=1.3, h=1.15):
    """Cửa sổ chớp đóng trên tường trong (concept: ô chớp xanh)."""
    ix = W / 2 - WT
    sg = 1 if side == "phai" else -1
    x = sg * (ix - 0.03)
    k.box((x, y, z), (0.04, w + 0.14, h + 0.14), "go_toi")
    for s2 in (-1, 1):
        louver(k, (x - sg * 0.03, y + s2 * w / 4, z), w / 2 - 0.03, h, axis="y", n=8)
    k.box((x - sg * 0.08, y, z - h / 2 - 0.07), (0.14, w + 0.25, 0.05), "go")


def back_window(k, x, z=1.6, w=1.3, h=1.15):
    iy = D / 2 - WT
    y = iy - 0.03
    k.box((x, y, z), (w + 0.14, 0.04, h + 0.14), "go_toi")
    for s2 in (-1, 1):
        louver(k, (x + s2 * w / 4, y - 0.03, z), w / 2 - 0.03, h, axis="x", n=8)
    k.box((x, y - 0.08, z - h / 2 - 0.07), (w + 0.25, 0.14, 0.05), "go")


# ================================================================ ĐỒ VẬT DÙNG CHUNG
def counter(k, c, w=2.4, d=0.7, h=1.0, rz=0.0, top="go"):
    with k.at(c, rz):
        k.box((0, 0, h / 2), (w, d, h), "go")
        k.box((0, 0, h + 0.03), (w + 0.1, d + 0.1, 0.06), top)
        for i in range(int(w / 0.3)):   # ván dọc mặt trước
            k.box((-w / 2 + 0.15 + i * 0.3, -d / 2 - 0.01, h / 2), (0.02, 0.02, h - 0.1), "go_toi")
        k.box((0, -d / 2 - 0.02, 0.06), (w, 0.04, 0.12), "go_toi")
        k.solid(0, 0, w + 0.1, d + 0.1)


def register(k, c, rz=0.0, s=1.0):
    """Máy tính tiền kiểu cổ (đồng)."""
    with k.at(c, rz):
        S = lambda *v: tuple(x * s for x in v)
        k.box(S(0, 0, 0.09), S(0.42, 0.34, 0.18), "dong")
        k.box(S(0, 0.04, 0.24), S(0.36, 0.22, 0.14), mix("dong", "vang", 0.3), r=(-0.35, 0, 0))
        k.box(S(0, 0.13, 0.36), S(0.3, 0.05, 0.16), "dong")
        k.box(S(0, 0.11, 0.37), S(0.24, 0.02, 0.09), "kem")
        for i in range(3):
            for j in range(3):
                k.box(S(-0.1 + i * 0.1, -0.02 + j * 0.06, 0.3 + j * 0.02), S(0.06, 0.04, 0.02), "kem", r=(-0.35, 0, 0))
        k.box(S(0, -0.19, 0.06), S(0.4, 0.06, 0.1), mix("dong", "go_toi", 0.3))


def seller(k, c, apron="luc", rz=0.0, hair="muc"):
    """Người bán chibi (cậu bé tóc đen, áo trắng, tạp dề) — tỷ lệ chuẩn 0.46 W/H, khớp concept Flow."""
    with k.at(c, rz):
        for sg in (-1, 1):
            k.cyl((sg * 0.10, 0, 0.21), 0.095, 0.42, "muc", seg=8)
            k.box((sg * 0.10, -0.03, 0.04), (0.17, 0.21, 0.08), "go_toi")
        k.cyl((0, 0, 0.64), 0.25, 0.44, "trang", seg=10, r2=0.22)
        k.box((0, -0.20, 0.60), (0.37, 0.05, 0.42), apron)
        k.box((0, -0.21, 0.82), (0.25, 0.04, 0.11), apron)
        for sg in (-1, 1):
            k.bar((sg * 0.13, -0.19, 0.87), (sg * 0.17, 0.1, 0.87), 0.025, apron)
            k.cyl((sg * 0.29, -0.01, 0.66), 0.072, 0.34, "trang", seg=6, rot=(0.06, -sg * 0.22, 0))
            k.ball((sg * 0.33, -0.02, 0.48), 0.064, "da", seg=6, rings=4)
        k.cyl((0, 0, 0.88), 0.085, 0.06, "da", seg=6)
        k.ball((0, 0.02, 1.18), 0.33, "da", seg=12, rings=8, s=(1.06, 1.18, 0.94))
        k.ball((0, 0.08, 1.26), 0.35, hair, seg=12, rings=8, s=(1.08, 1.26, 0.88))
        k.box((0, -0.27, 1.36), (0.42, 0.16, 0.11), hair, r=(0.35, 0, 0))   # mái tóc trước
        for sg in (-1, 1):
            k.ball((sg * 0.11, -0.35, 1.17), 0.040, "muc", seg=6, rings=4, s=(1, 0.5, 1.2))
            k.ball((sg * 0.19, -0.32, 1.10), 0.048, "hong", seg=6, rings=4, s=(1, 0.4, 0.6))
            k.ball((sg * 0.33, 0.02, 1.16), 0.062, "da", seg=6, rings=4)
        k.box((0, -0.37, 1.08), (0.095, 0.02, 0.022), "do")
        k.mark("nguoi_ban", (0, 0, 0))


def basket(k, c, fill="len", r=0.26):
    """Giỏ mây + đồ chơi (len: cuộn len, xuong: xương gặm) — vòm len tròn khớp concept."""
    x, y, z = c
    k.cyl((x, y, z + 0.04), r * 0.72, 0.08, mix("dong", "go_toi", 0.2), seg=12, r2=r * 0.92)
    k.cyl((x, y, z + 0.16), r * 0.92, 0.16, "dong", seg=12, r2=r * 1.15)
    for i in range(3):
        k.cyl((x, y, z + 0.06 + i * 0.068), r * (0.90 + i * 0.09), 0.018, mix("dong", "go_toi", 0.35), seg=12)
    k.cyl((x, y, z + 0.25), r * 1.18, 0.048, mix("dong", "go", 0.3), seg=12)
    k.cyl((x, y, z + 0.22), r * 1.06, 0.02, "go_toi", seg=12)
    if fill == "len":
        for i, col in enumerate(("luc", "lam", "do", "hong", "vang")):
            a = i * 1.26 - 0.35
            rr = r * 0.44 if i > 0 else r * 0.08
            zz = z + (0.35 if i in (0, 2) else 0.30)
            k.ball((x + math.cos(a) * rr, y + math.sin(a) * rr, zz), r * 0.54, col, seg=8, rings=5)
        bone(k, (x + r * 0.54, y - r * 0.12, z + 0.40), r * 1.50, -0.35, tilt=0.58)
    else:
        for i in range(4):
            a = i * 1.57 + 0.3
            bone(k, (x + math.cos(a) * r * 0.36, y + math.sin(a) * r * 0.36, z + 0.35 + 0.04 * i), 0.34, a,
                 tilt=0.55 if i % 2 else -0.35)
        k.ball((x + 0.05, y, z + 0.36), r * 0.38, "lam", seg=8, rings=5)


def bone(k, c, L, rz=0.0, tilt=0.0, col="trang"):
    with k.at(c, rz):
        k.cyl((0, 0, 0), 0.03, L * 0.75, col, seg=6, rot=(0, math.pi / 2 + tilt, 0))
        for sx in (-1, 1):
            for sy in (-1, 1):
                k.ball((sx * L * 0.4 * math.cos(tilt), sy * 0.035, -sx * L * 0.4 * math.sin(tilt)), 0.045, col,
                       seg=6, rings=4)


def bag(k, c, col, h=0.45, w=0.3, d=0.16, rz=0.0, label="xuong"):
    """Túi thức ăn: thân + mép gấp + nhãn trắng có hình xương/cá."""
    with k.at(c, rz):
        k.box((0, 0, h / 2), (w, d, h), col)
        k.box((0, 0, h + 0.03), (w * 0.92, d * 0.5, 0.06), mix(col, "muc", 0.2))
        k.box((0, -d / 2 - 0.005, h * 0.45), (w * 0.7, 0.01, h * 0.38), "trang")
        if label == "xuong":
            k.box((0, -d / 2 - 0.012, h * 0.45), (w * 0.38, 0.008, 0.035), "vang_nhat")
            for sx in (-1, 1):
                for sz in (-1, 1):
                    k.box((sx * w * 0.2, -d / 2 - 0.012, h * 0.45 + sz * 0.025), (0.045, 0.008, 0.04), "vang_nhat")
        else:
            k.box((-0.01, -d / 2 - 0.012, h * 0.45), (w * 0.34, 0.008, 0.07), "lam")
            k.poly([(w * 0.16, -d / 2 - 0.013, h * 0.45), (w * 0.27, -d / 2 - 0.013, h * 0.45 + 0.05),
                    (w * 0.27, -d / 2 - 0.013, h * 0.45 - 0.05)], "lam", both=True)
        k.box((0, -d / 2 - 0.005, h * 0.82), (w * 0.9, 0.01, 0.05), mix(col, "trang", 0.45))


def can(k, c, col, r=0.06, h=0.11):
    x, y, z = c
    k.cyl((x, y, z + h / 2), r, h, "trang", seg=8)
    k.cyl((x, y, z + h / 2), r + 0.002, h * 0.6, col, seg=8, caps=False)
    k.cyl((x, y, z + h + 0.002), r * 0.9, 0.006, "kem_toi", seg=8)


def bowl(k, c, col, r=0.13, food=True):
    x, y, z = c
    k.cyl((x, y, z + 0.035), r * 0.7, 0.07, col, seg=10, r2=r)
    if food:
        k.cyl((x, y, z + 0.06), r * 0.85, 0.02, "nau_dat", seg=10)
        for i in range(5):
            a = i * 1.25
            k.ball((x + math.cos(a) * r * 0.4, y + math.sin(a) * r * 0.4, z + 0.075), 0.022, mix("nau_dat", "cam", .3),
                   seg=5, rings=3)


def table(k, c, w, d, h, col="go", rz=0.0, shelf=True, solid=True):
    with k.at(c, rz):
        k.box((0, 0, h - 0.03), (w, d, 0.06), col)
        k.box((0, 0, h - 0.1), (w - 0.1, d - 0.1, 0.08), mix(col, "go_toi", 0.3))
        for sx in (-1, 1):
            for sy in (-1, 1):
                k.box((sx * (w / 2 - 0.06), sy * (d / 2 - 0.06), (h - 0.06) / 2), (0.07, 0.07, h - 0.06),
                      mix(col, "go_toi", 0.2))
        if shelf:
            k.box((0, 0, 0.18), (w - 0.12, d - 0.12, 0.04), mix(col, "go_toi", 0.15))
        if solid:
            k.solid(0, 0, w, d)


def shelf_unit(k, c, w, d, h, levels, col="go", rz=0.0, back=True):
    """Kệ gỗ nhiều tầng; trả về độ cao các mặt kệ."""
    zs = []
    with k.at(c, rz):
        for sx in (-1, 1):
            k.box((sx * (w / 2 - 0.03), 0, h / 2), (0.06, d, h), col)
        if back:
            k.box((0, d / 2 - 0.015, h / 2), (w, 0.03, h), mix(col, "go_toi", 0.35))
        for i in range(levels):
            z = 0.08 + i * (h - 0.1) / (levels - 1) if levels > 1 else 0.08
            k.box((0, 0, z), (w - 0.06, d, 0.04), col)
            k.box((0, -d / 2 + 0.01, z + 0.02), (w - 0.06, 0.03, 0.06), mix(col, "go_toi", 0.2))
            zs.append(z + 0.02)
        k.box((0, 0, h + 0.02), (w + 0.06, d + 0.04, 0.05), mix(col, "go_toi", 0.25))
        k.solid(0, 0, w, d)
    return zs


def hanging_lantern(k, c, col="do", r=0.27, mat="den", rope=0.10):
    """Lồng đèn tròn: thân cầu cân đối (W/H=0.58) + vòng treo chắc + nắp đồng + tua dưới."""
    x, y, z = c
    k.cyl((x, y, z + r * 1.02 + rope * 0.5), 0.055, rope, "kem", seg=8)
    k.ball((x, y, z), r, col, seg=14, rings=9, s=(1.04, 1.04, 0.94), mat=mat)
    k.cyl((x, y, z + r * 0.94), r * 0.48, 0.06, "dong", seg=10)
    k.cyl((x, y, z - r * 0.94), r * 0.48, 0.06, "dong", seg=10)
    k.cyl((x, y, z - r * 0.98 - 0.14), 0.048, 0.25, mix(col, "vang", 0.35), seg=8, r2=0.016)
    k.mark("_den", (x, y, z))


def star(n=5, ro=1.0, ri=0.42, a0=math.pi / 2):
    return [((ro if i % 2 == 0 else ri) * math.cos(a0 + i * math.pi / n),
             (ro if i % 2 == 0 else ri) * math.sin(a0 + i * math.pi / n)) for i in range(2 * n)]


def star_lantern(k, c, r=0.32, rz=0.0, rope=0.35, ring="do", tassel=True):
    """Đèn ông sao: vòng tre đỏ + ngôi sao vàng + giấy bóng đỏ (+ tua nếu treo)."""
    with k.at(c, rz):
        if rope > 0:
            k.bar((0, 0, r + 0.02), (0, 0, r + 0.02 + rope), 0.01, "go_toi")
        nseg = max(8, int(14 * k.lod))
        for i in range(nseg):
            a0, a1 = i * 2 * math.pi / nseg, (i + 1) * 2 * math.pi / nseg
            k.bar((math.cos(a0) * r, 0, math.sin(a0) * r), (math.cos(a1) * r, 0, math.sin(a1) * r), 0.028, ring)
        k.cyl((0, 0, 0), r * 0.96, 0.018, mix("do", "hong", 0.2), seg=14, rot=(math.pi / 2, 0, 0), mat="den")
        pts = [(x * r * 0.95, y * r * 0.95) for x, y in star()]
        k.prism(pts, -0.025, 0.025, "vang", plane="XZ", mat="den")
        pts2 = [(x * r * 0.48, y * r * 0.48) for x, y in star()]
        k.prism(pts2, -0.035, 0.035, "do", plane="XZ")
        if tassel:
            k.cyl((0, 0, -r - 0.14), 0.028, 0.26, "do", seg=6, r2=0.012)


def balloon(k, c, col, r=0.2, string_to=None):
    x, y, z = c
    k.ball((x, y, z), r, col, seg=10, rings=8, s=(1, 1, 1.18))
    k.cyl((x, y, z - r * 1.2), 0.03, 0.05, col, seg=5, r2=0.0)
    k.ball((x - r * 0.35, y - r * 0.6, z + r * 0.4), r * 0.2, mix(col, "trang", 0.6), seg=5, rings=3)
    if string_to:
        k.bar((x, y, z - r * 1.22), string_to, 0.006, "kem_toi")


def kite(k, c, rz=0.0, s=1.0, cols=("do", "vang", "lam", "luc"), tail=("do", "lam")):
    """Diều thoi 4 màu + khung tre + đuôi 2 dải."""
    with k.at(c, rz):
        T, B, L, R, C = (0, 0, 0.42 * s), (0, 0, -0.62 * s), (-0.38 * s, 0, 0), (0.38 * s, 0, 0), (0, 0, 0)
        for (a, b), col in zip(((T, L), (T, R), (B, L), (B, R)), cols):
            k.poly([C, a, b] if a == T and b == R or a == B and b == L else [C, b, a], col, thick=0.01)
        k.bar(T, B, 0.015, "go_toi")
        k.bar(L, R, 0.015, "go_toi")
        for i, col in enumerate(tail):
            x0 = (i - 0.5) * 0.08 * s
            p = (x0, 0.005, -0.62 * s)
            for j in range(5):
                q = (x0 + (0.06 if j % 2 == 0 else -0.06) * s, 0.005, p[2] - 0.17 * s)
                k.bar(p, q, 0.03 * s, col, h=0.004)
                p = q


def gift(k, c, w, d, h, col="do", band="vang", rz=0.0, bow=True):
    with k.at(c, rz):
        k.box((0, 0, h / 2), (w, d, h), col)
        k.box((0, 0, h + 0.01), (w + 0.02, d + 0.02, 0.04), mix(col, "muc", 0.12))
        k.box((0, 0, h / 2 + 0.006), (w * 0.16, d + 0.025, h + 0.03), band)
        k.box((0, 0, h / 2 + 0.006), (w + 0.025, d * 0.16, h + 0.03), band)
        if bow:
            for sg in (-1, 1):
                k.ball((sg * 0.05, 0, h + 0.05), 0.045, band, seg=6, rings=4, s=(1.3, 0.6, 0.8))
            k.cyl((0, -d * 0.2, h + 0.04), 0.06, 0.01, "dong", seg=10, rot=(math.pi / 2, 0, 0))


def mooncake(k, c, r=0.065):
    x, y, z = c
    k.cyl((x, y, z + 0.025), r, 0.05, mix("cam", "nau_dat", 0.35), seg=10)
    k.cyl((x, y, z + 0.051), r * 0.8, 0.004, mix("cam", "vang", 0.35), seg=10)
    for i in range(4):
        a = i * math.pi / 2
        k.box((x + math.cos(a) * r * 0.45, y + math.sin(a) * r * 0.45, z + 0.053), (0.02, 0.02, 0.004),
              mix("cam", "nau_dat", 0.6))


def crayon_cup(k, c, cup="lam"):
    x, y, z = c
    k.cyl((x, y, z + 0.07), 0.06, 0.14, cup, seg=8)
    for i, col in enumerate(("do", "vang", "luc", "lam", "cam", "hong")):
        a = i * 1.05
        k.cyl((x + math.cos(a) * 0.03, y + math.sin(a) * 0.03, z + 0.17 + 0.02 * (i % 3)), 0.011, 0.14, col, seg=5,
              rot=(math.cos(a) * 0.15, math.sin(a) * 0.15, 0))
        k.cyl((x + math.cos(a) * 0.035, y + math.sin(a) * 0.035, z + 0.255 + 0.02 * (i % 3)), 0.011, 0.03, col,
              seg=5, r2=0.0)


def seed_packet(k, c, flower="do", rz=0.0, tilt=0.35):
    with k.at(c, rz):
        k.box((0, 0, 0.11), (0.15, 0.012, 0.22), "kem", r=(tilt, 0, 0))
        k.box((0, -0.008, 0.13), (0.11, 0.004, 0.1), "trang", r=(tilt, 0, 0))
        k.ball((0, -0.03, 0.135), 0.025, flower, seg=6, rings=4, s=(1, 0.3, 1))
        k.box((0, -0.025, 0.08), (0.01, 0.006, 0.06), "luc", r=(tilt, 0, 0))
        k.box((0, -0.022, 0.2), (0.12, 0.004, 0.02), mix(flower, "go_toi", .2), r=(tilt, 0, 0))


# --------------------------------------------------------------- thú cưng chibi
def dog(k, c, rz=0.0, s=1.0, main="cam", light="trang", sit=True):
    """Chó con ngồi (shiba / cún tai cụp tuỳ màu)."""
    with k.at(c, rz):
        S = lambda *v: tuple(x * s for x in v)
        k.ball(S(0, 0.03, 0.17), 0.15 * s, main, seg=10, rings=7, s=(0.9, 1.0, 1.15))
        k.ball(S(0, -0.07, 0.17), 0.1 * s, light, seg=8, rings=6, s=(0.9, 0.6, 1.2))
        for sx in (-1, 1):
            k.cyl(S(sx * 0.06, -0.08, 0.06), 0.035 * s, 0.12 * s, main, seg=6)
            k.ball(S(sx * 0.06, -0.1, 0.01), 0.04 * s, light, seg=6, rings=4, s=(1, 1.2, 0.6))
            k.ball(S(sx * 0.1, 0.06, 0.05), 0.065 * s, main, seg=6, rings=4, s=(1, 1.4, 0.7))
        k.ball(S(0, -0.04, 0.43), 0.19 * s, main, seg=12, rings=8, s=(1.08, 0.96, 0.95))
        k.ball(S(0, -0.15, 0.39), 0.1 * s, light, seg=8, rings=6, s=(1.2, 0.8, 0.75))
        k.ball(S(0, -0.23, 0.41), 0.028 * s, "muc", seg=6, rings=4)
        for sx in (-1, 1):
            k.cyl(S(sx * 0.12, -0.02, 0.61), 0.065 * s, 0.14 * s, main, seg=4, r2=0.0, rot=(0, sx * 0.35, 0))
            k.ball(S(sx * 0.075, -0.19, 0.46), 0.025 * s, "muc", seg=6, rings=4)
            k.ball(S(sx * 0.125, -0.17, 0.4), 0.022 * s, "hong", seg=5, rings=3, s=(1, 0.4, 0.7))
        k.ball(S(0, -0.16, 0.34), 0.03 * s, "do", seg=6, rings=4, s=(1, 0.5, 0.7))
        k.cyl(S(0, 0.17, 0.27), 0.04 * s, 0.14 * s, main, seg=6, r2=0.015 * s, rot=(-0.9, 0, 0))
        k.cyl(S(0, -0.02, 0.29), 0.11 * s, 0.03 * s, "do", seg=10)   # vòng cổ
        k.solid(0, 0, 0.36 * s, 0.4 * s)


def cat(k, c, rz=0.0, s=1.0, main="kem", patch="cam"):
    with k.at(c, rz):
        S = lambda *v: tuple(x * s for x in v)
        k.ball(S(0, 0.02, 0.14), 0.12 * s, main, seg=10, rings=7, s=(0.85, 1.0, 1.15))
        for sx in (-1, 1):
            k.cyl(S(sx * 0.05, -0.07, 0.05), 0.03 * s, 0.1 * s, main, seg=6)
            k.ball(S(sx * 0.05, -0.08, 0.01), 0.035 * s, "trang", seg=6, rings=4, s=(1, 1.2, .6))
        k.ball(S(0, -0.03, 0.37), 0.17 * s, main, seg=12, rings=8, s=(1.1, 0.95, 0.94))
        k.ball(S(0.07, 0.0, 0.44), 0.08 * s, patch, seg=6, rings=4, s=(1, 1, 0.6))
        for sx in (-1, 1):
            k.cyl(S(sx * 0.095, -0.02, 0.52), 0.06 * s, 0.12 * s, main, seg=4, r2=0.0, rot=(0, sx * 0.35, 0))
            k.cyl(S(sx * 0.092, -0.03, 0.515), 0.034 * s, 0.07 * s, "hong", seg=4, r2=0.0, rot=(0, sx * 0.35, 0))
            k.ball(S(sx * 0.065, -0.17, 0.39), 0.024 * s, "muc", seg=6, rings=4)
            k.ball(S(sx * 0.115, -0.155, 0.34), 0.02 * s, "hong", seg=5, rings=3, s=(1, 0.4, 0.7))
        k.ball(S(0, -0.19, 0.35), 0.018 * s, "hong", seg=5, rings=3)
        p = S(0, 0.12, 0.08)
        for j, q in enumerate((S(0.08, 0.2, 0.12), S(0.14, 0.22, 0.24), S(0.13, 0.18, 0.33))):
            k.bar(p, q, 0.035 * s, patch if j == 2 else main)
            p = q
        k.solid(0, 0, 0.3 * s, 0.36 * s)


def bunny(k, c, rz=0.0, s=1.0, main="kem_toi"):
    with k.at(c, rz):
        S = lambda *v: tuple(x * s for x in v)
        k.ball(S(0, 0.03, 0.13), 0.14 * s, main, seg=10, rings=7, s=(0.95, 1.1, 0.95))
        k.ball(S(0, 0.17, 0.12), 0.05 * s, "trang", seg=6, rings=4)
        for sx in (-1, 1):
            k.ball(S(sx * 0.05, -0.09, 0.03), 0.035 * s, main, seg=6, rings=4, s=(1, 1.4, .6))
        k.ball(S(0, -0.05, 0.33), 0.15 * s, main, seg=10, rings=7)
        for sx in (-1, 1):
            k.ball(S(sx * 0.055, -0.02, 0.54), 0.048 * s, main, seg=6, rings=5, s=(0.85, 0.5, 2.8), rot=(0, sx * 0.18, 0))
            k.ball(S(sx * 0.055, -0.038, 0.54), 0.026 * s, "hong", seg=6, rings=4, s=(0.85, 0.4, 2.5),
                   rot=(0, sx * 0.18, 0))
            k.ball(S(sx * 0.058, -0.18, 0.35), 0.022 * s, "muc", seg=6, rings=4)
        k.ball(S(0, -0.195, 0.31), 0.018 * s, "hong", seg=5, rings=3)
        k.solid(0, 0, 0.3 * s, 0.36 * s)


def dog_house(k, c, rz=0.0, s=1.0, body="go_sang", roof="go_toi", solid=True, sd=1.0):
    with k.at(c, rz):
        w, d, h = 0.78 * s, 0.72 * s * sd, 0.38 * s
        k.box((0, 0, h / 2), (w, d, h), body)
        for i in range(4):
            k.box((-w / 2 - 0.003, 0, 0.06 * s + i * 0.09 * s), (0.006, d, 0.015), mix(body, "go_toi", .4))
            k.box((w / 2 + 0.003, 0, 0.06 * s + i * 0.09 * s), (0.006, d, 0.015), mix(body, "go_toi", .4))
        k.prism([(-w / 2, h), (w / 2, h), (0, h + 0.42 * s)], -d / 2, d / 2, body, plane="XZ")
        rl = math.hypot(w / 2 + 0.02 * s, 0.43 * s)
        ra = math.atan2(0.43 * s, w / 2 + 0.02 * s)
        for sx in (-1, 1):
            k.box((sx * (w / 4 + 0.005 * s), 0, h + 0.22 * s), (rl, d + 0.02 * s, 0.045), roof, r=(0, sx * ra, 0))
        k.box((0, -d / 2 - 0.006, 0.15 * s), (0.28 * s, 0.01, 0.28 * s), "muc")
        k.cyl((0, -d / 2 - 0.008, 0.29 * s), 0.14 * s, 0.006, "muc", seg=10, rot=(math.pi / 2, 0, 0))
        k.box((0, -d / 2 - 0.007, h + 0.11 * s), (0.16 * s, 0.01, 0.08 * s), "kem")
        if solid:
            k.solid(0, 0, w + 0.1, d + 0.1)


def cage(k, c, w=0.8, d=0.55, h=0.55, rz=0.0, col="sat", solid=True):
    with k.at(c, rz):
        k.box((0, 0, 0.03), (w, d, 0.06), mix(col, "go_toi", 0.3))
        k.box((0, 0, h), (w, d, 0.03), col)
        k.box((0, 0, h / 2), (w - 0.08, d - 0.08, h - 0.08), mix("kem", "go_sang", 0.25))   # lõi kem ấm trong lồng (chống lộ nền qua nan)
        n = int(w / 0.07)
        for i in range(n + 1):
            x = -w / 2 + i * w / n
            k.box((x, -d / 2, h / 2), (0.015, 0.015, h), col)
            k.box((x, d / 2, h / 2), (0.015, 0.015, h), col)
        m = int(d / 0.07)
        for i in range(m + 1):
            y = -d / 2 + i * d / m
            for sx in (-1, 1):
                k.box((sx * w / 2, y, h / 2), (0.015, 0.015, h), col)
        k.box((0, -d / 2, h * 0.55), (w, 0.02, 0.02), col)
        k.box((0, 0, h + 0.05), (0.2, 0.03, 0.03), col)
        if solid:
            k.solid(0, 0, w, d)


def carrier(k, c, rz=0.0):
    with k.at(c, rz):
        k.box((0, 0, 0.2), (0.5, 0.36, 0.38), "kem")
        k.box((0, 0, 0.4), (0.52, 0.38, 0.04), "kem_toi")
        k.box((0, -0.185, 0.2), (0.32, 0.02, 0.26), "sat")
        for i in range(5):
            k.box((-0.12 + i * 0.06, -0.19, 0.2), (0.012, 0.02, 0.24), "kinh_toi")
        k.box((0, 0, 0.47), (0.24, 0.05, 0.05), "sat")


def rug(k, c, rx, ry, col="hong", border="trang", seg=16):
    x, y, z = c
    k.cyl((x, y, z + 0.005), 1.0, 0.01, border, seg=seg, sx=rx, sy=ry)
    k.cyl((x, y, z + 0.012), 0.86, 0.01, col, seg=seg, sx=rx, sy=ry)
    k.cyl((x, y, z + 0.018), 0.5, 0.01, mix(col, "trang", 0.35), seg=seg, sx=rx, sy=ry)


def chalkboard(k, c, lines, rz=0.0, w=1.2, h=0.75, size=0.1):
    """Bảng giá gỗ treo tường, chữ phấn tiếng Việt đúng dấu (mặt hướng -Y trước khi xoay)."""
    with k.at(c, rz):
        with k.item("tex:bang_gia", c, rz):
            k.box((0, 0, 0), (w + 0.1, 0.04, h + 0.1), "go")
            k.box((0, -0.025, 0), (w, 0.02, h), mix("luc", "muc", 0.55))
            n = len(lines)
            for i, t in enumerate(lines):
                k.text(t, size, (0, -0.04, h / 2 - (i + 0.8) * h / (n + 0.6)), "trang", depth=0.0, res=1)


def frame(k, c, col, rz=0.0, w=0.36, h=0.3):
    with k.at(c, rz):
        k.box((0, 0, 0), (w, 0.03, h), "go_toi")
        k.box((0, -0.018, 0), (w - 0.06, 0.01, h - 0.06), mix(col, "trang", 0.45))
        k.ball((0, -0.025, -0.02), min(w, h) * 0.22, col, seg=6, rings=4, s=(1, 0.2, 1))


def cat_tree(k, c, rz=0.0):
    """Trụ cào cho mèo: cột trên ở y=+0.08 thẳng tâm nhà dưới khớp mặt right."""
    with k.at(c, rz):
        k.box((0, 0, 0.04), (1.06, 0.92, 0.08), "go")
        k.cyl((-0.28, 0.06, 0.72), 0.09, 1.28, "dong", seg=8)
        for j in range(13):
            k.cyl((-0.28, 0.06, 0.12 + j * 0.095), 0.098, 0.02, mix("dong", "go_toi", 0.3), seg=8)
        k.box((-0.28, 0.08, 1.36), (0.52, 0.68, 0.06), "go")
        k.box((-0.28, 0.08, 1.42), (0.46, 0.62, 0.08), "hong")
        k.box((-0.08, -0.02, 0.72), (0.76, 0.72, 0.06), "go")
        k.cyl((0.27, 0.12, 0.28), 0.09, 0.40, "dong", seg=8)
        for j in range(4):
            k.cyl((0.27, 0.12, 0.12 + j * 0.09), 0.098, 0.02, mix("dong", "go_toi", 0.3), seg=8)
        k.box((0.27, 0.10, 0.68), (0.50, 0.68, 0.48), "go")
        k.cyl((0.27, -0.245, 0.68), 0.14, 0.02, "go_toi", seg=10, rot=(math.pi / 2, 0, 0))
        k.cyl((-0.24, -0.26, 0.38), 0.09, 0.64, "dong", seg=8)
        for j in range(6):
            k.cyl((-0.24, -0.26, 0.12 + j * 0.095), 0.098, 0.02, mix("dong", "go_toi", 0.3), seg=8)
        for bx, by, ztop, bdrop in ((-0.08, 0.06, 1.33, 0.22), (-0.42, -0.26, 0.69, 0.22)):
            k.bar((bx, by, ztop), (bx, by, ztop - bdrop), 0.008, "kem")
            k.ball((bx, by, ztop - bdrop - 0.045), 0.052, "do", seg=6, rings=4)
        k.solid(0, 0, 1.06, 0.92)


def pet_bed(k, c, col="hong", w=0.6, d=0.45):
    x, y, z = c
    k.box((x, y, z + 0.06), (w, d, 0.12), col)
    k.box((x, y, z + 0.13), (w - 0.1, d - 0.1, 0.03), mix(col, "trang", 0.5))
    k.box((x, y + d / 2 - 0.05, z + 0.15), (w, 0.1, 0.12), col)


def write_json(path, shop_id, ten, k_noi, tris, extra=None):
    """Hộp va chạm [cx, cz, w, d, ry] HỆ LÔ glTF (x phải, z ra phố) — Blender (x, y) → (x, -y), rz → ry."""
    cols = [[s[0], round(-s[1], 3), s[2], s[3], s[4]] for s in k_noi.solids]
    sb = k_noi.marks.get("nguoi_ban")
    data = {
        "id": shop_id, "ten": ten, "don_vi": "m", "kich_thuoc": [W, D], "tang": [H1, H2], "doc_mai": SLOPE,
        "cua": {"tam": [0.0, round(D / 2, 3)], "rong": DOOR_W, "cao": DOOR_H, "huong": [0, 1]},
        "nguoi_ban": {"vi_tri": [sb[0], round(-sb[1], 3)] if sb else None, "ry": 0.0, "nhin": "ra cửa (+Z)"},
        "va_cham": cols,
        "tam_giac": tris,
    }
    if extra:
        data.update(extra)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    return data


def check_path(k_noi, counter_front_y, half=0.8):
    """Lối đi trống ≥ 1,6 m từ cửa (y=-iy) tới trước quầy: không hộp va chạm nào cắt dải |x|≤half."""
    iy = D / 2 - WT
    bad = []
    for s in k_noi.solids:
        cx, cy, w, d, rz = s
        ex = abs(math.cos(rz)) * w / 2 + abs(math.sin(rz)) * d / 2
        ey = abs(math.sin(rz)) * w / 2 + abs(math.cos(rz)) * d / 2
        if cx + ex > -half and cx - ex < half and cy + ey > -iy and cy - ey < counter_front_y:
            bad.append(s)
    return bad


def door_clear(solids, y0, y1, half=DOOR_W / 2):
    """Hộp va chạm nào lấn vào dải trước/sau cửa |x|<half, y0<y<y1 (luật: trống 1,6 m quanh cửa)."""
    bad = []
    for cx, cy, w, d, rz in solids:
        ex = abs(math.cos(rz)) * w / 2 + abs(math.sin(rz)) * d / 2
        ey = abs(math.sin(rz)) * w / 2 + abs(math.cos(rz)) * d / 2
        if cx + ex > -half and cx - ex < half and cy + ey > y0 and cy - ey < y1:
            bad.append([cx, cy, w, d, rz])
    return bad


# ================================================================ CHẠY 1 TIỆM
def run_shop(shop_id, ten, awning, sign, exterior_fn, interior_fn, counter_front_y, out_blend, sign_size=0.34,
             peek_fn=None, apron_y=-0.78, apron_w=W + 1.32, apron_d=D + 1.62):
    """Dựng vỏ ngoài + phòng trong, kiểm luật cửa/lối đi, xuất 2 .glb Draco + .json, lưu .blend để render."""
    import sys
    repo = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    out_dir = os.path.join(repo, "client", "assets", "models", "shops")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # ---- vỏ ngoài
    kn = Kit()
    shell(kn, awning=awning, sign=sign, sign_size=sign_size, apron_y=apron_y, apron_w=apron_w, apron_d=apron_d)
    inner_room(kn, dim=0.10, front=False)          # phòng sáng ấm sau kính (khớp concept ngoài sáng)
    if peek_fn:
        kn.group = "noi_mo"
        peek_fn(kn)
    kn.group = "hang_via_he"
    kn.lod = 0.62
    exterior_fn(kn)
    kn.lod = 1.0
    ngoai = kn.build(f"s{shop_id}_ngoai", f"ngoai_{shop_id}")
    # luật: không kê đồ trong 1,6 m trước cửa
    bad_out = door_clear(kn.solids, FRONT - 1.6, FRONT)
    # ---- phòng trong
    kt = Kit()
    inner_room(kt, dim=0.0, front=True)
    kt.group = "noi"
    interior_fn(kt)
    trong = kt.build(f"s{shop_id}_trong", f"trong_{shop_id}")
    iy = D / 2 - WT
    bad_in = door_clear(kt.solids, -iy, -iy + 1.6)
    bad_path = check_path(kt, counter_front_y)
    t_out, m_out, b_out = export_glb(ngoai, os.path.join(out_dir, f"{shop_id}-ngoai.glb"))
    t_in, m_in, b_in = export_glb(trong, os.path.join(out_dir, f"{shop_id}-trong.glb"))
    info = {"ngoai": {"tam_giac": t_out, "vat_lieu": m_out, "kb": round(b_out / 1024, 1)},
            "trong": {"tam_giac": t_in, "vat_lieu": m_in, "kb": round(b_in / 1024, 1)}}
    write_json(os.path.join(out_dir, f"{shop_id}.json"), shop_id, ten, kt, info,
               extra={"diem_can_canh": kt.marks.get("_can", {}), "hang_via_he_va_cham":
                      [[s[0], round(-s[1], 3), s[2], s[3], s[4]] for s in kn.solids]})
    sc = bpy.context.scene
    sc["can_canh"] = json.dumps({k: v for k, v in kt.marks.items() if k.startswith("can_")})
    sc["c3d_items_ngoai"] = json.dumps(kn.item_names, ensure_ascii=False)
    sc["c3d_items_trong"] = json.dumps(kt.item_names, ensure_ascii=False)
    os.makedirs(os.path.dirname(out_blend), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=out_blend)
    white = 0
    for o in ngoai + trong:
        a = o.data.color_attributes.get("Col")
        white += sum(1 for d in a.data if tuple(d.color) == (1.0, 1.0, 1.0, 1.0))
    rep = dict(shop=shop_id, **info, goc_chua_to=white, cua_ngoai_lan=bad_out, cua_trong_lan=bad_in, loi_di_lan=bad_path,
               so_va_cham=len(kt.solids))
    print("SHOP_REPORT " + json.dumps(rep, ensure_ascii=False))
    ok = t_out <= 15000 and t_in <= 30000 and m_out <= 4 and m_in <= 6 and not bad_out and not bad_in and not bad_path and white == 0
    print("SHOP_OK" if ok else "SHOP_FAIL")
    return rep
