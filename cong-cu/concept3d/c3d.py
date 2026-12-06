"""concept3d — dựng 3D bám concept Flow (lõi do Claude viết, 2026-12-06; nâng cấp Antigravity).

Chạy trong Blender 5.3 (bpy + numpy có sẵn). Ba việc lõi:
  1. gpu()            — Cycles trên RTX 4060 Ti (OptiX → CUDA), không có thì DỪNG (cấm CPU).
  2. match()          — render mô hình đúng các góc của concept, so bóng (IoU) + màu (ΔE Lab) → điểm /10 + ảnh so sánh có chữ điểm.
  3. project_texture() + bake_to_uv() — chiếu ảnh concept Flow lên mô hình theo 6 hướng (có che khuất BVH từng góc),
     nướng ra 1 texture UV (GPU) rồi export .glb (Draco cho Three.js) / .fbx (nhúng texture chuẩn Unity 1 m).

Quy ước góc concept (ảnh Flow nền trơn, vật nằm giữa, không phối cảnh mạnh):
  front  = nhìn từ -Y về +Y (mặt trước vật quay về -Y)      back   = nhìn từ +Y
  right  = nhìn từ +X (alias "side")                         left   = nhìn từ -X
  top    = nhìn từ trên xuống, đầu ảnh là +Y                  bottom = nhìn từ dưới lên
Tối thiểu nên có front + right + top. Thiếu một hướng thì dùng ảnh hướng đối diện chiếu xuyên qua.

Ngưỡng chấm (CHỈ Claude đổi): xem NGUONG. Điểm = φ-trọng: 61.8% hình + 38.2% màu.
"""
import bpy, os, json, math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

PHI = 1.61803
NGUONG = {
    "iou_10": 0.95,   # IoU bóng đạt điểm hình 10
    "iou_0": 0.60,    # IoU bóng ứng với điểm hình 0
    "de_10": 6.0,     # ΔE màu đạt điểm màu 10
    "de_0": 30.0,     # ΔE màu ứng với điểm màu 0
    "dat": 9.0,       # điểm tổng tối thiểu để ĐẠT (luật người dùng: ≥ 9/10)
}
W_HINH, W_MAU = 1 / PHI, 1 - 1 / PHI  # 0.618 / 0.382

# hướng: (vị trí camera theo trục, rotation_euler, công thức u, công thức v) — u,v theo toạ độ Generated (0..1 trên bbox)
# công thức: (trục, đảo) — đảo=True nghĩa là 1-g
VIEWS = {
    "front":  dict(axis=(0, -1, 0), rot=(math.pi / 2, 0, 0),           u=("x", False), v=("z", False), n=("y", -1)),
    "back":   dict(axis=(0, 1, 0),  rot=(math.pi / 2, 0, math.pi),     u=("x", True),  v=("z", False), n=("y", 1)),
    "right":  dict(axis=(1, 0, 0),  rot=(math.pi / 2, 0, math.pi / 2), u=("y", False), v=("z", False), n=("x", 1)),
    "left":   dict(axis=(-1, 0, 0), rot=(math.pi / 2, 0, -math.pi / 2), u=("y", True), v=("z", False), n=("x", -1)),
    "top":    dict(axis=(0, 0, 1),  rot=(0, 0, 0),                     u=("x", False), v=("y", False), n=("z", 1)),
    "bottom": dict(axis=(0, 0, -1), rot=(math.pi, 0, 0),               u=("x", False), v=("y", True),  n=("z", -1)),
}
VIEW_ORDER = ("front", "back", "right", "left", "top", "bottom")
OPP = {"front": "back", "back": "front", "right": "left", "left": "right", "top": "bottom", "bottom": "top"}
ALIAS = {"side": "right"}

# Font 5×7 tối giản vẽ chữ điểm trực tiếp lên ảnh so sánh (không cần Pillow/font ngoài)
_FONT5X7 = {
    "0": ("01110", "10001", "10011", "10101", "11001", "10001", "01110"),
    "1": ("00100", "01100", "00100", "00100", "00100", "00100", "01110"),
    "2": ("01110", "10001", "00001", "00110", "01000", "10000", "11111"),
    "3": ("11110", "00001", "00001", "01110", "00001", "00001", "11110"),
    "4": ("00010", "00110", "01010", "10010", "11111", "00010", "00010"),
    "5": ("11111", "10000", "11110", "00001", "00001", "10001", "01110"),
    "6": ("01110", "10000", "11110", "10001", "10001", "10001", "01110"),
    "7": ("11111", "00001", "00010", "00100", "01000", "01000", "01000"),
    "8": ("01110", "10001", "10001", "01110", "10001", "10001", "01110"),
    "9": ("01110", "10001", "10001", "01111", "00001", "00010", "01100"),
    "A": ("01110", "10001", "10001", "11111", "10001", "10001", "10001"),
    "B": ("11110", "10001", "10001", "11110", "10001", "10001", "11110"),
    "C": ("01110", "10001", "10000", "10000", "10000", "10001", "01110"),
    "D": ("11100", "10010", "10001", "10001", "10001", "10010", "11100"),
    "E": ("11111", "10000", "10000", "11110", "10000", "10000", "11111"),
    "F": ("11111", "10000", "10000", "11110", "10000", "10000", "10000"),
    "G": ("01110", "10001", "10000", "10111", "10001", "10001", "01110"),
    "H": ("10001", "10001", "10001", "11111", "10001", "10001", "10001"),
    "I": ("01110", "00100", "00100", "00100", "00100", "00100", "01110"),
    "K": ("10001", "10010", "10100", "11000", "10100", "10010", "10001"),
    "L": ("10000", "10000", "10000", "10000", "10000", "10000", "11111"),
    "M": ("10001", "11011", "10101", "10101", "10001", "10001", "10001"),
    "N": ("10001", "11001", "10101", "10011", "10001", "10001", "10001"),
    "O": ("01110", "10001", "10001", "10001", "10001", "10001", "01110"),
    "P": ("11110", "10001", "10001", "11110", "10000", "10000", "10000"),
    "R": ("11110", "10001", "10001", "11110", "10100", "10010", "10001"),
    "S": ("01111", "10000", "10000", "01110", "00001", "00001", "11110"),
    "T": ("11111", "00100", "00100", "00100", "00100", "00100", "00100"),
    "U": ("10001", "10001", "10001", "10001", "10001", "10001", "01110"),
    "V": ("10001", "10001", "10001", "10001", "10001", "01010", "00100"),
    "W": ("10001", "10001", "10001", "10101", "10101", "11011", "10001"),
    "X": ("10001", "10001", "01010", "00100", "01010", "10001", "10001"),
    "Y": ("10001", "10001", "01010", "00100", "00100", "00100", "00100"),
    ".": ("00000", "00000", "00000", "00000", "00000", "01100", "01100"),
    ":": ("00000", "01100", "01100", "00000", "01100", "01100", "00000"),
    "/": ("00001", "00010", "00100", "00100", "01000", "10000", "00000"),
    "|": ("00100", "00100", "00100", "00100", "00100", "00100", "00100"),
    "-": ("00000", "00000", "00000", "11111", "00000", "00000", "00000"),
    " ": ("00000", "00000", "00000", "00000", "00000", "00000", "00000"),
}


def _draw_text(img, text, x0, y0, color=(0.98, 0.96, 0.90), scale=2):
    """Vẽ chữ bitmap 5×7 lên mảng float32 RGB (h, w, 3)."""
    H, W = img.shape[:2]
    col = np.array(color, np.float32)
    x = x0
    for ch in text.upper():
        glyph = _FONT5X7.get(ch, _FONT5X7[" "])
        for gy, row in enumerate(glyph):
            for gx, bit in enumerate(row):
                if bit == "1":
                    yy0, yy1 = y0 + gy * scale, y0 + (gy + 1) * scale
                    xx0, xx1 = x + gx * scale, x + (gx + 1) * scale
                    if 0 <= yy0 and yy1 <= H and 0 <= xx0 and xx1 <= W:
                        img[yy0:yy1, xx0:xx1] = col
        x += 6 * scale


def _annotate_sheet(sheet, view, d, h, m, iou, de):
    """Thêm thanh tiêu đề ghi điểm từng góc lên trên ảnh so sánh 3 cột."""
    H, W = sheet.shape[:2]
    bar_h = 28
    bar = np.full((bar_h, W, 3), (0.12, 0.13, 0.17), np.float32)
    ok = d >= NGUONG["dat"]
    status = "DAT" if ok else "TRUOT"
    label = f"{view.upper()} {d:.2f}/10 | IOU {iou:.2f} | DE {de:.1f} | H {h:.1f} M {m:.1f} | "
    _draw_text(bar, label, 10, 7, (0.96, 0.95, 0.90), scale=2)
    sx = 10 + len(label) * 12
    _draw_text(bar, status, sx, 7, (0.28, 0.88, 0.45) if ok else (0.96, 0.32, 0.28), scale=2)
    return np.concatenate([bar, sheet], axis=0)


def norm_views(concepts):
    out = {}
    for k, p in (concepts or {}).items():
        k = ALIAS.get(k, k)
        if k not in VIEWS:
            raise ValueError(f"góc concept lạ: {k} (dùng {', '.join(VIEWS)} hoặc side)")
        if not os.path.isfile(p):
            raise FileNotFoundError(p)
        out[k] = os.path.abspath(p)
    return out


# ---------------------------------------------------------------- GPU
def gpu(sc=None, samples=32):
    """Cycles trên MỘT card NVIDIA — 2 card không bao giờ làm chung 1 việc (luật người dùng 2026-12-06 21h:
    gộp 2 card vào 1 render dễ lỗi). Việc nặng → GTX 1080 Ti (11 GB, mặc định); việc nhẹ/song song → C3D_GPU=4060.
    Card được chọn không có → dùng card còn lại. Không có card NVIDIA → RuntimeError (cấm render CPU)."""
    sc = sc or bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "GPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    want = os.environ.get("C3D_GPU", "1080").lower()
    if want not in ("1080", "4060"):
        want = "1080"
    order = [want, "4060" if want == "1080" else "1080"]
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for backend in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
        except Exception:
            continue
        for card in order:
            devs = [d for d in prefs.devices if d.type == backend and card in d.name][:1]
            if devs:
                for d in prefs.devices:
                    d.use = d in devs  # đúng 1 card, CPU luôn tắt
                return f"{backend}:{devs[0].name}"
    raise RuntimeError(f"Không thấy card NVIDIA ({order}) cho Cycles (OptiX/CUDA) — cấm render bằng CPU.")


# ---------------------------------------------------------------- ảnh <-> numpy (giữ nguyên giá trị sRGB như file)
def load_rgba(path):
    img = bpy.data.images.load(path, check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    return px.reshape(h, w, 4)[::-1].copy()  # hàng 0 = trên cùng


def save_rgba(arr, path):
    h, w = arr.shape[:2]
    a = arr if arr.shape[2] == 4 else np.dstack([arr, np.ones((h, w), np.float32)])
    img = bpy.data.images.new("c3d_tmp", w, h, alpha=True)
    img.pixels.foreach_set(np.ascontiguousarray(a[::-1], np.float32).ravel())
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


def concept_mask(arr, tol=0.055):
    """Mặt nạ vật trên ảnh Flow nền trơn: loang nền từ 4 viền ảnh (không đục lỗ vào mảng sáng bên trong vật)."""
    if arr[..., 3].min() < 0.5:  # ảnh có alpha thật
        return arr[..., 3] > 0.5
    H, W = arr.shape[:2]
    b = np.concatenate([arr[0, :, :3], arr[-1, :, :3], arr[:, 0, :3], arr[:, -1, :3]])
    bg = np.median(b, axis=0)
    near_bg = np.linalg.norm(arr[..., :3] - bg, axis=2) <= tol
    # Flood-fill BFS từ 4 cạnh ảnh chỉ qua các điểm gần màu nền
    visited = np.zeros((H, W), dtype=bool)
    q = []
    for x in range(W):
        if near_bg[0, x]:
            visited[0, x] = True; q.append((0, x))
        if near_bg[H - 1, x]:
            visited[H - 1, x] = True; q.append((H - 1, x))
    for y in range(1, H - 1):
        if near_bg[y, 0]:
            visited[y, 0] = True; q.append((y, 0))
        if near_bg[y, W - 1]:
            visited[y, W - 1] = True; q.append((y, W - 1))
    head = 0
    while head < len(q):
        y, x = q[head]; head += 1
        if y > 0 and near_bg[y - 1, x] and not visited[y - 1, x]:
            visited[y - 1, x] = True; q.append((y - 1, x))
        if y + 1 < H and near_bg[y + 1, x] and not visited[y + 1, x]:
            visited[y + 1, x] = True; q.append((y + 1, x))
        if x > 0 and near_bg[y, x - 1] and not visited[y, x - 1]:
            visited[y, x - 1] = True; q.append((y, x - 1))
        if x + 1 < W and near_bg[y, x + 1] and not visited[y, x + 1]:
            visited[y, x + 1] = True; q.append((y, x + 1))
    m = ~visited
    # bỏ hạt lẻ: điểm phải có ≥ 3/4 láng giềng cũng là vật
    p = np.pad(m, 1)
    nb = p[:-2, 1:-1].astype(int) + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]
    return m & (nb >= 3)


def bbox(mask):
    ys, xs = np.nonzero(mask)
    if not len(xs):
        return None
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def square_crop(arr, mask, n=256):
    """Cắt theo bbox vật, đệm thành vuông (giữ tỉ lệ), lấy mẫu về n×n."""
    x0, y0, x1, y1 = bbox(mask)
    w, h = x1 - x0 + 1, y1 - y0 + 1
    s = max(w, h)
    cx, cy = x0 + w / 2, y0 + h / 2
    idx = (np.arange(n) + 0.5) / n * s
    xs = np.floor(cx - s / 2 + idx).astype(int)
    ys = np.floor(cy - s / 2 + idx).astype(int)
    H, W = mask.shape
    vx = (xs >= 0) & (xs < W)
    vy = (ys >= 0) & (ys < H)
    xi, yi = np.clip(xs, 0, W - 1), np.clip(ys, 0, H - 1)
    valid = vy[:, None] & vx[None, :]
    m = mask[yi][:, xi] & valid
    c = arr[yi][:, xi, :3]
    return c, m


def srgb_to_lab(c):
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def compare(concept_arr, cmask, render_arr, rmask, grid=8):
    cc, cm = square_crop(concept_arr, cmask)
    rc, rm = square_crop(render_arr, rmask)
    inter, union = (cm & rm).sum(), (cm | rm).sum()
    iou = float(inter / union) if union else 0.0
    # màu: lưới grid×grid, ô nào cả hai phủ ≥ 30% thì so màu trung bình (Lab)
    n = cc.shape[0]
    s = n // grid
    des = []
    for gy in range(grid):
        for gx in range(grid):
            sl = (slice(gy * s, (gy + 1) * s), slice(gx * s, (gx + 1) * s))
            a, b = cm[sl], rm[sl]
            if a.mean() < 0.3 or b.mean() < 0.3:
                continue
            la = srgb_to_lab(cc[sl][a].mean(0))
            lb = srgb_to_lab(rc[sl][b].mean(0))
            des.append(float(np.linalg.norm(la - lb)))
    de = float(np.mean(des)) if des else 99.0
    # ảnh so sánh: concept | render | chồng bóng (trắng = khớp, đỏ = chỉ concept, xanh = chỉ mô hình)
    ov = np.ones((n, n, 3), np.float32) * 0.12
    ov[cm & rm] = (0.95, 0.95, 0.95)
    ov[cm & ~rm] = (0.95, 0.25, 0.2)
    ov[~cm & rm] = (0.2, 0.45, 0.95)
    bgc = np.array([0.98, 0.95, 0.83], np.float32)
    left = np.where(cm[..., None], cc, bgc)
    mid = np.where(rm[..., None], rc, bgc)
    sheet = np.concatenate([left, mid, ov], axis=1)
    return iou, de, sheet


def diem(iou, de):
    hinh = 10 * float(np.clip((iou - NGUONG["iou_0"]) / (NGUONG["iou_10"] - NGUONG["iou_0"]), 0, 1))
    mau = 10 * float(np.clip((NGUONG["de_0"] - de) / (NGUONG["de_0"] - NGUONG["de_10"]), 0, 1))
    return round(W_HINH * hinh + W_MAU * mau, 2), round(hinh, 2), round(mau, 2)


# ---------------------------------------------------------------- render góc
def world_bbox(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in objs:
        oe = o.evaluated_get(dg)
        pts += [oe.matrix_world @ Vector(c) for c in oe.bound_box]
    a = np.array([[p.x, p.y, p.z] for p in pts])
    return a.min(0), a.max(0)


def _flat_world(sc, color=(1, 1, 1), strength=1.0):
    w = bpy.data.worlds.get("c3d_flat") or bpy.data.worlds.new("c3d_flat")
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (*color, 1)
    bg.inputs[1].default_value = strength
    sc.world = w


def render_view(objs, view, path, res=512, samples=32):
    """Render ortho một góc, nền trong suốt, ánh sáng đều (≈ màu gốc) — để so với concept vẽ phẳng."""
    sc = bpy.context.scene
    gpu(sc, samples)
    _flat_world(sc)
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    lo, hi = world_bbox(objs)
    c, ext = (lo + hi) / 2, hi - lo
    v = VIEWS[view]
    ax = np.array(v["axis"], float)
    span = [ext[i] for i in range(3) if ax[i] == 0]
    cam_d = bpy.data.cameras.get("c3d_cam") or bpy.data.cameras.new("c3d_cam")
    cam_d.type = "ORTHO"
    cam_d.ortho_scale = max(span) * 1.1
    cam_d.clip_end = float(ext.max() * 10 + 100)
    cam = bpy.data.objects.get("c3d_cam") or bpy.data.objects.new("c3d_cam", cam_d)
    if cam.name not in sc.collection.objects:
        sc.collection.objects.link(cam)
    cam.location = tuple(c + ax * (ext.max() * 2 + 1))
    cam.rotation_euler = v["rot"]
    sc.camera = cam
    hidden = []
    for o in sc.objects:  # chỉ render vật cần so
        if o.type in {"MESH", "CURVE", "SURFACE", "META", "FONT"} and o not in objs and not o.hide_render:
            o.hide_render = True
            hidden.append(o)
    try:
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
    finally:
        for o in hidden:
            o.hide_render = False
    return path


def match(objs, concepts, outdir, res=512):
    """So mô hình với concept từng góc → {views:{góc:{iou,de,diem}}, diem, dat}. Ghi so-<góc>.png (có chữ điểm) + diem.json."""
    if not objs:
        raise ValueError("match() cần ít nhất một object")
    os.makedirs(outdir, exist_ok=True)
    concepts = norm_views(concepts)
    kq = {}
    for view, cp in concepts.items():
        rp = render_view(objs, view, os.path.join(outdir, f"render-{view}.png"), res)
        ca, ra = load_rgba(cp), load_rgba(rp)
        cmask, rmask = concept_mask(ca), ra[..., 3] > 0.5
        if bbox(cmask) is None or bbox(rmask) is None:
            kq[view] = dict(iou=0.0, de=99.0, diem=0.0, loi="không thấy vật trên ảnh")
            continue
        iou, de, sheet = compare(ca, cmask, ra, rmask)
        d, h, m = diem(iou, de)
        sheet = _annotate_sheet(sheet, view, d, h, m, iou, de)
        save_rgba(sheet, os.path.join(outdir, f"so-{view}.png"))
        kq[view] = dict(iou=round(iou, 4), de=round(de, 2), hinh=h, mau=m, diem=d)
    tong = round(float(np.mean([v["diem"] for v in kq.values()])) if kq else 0.0, 2)
    kq_all = dict(views=kq, diem=tong, dat=tong >= NGUONG["dat"], nguong=NGUONG, gpu=gpu())
    with open(os.path.join(outdir, "diem.json"), "w", encoding="utf8") as f:
        json.dump(kq_all, f, ensure_ascii=False, indent=2)
    return kq_all


# ---------------------------------------------------------------- chiếu concept lên mô hình
def _crop_norm(path):
    """bbox vật trong ảnh concept, chuẩn hoá theo toạ độ ảnh Blender (v=0 ở đáy)."""
    a = load_rgba(path)
    H, W = a.shape[:2]
    bb = bbox(concept_mask(a))
    if bb is None:
        raise ValueError(f"không tìm thấy vật trên ảnh concept: {path}")
    x0, y0, x1, y1 = bb
    return dict(u0=x0 / W, du=(x1 - x0 + 1) / W, v0=(H - 1 - y1) / H, dv=(y1 - y0 + 1) / H)


def _compute_view_visibility(obj):
    """Tính mặt nạ che khuất (occlusion) theo 6 hướng bằng BVH raycast → 2 thuộc tính màu đỉnh CORNER.

    c3d_vis_0 = (front, back, right, 1) · c3d_vis_1 = (left, top, bottom, 1).
    Mặt sau của phần lõm bị che từ hướng camera sẽ có vis = 0.0 nên không ăn ảnh chiếu mặt trước.
    """
    me = obj.data
    mw = obj.matrix_world
    nmat = mw.to_3x3().inverted_safe().transposed()
    verts_w = [mw @ v.co for v in me.vertices]
    polys = [tuple(p.vertices) for p in me.polygons]
    bvh = BVHTree.FromPolygons(verts_w, polys)

    lo = Vector((min(v.x for v in verts_w), min(v.y for v in verts_w), min(v.z for v in verts_w)))
    hi = Vector((max(v.x for v in verts_w), max(v.y for v in verts_w), max(v.z for v in verts_w)))
    eps = max(1e-3, (hi - lo).length * 1e-4)
    dirs = [Vector(VIEWS[v]["axis"]) for v in VIEW_ORDER]

    for aname in ("c3d_vis_0", "c3d_vis_1"):
        if aname in me.color_attributes:
            me.color_attributes.remove(me.color_attributes[aname])
    a0 = me.color_attributes.new("c3d_vis_0", "FLOAT_COLOR", "CORNER")
    a1 = me.color_attributes.new("c3d_vis_1", "FLOAT_COLOR", "CORNER")

    n_loops = len(me.loops)
    buf0 = np.ones((n_loops, 4), np.float32)
    buf1 = np.ones((n_loops, 4), np.float32)

    for poly in me.polygons:
        nw = (nmat @ poly.normal).normalized()
        fc = mw @ poly.center
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            # lấy mẫu hơi lùi vào trong mặt (12% về tâm mặt) + nhích dọc pháp tuyến để tránh chạm cạnh chung
            pt = verts_w[vi].lerp(fc, 0.12) + nw * eps
            vis = []
            for d in dirs:
                if nw.dot(d) <= 1e-4:
                    vis.append(0.0)
                    continue
                hit_loc, _, hit_idx, hit_dist = bvh.ray_cast(pt, d)
                if hit_idx is not None and hit_idx != poly.index and hit_dist > eps * 0.5:
                    vis.append(0.0)
                else:
                    vis.append(1.0)
            buf0[li, 0], buf0[li, 1], buf0[li, 2] = vis[0], vis[1], vis[2]
            buf1[li, 0], buf1[li, 1], buf1[li, 2] = vis[3], vis[4], vis[5]

    a0.data.foreach_set("color", buf0.ravel())
    a1.data.foreach_set("color", buf1.ravel())
    return a0, a1


def project_texture(obj, concepts, sharp=4.0, name="c3d_concept", occlude=True):
    """Gán vật liệu chiếu 6 hướng (Generated coords ↔ bbox vật trong ảnh), trộn theo pháp tuyến^sharp × che khuất BVH."""
    concepts = norm_views(concepts)
    if not concepts:
        raise ValueError("cần ít nhất một ảnh concept")
    if occlude:
        _compute_view_visibility(obj)

    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    N, L = nt.nodes, nt.links
    N.clear()
    out = N.new("ShaderNodeOutputMaterial")
    bsdf = N.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.8
    L.new(bsdf.outputs[0], out.inputs[0])
    tc = N.new("ShaderNodeTexCoord")
    sep_g = N.new("ShaderNodeSeparateXYZ")
    L.new(tc.outputs["Generated"], sep_g.inputs[0])
    geo = N.new("ShaderNodeNewGeometry")
    # pháp tuyến thế giới: prepare() đã áp xoay + tỉ lệ nên trùng hướng với không gian vật
    sep_n = N.new("ShaderNodeSeparateXYZ")
    L.new(geo.outputs["Normal"], sep_n.inputs[0])

    vis_socks = {}
    if occlude:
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
    for view, v in VIEWS.items():
        src = view if view in concepts else (OPP[view] if OPP[view] in concepts else None)
        if src is None:
            continue
        spec = VIEWS[src]  # chiếu bằng công thức của ảnh nguồn (xuyên qua khi dùng ảnh đối diện)
        cr = crops.setdefault(src, _crop_norm(concepts[src]))
        g_u = sep_g.outputs["xyz".index(spec["u"][0])]
        g_v = sep_g.outputs["xyz".index(spec["v"][0])]
        # u_img = u0 + du*(g or 1-g)
        u = mnode("MULTIPLY_ADD", g_u, -cr["du"] if spec["u"][1] else cr["du"], cr["u0"] + (cr["du"] if spec["u"][1] else 0))
        vv = mnode("MULTIPLY_ADD", g_v, -cr["dv"] if spec["v"][1] else cr["dv"], cr["v0"] + (cr["dv"] if spec["v"][1] else 0))
        comb = N.new("ShaderNodeCombineXYZ")
        L.new(u, comb.inputs[0])
        L.new(vv, comb.inputs[1])
        tex = N.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(concepts[src], check_existing=True)
        tex.extension = "EXTEND"
        L.new(comb.outputs[0], tex.inputs[0])
        # trọng số = max(n·dir, 0)^sharp × vis(view) + 1e-4 (mặt bị che khuất không ăn ảnh mặt trước)
        ax, sg = v["n"]
        nd = mnode("MULTIPLY", sep_n.outputs["xyz".index(ax)], float(sg))
        nw = mnode("POWER", mnode("MAXIMUM", nd, 0.0), sharp)
        if occlude and src == view and view in vis_socks:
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
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return mat


def prepare(objs, name="c3d_model", preserve_materials=True, copy=False):
    """Gộp thành 1 lưới, áp transform (Generated coords = bbox thật).

    - preserve_materials=True: giữ nguyên tất cả vật liệu gốc của từng phần (thêm slot trung tính cho phần trống trước khi join).
    - copy=True: nhân bản trước khi gộp để không phá mô hình/vật liệu gốc khi chỉ muốn chấm hình.
    """
    if not objs:
        raise ValueError("prepare() cần ít nhất một object")
    work = []
    col = bpy.context.collection
    if copy:
        for o in objs:
            dup = o.copy()
            dup.data = o.data.copy()
            col.objects.link(dup)
            work.append(dup)
    else:
        work = list(objs)

    if preserve_materials:
        has_any = any(len(o.data.materials) > 0 for o in work)
        if has_any:
            fallback = None
            for o in work:
                if len(o.data.materials) == 0:
                    if fallback is None:
                        fallback = bpy.data.materials.get("c3d_default") or bpy.data.materials.new("c3d_default")
                        fallback.use_nodes = True
                    o.data.materials.append(fallback)

    bpy.ops.object.select_all(action="DESELECT")
    for o in work:
        o.select_set(True)
    bpy.context.view_layer.objects.active = work[0]
    if len(work) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    o.name = name
    return o


def bake_to_uv(obj, out_png, size=2048, margin=8, samples=16):
    """Nướng màu đã chiếu ra texture UV (Cycles GPU), thay vật liệu bằng Principled + texture nướng."""
    sc = bpy.context.scene
    gpu(sc, samples)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    me = obj.data
    uv = me.uv_layers.get("c3d_bake") or me.uv_layers.new(name="c3d_bake")
    me.uv_layers.active = uv
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004)
    bpy.ops.object.mode_set(mode="OBJECT")
    iname = os.path.splitext(os.path.basename(out_png))[0]
    old = bpy.data.images.get(iname)
    if old:
        bpy.data.images.remove(old)
    img = bpy.data.images.new(iname, size, size, alpha=False)
    mat = obj.active_material
    tn = mat.node_tree.nodes.new("ShaderNodeTexImage")
    tn.image = img
    mat.node_tree.nodes.active = tn
    sc.render.bake.margin = margin
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, use_clear=True)
    img.filepath_raw = os.path.abspath(out_png)
    img.file_format = "PNG"
    img.save()
    # vật liệu cuối: Principled + ảnh nướng
    m2 = bpy.data.materials.new(obj.name + "_mat")
    m2.use_nodes = True
    nt = m2.node_tree
    b = nt.nodes.get("Principled BSDF")
    b.inputs["Roughness"].default_value = 0.8
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = img
    uvn = nt.nodes.new("ShaderNodeUVMap")
    uvn.uv_map = "c3d_bake"
    nt.links.new(uvn.outputs[0], t.inputs[0])
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    me.materials.clear()
    me.materials.append(m2)
    return out_png


def export(obj, glb=None, fbx=None, draco=True):
    """Xuất .glb (nén Draco cho Three.js) và/hoặc .fbx (nhúng texture, trục & tỉ lệ 1 m chuẩn Unity)."""
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    if glb:
        bpy.ops.export_scene.gltf(
            filepath=os.path.abspath(glb),
            export_format="GLB",
            use_selection=True,
            export_draco_mesh_compression_enable=bool(draco),
            export_draco_mesh_compression_level=6,
            export_draco_position_quantization=14,
            export_draco_normal_quantization=10,
            export_draco_texcoord_quantization=12,
        )
    if fbx:
        # bảo đảm ảnh texture đã lưu & đóng gói để FBX embed_textures=True nhúng chắc chắn cho Unity
        for m in obj.data.materials:
            if not m or not m.use_nodes:
                continue
            for n in m.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image:
                    im = n.image
                    if not im.packed_file and im.filepath_raw and os.path.isfile(im.filepath_raw):
                        im.pack()
        bpy.ops.export_scene.fbx(
            filepath=os.path.abspath(fbx),
            use_selection=True,
            path_mode="COPY",
            embed_textures=True,
            axis_forward="-Z",
            axis_up="Y",
            global_scale=1.0,
            apply_unit_scale=True,
            apply_scale_options="FBX_SCALE_ALL",
            bake_space_transform=True,
            add_leaf_bones=False,
            mesh_smooth_type="FACE",
        )
