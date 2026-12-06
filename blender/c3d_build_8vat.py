"""Dựng 8 vật chính Rubik 3D bằng Blender 5.3 (giao hình chiếu 3 góc ortho thuần hình học + làm mịn + decimate low-poly, 1 đơn vị = 1 m)
rồi chiếu texture concept Flow + chấm điểm bằng concept3d (GPU RTX 4060 Ti OptiX) và xuất .glb nén Draco.

Chạy:
  "E:/Apps/Blender-5.3/blender.exe" -b --factory-startup --python blender/c3d_build_8vat.py -- [--only=01-toa-truong] [--texsize=512]
"""
import sys, os, math, json
sys.path.insert(0, r"E:\CLAUDE CODE\concept3d")
import bpy, bmesh
import numpy as np
import c3d

CONCEPT_ROOT = r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261206-171048-the-gioi-rubik-3d-concept-3-goc-cho-8-vat-chinh"
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_GLB_DIR = os.path.join(REPO_ROOT, "client", "assets", "models", "c3d")
OUT_EVAL_DIR = r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261206-171048-thi-cong-rubik-3d-dung-8-vat-blender-theo-concept\c3d"

# (name, target_height_m, mode, grid_n, decimate_target_tris)
# mode: "normal" (front/right/top), "right_is_left" (front/left/top), "rot_top_ccw" (xoay top 90 CCW)
MODELS = [
    ("01-toa-truong",    10.0, "rot_top_ccw",   68, 2600),
    ("02-hai-dang",      12.0, "normal",        68, 2200),
    ("03-xe-dap",         1.12,"right_is_left", 76, 2800),
    ("04-cong-truong",    6.0, "normal",        68, 2400),
    ("05-ghe-cong-vien",  1.0, "normal",        64, 1800),
    ("06-cay-dua",        4.2, "normal",        72, 2600),
    ("07-quay-hang",      2.5, "normal",        68, 2200),
    ("08-thuyen-buom",    2.8, "right_is_left", 72, 2400),
]


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def prep_concepts(name, mode, tmp_dir):
    cdir = os.path.join(CONCEPT_ROOT, name)
    f = os.path.join(cdir, "front.png")
    r = os.path.join(cdir, "right.png")
    t = os.path.join(cdir, "top.png")
    if mode == "rot_top_ccw":
        a = c3d.load_rgba(t)
        a_rot = np.rot90(a, k=1)  # 90 deg CCW
        t_out = os.path.join(tmp_dir, "top_aligned.png")
        os.makedirs(tmp_dir, exist_ok=True)
        c3d.save_rgba(a_rot, t_out)
        t = t_out
    if mode == "right_is_left":
        return {"front": f, "left": r, "top": t}
    return {"front": f, "right": r, "top": t}


def sample_cropped_mask(path, nx, ny):
    """Cắt chặt theo bbox vật trong ảnh concept, lấy mẫu về (ny, nx) — hàng 0 là đáy (v=0), cột 0 là trái (u=0)."""
    a = c3d.load_rgba(path)
    m = c3d.concept_mask(a)
    x0, y0, x1, y1 = c3d.bbox(m)
    w, h = x1 - x0 + 1, y1 - y0 + 1
    xs = np.clip((x0 + (np.arange(nx) + 0.5) / nx * w).astype(int), x0, x1)
    # a hàng 0 là đỉnh ảnh → lật dọc để hàng 0 ứng với v=0 (đáy)
    ys = np.clip((y1 - (np.arange(ny) + 0.5) / ny * h).astype(int), y0, y1)
    return m[ys][:, xs], (w, h)


def dilate_2d(m, r=1):
    out = m.copy()
    for _ in range(r):
        p = np.pad(out, 1)
        out = out | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return out


def build_visual_hull_mesh(name, con, target_h, N=68, target_tris=2400):
    """Dựng lưới 3D kín bằng giao 3 mặt nạ chiếu trực giao (front, right/left, top) trong Blender bmesh."""
    side_key = "left" if "left" in con else "right"
    mf, (wf, hf) = sample_cropped_mask(con["front"], N, N)   # (z, x)
    ms, (ws, hs) = sample_cropped_mask(con[side_key], N, N)  # (z, u_side)
    mt, (wt, ht) = sample_cropped_mask(con["top"], N, N)     # (y, x)

    # Nếu side là "left", trục u chạy từ +Y → -Y (đảo ngược trục Y)
    if side_key == "left":
        ms = ms[:, ::-1]

    # Tính kích thước thế giới (X, Y, Z) cân bằng tối ưu giữa 3 góc (1 đơn vị = 1 m)
    rz_x = wf / hf
    rz_y = ws / hs
    r_xy_top = wt / ht
    r_xy_cur = rz_x / rz_y
    adj = math.sqrt(r_xy_top / r_xy_cur)
    adj = max(0.84, min(1.19, adj))
    Z = target_h
    X = Z * rz_x * math.sqrt(adj)
    Y = Z * rz_y / math.sqrt(adj)

    # Với vật mảnh như xe đạp, nới 2 voxel phần tay lái trên (22% đỉnh Z) ở mặt hông để không đứt ghi-đông (giữ nguyên top)
    if name == "03-xe-dap":
        z_cut = int(N * 0.78)
        ms_h = ms.copy()
        ms_h[z_cut:, :] = dilate_2d(ms, 2)[z_cut:, :]
        ms = ms_h

    # Giao 3 hình chiếu trên lưới voxel (X, Y, Z) -> shape (N, N, N) theo thứ tự (ix, iy, iz)
    vol = mf.T[:, None, :] & ms.T[None, :, :] & mt.T[:, :, None]

    # Nếu các chi tiết mảnh (vd nan hoa xe đạp) bị đứt khi giao 3 góc, nới nhẹ 1 voxel ở vùng bị rỗng theo từng góc
    # (chỉ khi giao chặt làm mất > 6% diện tích chiếu của 1 góc)
    for _ in range(2):
        proj_f = vol.any(axis=1).T  # (z, x)
        proj_s = vol.any(axis=0).T  # (z, y)
        proj_t = vol.any(axis=2).T  # (y, x)
        iou_f = (proj_f & mf).sum() / max(1, (proj_f | mf).sum())
        iou_s = (proj_s & ms).sum() / max(1, (proj_s | ms).sum())
        iou_t = (proj_t & mt).sum() / max(1, (proj_t | mt).sum())
        if min(iou_f, iou_s, iou_t) >= 0.90:
            break
        # Nới mặt nạ của góc kém khớp nhất 1 pixel rồi giao lại
        mf_d = dilate_2d(mf, 1) if iou_f < 0.92 else mf
        ms_d = dilate_2d(ms, 1) if iou_s < 0.92 else ms
        mt_d = dilate_2d(mt, 1) if iou_t < 0.92 else mt
        vol = mf_d.T[:, None, :] & ms_d.T[None, :, :] & mt_d.T[:, :, None]
        mf, ms, mt = mf_d, ms_d, mt_d

    # Trích xuất các mặt biên (exposed voxel faces) trực tiếp thành lưới bmesh siêu nhanh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vmap = {}
    dx, dy, dz = X / N, Y / N, Z / N

    def gv(i, j, k):
        key = (i, j, k)
        v = vmap.get(key)
        if v is None:
            v = bm.verts.new((i * dx - X / 2.0, j * dy - Y / 2.0, k * dz))
            vmap[key] = v
        return v

    p = np.pad(vol, 1, constant_values=False)
    # 6 hướng biên: (-X, +X, -Y, +Y, -Z, +Z)
    # -X: vol[i,j,k] & ~p[i, j+1, k+1]
    ix, iy, iz = np.nonzero(vol & ~p[:-2, 1:-1, 1:-1])
    for i, j, k in zip(ix.tolist(), iy.tolist(), iz.tolist()):
        bm.faces.new((gv(i, j, k), gv(i, j, k + 1), gv(i, j + 1, k + 1), gv(i, j + 1, k)))
    # +X
    ix, iy, iz = np.nonzero(vol & ~p[2:, 1:-1, 1:-1])
    for i, j, k in zip(ix.tolist(), iy.tolist(), iz.tolist()):
        bm.faces.new((gv(i + 1, j, k), gv(i + 1, j + 1, k), gv(i + 1, j + 1, k + 1), gv(i + 1, j, k + 1)))
    # -Y
    ix, iy, iz = np.nonzero(vol & ~p[1:-1, :-2, 1:-1])
    for i, j, k in zip(ix.tolist(), iy.tolist(), iz.tolist()):
        bm.faces.new((gv(i, j, k), gv(i + 1, j, k), gv(i + 1, j, k + 1), gv(i, j, k + 1)))
    # +Y
    ix, iy, iz = np.nonzero(vol & ~p[1:-1, 2:, 1:-1])
    for i, j, k in zip(ix.tolist(), iy.tolist(), iz.tolist()):
        bm.faces.new((gv(i, j + 1, k), gv(i, j + 1, k + 1), gv(i + 1, j + 1, k + 1), gv(i + 1, j + 1, k)))
    # -Z
    ix, iy, iz = np.nonzero(vol & ~p[1:-1, 1:-1, :-2])
    for i, j, k in zip(ix.tolist(), iy.tolist(), iz.tolist()):
        bm.faces.new((gv(i, j, k), gv(i, j + 1, k), gv(i + 1, j + 1, k), gv(i + 1, j, k)))
    # +Z
    ix, iy, iz = np.nonzero(vol & ~p[1:-1, 1:-1, 2:])
    for i, j, k in zip(ix.tolist(), iy.tolist(), iz.tolist()):
        bm.faces.new((gv(i, j, k + 1), gv(i + 1, j, k + 1), gv(i + 1, j + 1, k + 1), gv(i, j + 1, k + 1)))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    # Làm mịn bậc thang voxel (Smooth nhẹ, giữ thể tích) rồi rút gọn về low-poly
    sm = obj.modifiers.new("Smooth", "SMOOTH")
    sm.factor = 0.45 if name == "03-xe-dap" else 0.5
    sm.iterations = 1 if name == "03-xe-dap" else 3
    bpy.ops.object.modifier_apply(modifier=sm.name)

    # Tính số tam giác hiện có và rút gọn xuống target_tris
    cur_tris = sum(len(poly.vertices) - 2 for poly in obj.data.polygons)
    if cur_tris > target_tris:
        dec = obj.modifiers.new("Decimate", "DECIMATE")
        dec.ratio = max(0.02, target_tris / float(cur_tris))
        dec.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=dec.name)

    # Căn gốc đáy về Z=0, tâm X/Y=0 và chuẩn hoá lưới sạch cho glTF
    obj.data.validate(verbose=False)
    lo, hi = c3d.world_bbox([obj])
    cx, cy, z0 = (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]
    obj.location = (-cx, -cy, -z0)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return obj


def export_draco_glb(obj, glb_path):
    os.makedirs(os.path.dirname(glb_path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_image_format="JPEG",
        export_image_quality=85,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    only = None
    texsize = 512
    for a in argv:
        if a.startswith("--only="):
            only = set(a.split("=", 1)[1].split(","))
        elif a.startswith("--texsize="):
            texsize = int(a.split("=", 1)[1])

    os.makedirs(OUT_GLB_DIR, exist_ok=True)
    os.makedirs(OUT_EVAL_DIR, exist_ok=True)
    summary_path = os.path.join(OUT_EVAL_DIR, "summary.json")
    summary = {}
    if only and os.path.isfile(summary_path):
        with open(summary_path, encoding="utf8") as f:
            summary = json.load(f)

    for name, target_h, mode, grid_n, target_tris in MODELS:
        if only and name not in only:
            continue
        clear_scene()
        ev_dir = os.path.join(OUT_EVAL_DIR, name)
        os.makedirs(ev_dir, exist_ok=True)
        con = prep_concepts(name, mode, ev_dir)
        obj = build_visual_hull_mesh(name, con, target_h, N=grid_n, target_tris=target_tris)
        tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
        c3d.project_texture(obj, con)
        c3d.bake_to_uv(obj, os.path.join(ev_dir, f"{name}_albedo.png"), size=texsize, margin=6, samples=16)
        res = c3d.match([obj], con, ev_dir, res=512)
        glb_path = os.path.join(OUT_GLB_DIR, f"{name}.glb")
        export_draco_glb(obj, glb_path)
        kb = round(os.path.getsize(glb_path) / 1024, 1)
        summary[name] = {
            "diem": res["diem"],
            "dat": res["dat"],
            "tris": tris,
            "kb": kb,
            "views": {k: {"iou": v["iou"], "de": v["de"], "diem": v["diem"]} for k, v in res["views"].items()},
        }
        print(f"=== {name}: DIEM={res['diem']} DAT={res['dat']} TRIS={tris} KB={kb} | {summary[name]['views']}", flush=True)

    with open(summary_path, "w", encoding="utf8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    print("SUMMARY_DONE", flush=True)


if __name__ == "__main__":
    main()
