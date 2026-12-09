"""concept3d CLI — chạy:  blender.exe -b [mo-hinh.blend] --python cli.py -- <lệnh> [tham số]

  selftest --out DIR
      Tự dựng nhà mẫu → render 3 góc làm "concept" → (1) so chính nó (phải ĐẠT) → (2) bản kéo cao 35% (phải TRƯỢT)
      → (3) bản xám chiếu concept + nướng UV (màu phải khớp) → (4) prepare() giữ nhiều vật liệu gốc không phá mô hình
      → (5) che khuất mặt sau vật lõm (BVH occlusion) → (6) export GLB Draco + FBX nhúng texture chuẩn Unity
      → (7) ảnh so sánh có thanh chữ điểm từng góc. In PASS/FAIL, thoát 0/1.

  match   --objs A,B | --all   --concept front=a.png,right=b.png,top=c.png   --out DIR
      Chấm độ giống concept. Ghi so-<góc>.png (có chữ điểm | concept | render | chồng bóng) + diem.json. Thoát 0 = ĐẠT (≥ 9), 3 = chưa.

  texture --objs A,B | --all   --concept ...   --out DIR   [--size 2048] [--glb x.glb] [--fbx x.fbx] [--save x.blend]
      Gộp lưới → chiếu concept 6 hướng (có che khuất) → nướng UV (GPU) → chấm lại → export.
"""
import sys, os, json, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import c3d


def args():
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    cmd, kv, i = (a[0] if a else "selftest"), {}, 1
    while i < len(a):
        if a[i].startswith("--"):
            nxt = a[i + 1] if i + 1 < len(a) and not a[i + 1].startswith("--") else True
            kv[a[i][2:]] = nxt
            i += 1 if nxt is True else 2
        else:
            i += 1
    return cmd, kv


def pick(kv):
    if kv.get("all"):
        return [o for o in bpy.context.scene.objects if o.type == "MESH" and not o.hide_render]
    names = [s for s in str(kv.get("objs", "")).split(",") if s]
    objs = [bpy.data.objects[n] for n in names]
    if not objs:
        raise SystemExit("cần --objs A,B hoặc --all")
    return objs


def concepts(kv):
    return dict(p.split("=", 1) for p in str(kv.get("concept", "")).split(",") if "=" in p)


# ------------------------------------------------------------------ selftest
def _mat(name, rgb):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*rgb, 1)
    return m


def _house_parts(prefix, zscale=1.0, grey=False):
    parts = []
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.5 * zscale))
    b = bpy.context.active_object
    b.name = f"{prefix}_tuong"
    b.scale = (2.0, 1.4, 1.0 * zscale)
    b.data.materials.append(_mat(f"{prefix}_m_tuong", (0.6, 0.6, 0.6) if grey else (0.85, 0.32, 0.22)))
    parts.append(b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=3, radius=0.9, depth=2.2, location=(0, 0, 1.0 * zscale + 0.42))
    r = bpy.context.active_object
    r.name = f"{prefix}_mai"
    r.rotation_euler = (0, -1.5708, 0)  # mái chạy dọc X, đỉnh lên trên
    r.scale = (1.0, 0.82, 1.0)
    r.data.materials.append(_mat(f"{prefix}_m_mai", (0.6, 0.6, 0.6) if grey else (0.16, 0.34, 0.78)))
    parts.append(r)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(-0.55, -0.71, 0.32 * zscale))
    d = bpy.context.active_object
    d.name = f"{prefix}_cua"
    d.scale = (0.42, 0.04, 0.64 * zscale)
    d.data.materials.append(_mat(f"{prefix}_m_cua", (0.6, 0.6, 0.6) if grey else (0.98, 0.82, 0.2)))
    parts.append(d)
    return parts


def _house(name, zscale=1.0, grey=False):
    parts = _house_parts(name, zscale=zscale, grey=grey)
    return c3d.prepare(parts, name=name)


def _to_flow_bg(png):
    """Render nền trong suốt → dán lên nền kem #fbf1d3 như ảnh Flow."""
    a = c3d.load_rgba(png)
    bg = c3d.np.array([0xfb, 0xf1, 0xd3], c3d.np.float32) / 255
    rgb = a[..., :3] * a[..., 3:4] + bg * (1 - a[..., 3:4])
    c3d.save_rgba(rgb, png)


def _glb_has_draco(path):
    with open(path, "rb") as f:
        data = f.read()
    if data[:4] != b"glTF":
        return False
    json_len = struct.unpack("<I", data[12:16])[0]
    jtxt = data[20:20 + json_len].decode("utf8", errors="ignore")
    return "KHR_draco_mesh_compression" in jtxt


def selftest(out):
    os.makedirs(out, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    print("GPU:", c3d.gpu())
    goc = _house("nha_goc")
    cdir = os.path.join(out, "concept")
    os.makedirs(cdir, exist_ok=True)
    con = {}
    for v in ("front", "right", "top"):
        p = c3d.render_view([goc], v, os.path.join(cdir, f"{v}.png"), 768)
        _to_flow_bg(p)
        con[v] = p
    goc.hide_render = True

    kq = {}
    # 1. chính nó → phải đạt
    goc.hide_render = False
    kq["1_chinh_no"] = c3d.match([goc], con, os.path.join(out, "1-chinh-no"))
    goc.hide_render = True

    # 2. kéo cao 35% → phải trượt về hình
    cao = _house("nha_cao", zscale=1.35)
    kq["2_keo_cao"] = c3d.match([cao], con, os.path.join(out, "2-keo-cao"))
    cao.hide_render = True

    # 3. bản xám → chiếu concept → nướng → màu phải khớp
    xam = _house("nha_xam", grey=True)
    c3d.project_texture(xam, con)
    c3d.bake_to_uv(xam, os.path.join(out, "3-nuong.png"), size=1024)
    kq["3_chieu_nuong"] = c3d.match([xam], con, os.path.join(out, "3-chieu-nuong"))
    glb_path = os.path.join(out, "nha.glb")
    fbx_path = os.path.join(out, "nha.fbx")
    c3d.export(xam, glb=glb_path, fbx=fbx_path)
    xam.hide_render = True

    # 4. Nâng cấp prepare(): giữ nguyên nhiều vật liệu gốc + không phá mô hình khi copy=True
    parts4 = _house_parts("nha_da_vat_lieu")
    prep4 = c3d.prepare(parts4, name="nha_prep_copy", preserve_materials=True, copy=True)
    orig_intact = all(p.name in bpy.data.objects and len(p.data.materials) == 1 for p in parts4)
    prep_mats = len(prep4.data.materials)
    for p in parts4:
        p.hide_render = True
    r4 = c3d.match([prep4], con, os.path.join(out, "4-prepare-multimat"))
    prep4.hide_render = True
    t4_ok = orig_intact and prep_mats == 3 and r4["dat"]

    # 5. Nâng cấp che khuất (occlusion): tấm chắn phía trước che mặt sau cùng hướng -Y
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -0.8, 0.5))
    front_wall = bpy.context.active_object; front_wall.scale = (2.0, 0.1, 1.0)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.8, 0.5))
    back_wall = bpy.context.active_object; back_wall.scale = (2.0, 0.1, 1.0)
    conc = c3d.prepare([front_wall, back_wall], name="vat_lom")
    c3d.project_texture(conc, con, occlude=True)
    # kiểm tra thuộc tính c3d_vis_0: mặt trước (-Y) của back_wall (y ≈ 0.75) phải có vis_front == 0.0
    me5 = conc.data
    vis0 = me5.color_attributes["c3d_vis_0"].data
    front_exposed, back_occluded = [], []
    for poly in me5.polygons:
        if poly.normal.y < -0.9:
            vals = [vis0[li].color[0] for li in poly.loop_indices]
            if poly.center.y < 0:
                front_exposed.extend(vals)
            else:
                back_occluded.extend(vals)
    t5_ok = (bool(front_exposed) and min(front_exposed) > 0.9
             and bool(back_occluded) and max(back_occluded) < 0.1)
    conc.hide_render = True

    # 6. Nâng cấp export: GLB có nén Draco + FBX nhúng texture & đúng tỉ lệ 1 m khi nạp lại
    draco_ok = _glb_has_draco(glb_path)
    fbx_size = os.path.getsize(fbx_path) if os.path.isfile(fbx_path) else 0
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=fbx_path)
    imp_meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    fbx_h = 0.0
    fbx_has_tex = False
    if imp_meshes:
        lo, hi = c3d.world_bbox(imp_meshes)
        fbx_h = float(hi[2] - lo[2])
        for o in imp_meshes:
            for m in o.data.materials:
                if m and m.use_nodes and any(n.type == "TEX_IMAGE" and n.image for n in m.node_tree.nodes):
                    fbx_has_tex = True
    t6_ok = draco_ok and fbx_size > 10000 and fbx_has_tex and (1.5 < fbx_h < 2.2)

    # 7. Nâng cấp ảnh so sánh có thanh chữ điểm từng góc
    so_arr = c3d.load_rgba(os.path.join(out, "1-chinh-no", "so-front.png"))
    header = so_arr[:28, :, :3]
    t7_ok = so_arr.shape[0] == 284 and float(header.max() - header.min()) > 0.5

    upgrades = dict(
        t4_prepare_multimat=dict(ok=t4_ok, orig_intact=orig_intact, mats=prep_mats, diem=r4["diem"]),
        t5_occlusion=dict(ok=t5_ok, front_vis=round(min(front_exposed) if front_exposed else -1, 2),
                          occluded_vis=round(max(back_occluded) if back_occluded else -1, 2)),
        t6_export_draco_fbx=dict(ok=t6_ok, draco=draco_ok, fbx_bytes=fbx_size, fbx_has_tex=fbx_has_tex, fbx_h=round(fbx_h, 3)),
        t7_so_sanh_header=dict(ok=t7_ok, shape=list(so_arr.shape[:2])),
    )

    ok = (kq["1_chinh_no"]["dat"] and not kq["2_keo_cao"]["dat"]
          and kq["2_keo_cao"]["views"]["front"]["iou"] < 0.9
          and kq["3_chieu_nuong"]["diem"] >= 8.5
          and os.path.getsize(glb_path) > 1000
          and t4_ok and t5_ok and t6_ok and t7_ok)
    tom = {k: (v["diem"], v["dat"], {g: (x["iou"], x["de"]) for g, x in v["views"].items()}) for k, v in kq.items()}
    print(json.dumps(dict(core=tom, upgrades=upgrades), ensure_ascii=False, indent=1))
    print("SELFTEST", "PASS" if ok else "FAIL")
    with open(os.path.join(out, "selftest.json"), "w", encoding="utf8") as f:
        json.dump(dict(ok=ok, kq=tom, upgrades=upgrades), f, ensure_ascii=False, indent=1)
    return ok


def main():
    cmd, kv = args()
    out = os.path.abspath(str(kv.get("out", "c3d-out")))
    if cmd == "selftest":
        sys.exit(0 if selftest(out) else 1)
    if cmd == "match":
        r = c3d.match(pick(kv), concepts(kv), out)
        print(json.dumps(r, ensure_ascii=False))
        sys.exit(0 if r["dat"] else 3)
    if cmd == "texture":
        os.makedirs(out, exist_ok=True)
        o = c3d.prepare(pick(kv), kv.get("name", "c3d_model"))
        c3d.project_texture(o, concepts(kv))
        c3d.bake_to_uv(o, os.path.join(out, o.name + "_albedo.png"), int(kv.get("size", 2048)))
        r = c3d.match([o], concepts(kv), out)
        c3d.export(o, glb=kv.get("glb"), fbx=kv.get("fbx"))
        if kv.get("save"):
            bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(kv["save"]))
        print(json.dumps(r, ensure_ascii=False))
        sys.exit(0 if r["dat"] else 3)
    raise SystemExit(f"lệnh lạ: {cmd}")


main()
