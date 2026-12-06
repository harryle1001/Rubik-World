"""concept3d CLI — chạy:  blender.exe -b [mo-hinh.blend] --python cli.py -- <lệnh> [tham số]

  selftest --out DIR
      Tự dựng nhà mẫu → render 3 góc làm "concept" → (1) so chính nó (phải ĐẠT) → (2) bản kéo cao 35% (phải TRƯỢT)
      → (3) bản xám chiếu concept + nướng UV (màu phải khớp). In PASS/FAIL, thoát 0/1.

  match   --objs A,B | --all   --concept front=a.png,right=b.png,top=c.png   --out DIR
      Chấm độ giống concept. Ghi so-<góc>.png (concept | render | chồng bóng) + diem.json. Thoát 0 = ĐẠT (≥ 9), 3 = chưa.

  texture --objs A,B | --all   --concept ...   --out DIR   [--size 2048] [--glb x.glb] [--fbx x.fbx] [--save x.blend]
      Gộp lưới → chiếu concept 6 hướng → nướng UV (GPU) → chấm lại → export.
"""
import sys, os, json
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


def _house(name, zscale=1.0, grey=False):
    import bmesh
    parts = []
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.5 * zscale))
    b = bpy.context.active_object
    b.scale = (2.0, 1.4, 1.0 * zscale)
    b.data.materials.append(_mat("tuong", (0.6, 0.6, 0.6) if grey else (0.85, 0.32, 0.22)))
    parts.append(b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=3, radius=0.9, depth=2.2, location=(0, 0, 1.0 * zscale + 0.42))
    r = bpy.context.active_object
    r.rotation_euler = (0, -1.5708, 0)  # mái chạy dọc X, đỉnh lên trên
    r.scale = (1.0, 0.82, 1.0)
    r.data.materials.append(_mat("mai", (0.6, 0.6, 0.6) if grey else (0.16, 0.34, 0.78)))
    parts.append(r)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(-0.55, -0.71, 0.32 * zscale))
    d = bpy.context.active_object
    d.scale = (0.42, 0.04, 0.64 * zscale)
    d.data.materials.append(_mat("cua", (0.6, 0.6, 0.6) if grey else (0.98, 0.82, 0.2)))
    parts.append(d)
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    o.name = name
    return o


def _to_flow_bg(png):
    """Render nền trong suốt → dán lên nền kem #fbf1d3 như ảnh Flow."""
    a = c3d.load_rgba(png)
    bg = c3d.np.array([0xfb, 0xf1, 0xd3], c3d.np.float32) / 255
    rgb = a[..., :3] * a[..., 3:4] + bg * (1 - a[..., 3:4])
    c3d.save_rgba(rgb, png)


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
    c3d.export(xam, glb=os.path.join(out, "nha.glb"), fbx=os.path.join(out, "nha.fbx"))

    ok = (kq["1_chinh_no"]["dat"] and not kq["2_keo_cao"]["dat"]
          and kq["2_keo_cao"]["views"]["front"]["iou"] < 0.9
          and kq["3_chieu_nuong"]["diem"] >= 8.5
          and os.path.getsize(os.path.join(out, "nha.glb")) > 1000)
    tom = {k: (v["diem"], v["dat"], {g: (x["iou"], x["de"]) for g, x in v["views"].items()}) for k, v in kq.items()}
    print(json.dumps(tom, ensure_ascii=False, indent=1))
    print("SELFTEST", "PASS" if ok else "FAIL")
    with open(os.path.join(out, "selftest.json"), "w", encoding="utf8") as f:
        json.dump(dict(ok=ok, kq=tom), f, ensure_ascii=False, indent=1)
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
