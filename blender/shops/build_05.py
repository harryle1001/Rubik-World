"""Dựng Tiệm 5 "Áo Dài – Áo Choàng" bằng Blender 5.3 (GPU RTX 4060 Ti).

Tạo đồng thời:
  - client/assets/models/shops/05-ngoai.glb  (vỏ nhà nhìn từ phố, ≤ 15.000 tris, ≤ 4 vật liệu, Draco)
  - client/assets/models/shops/05-trong.glb  (phòng trong + ≥ 9 món nội thất + người bán, ≤ 30.000 tris, ≤ 6 vật liệu, Draco)
  - client/assets/models/shops/05.json       (hộp va chạm [cx, cz, w, d, ry] hệ lô, vị trí người bán, điểm cửa)
  - Ảnh render Cycles GPU kiểm chứng (mặt tiền 3/4, nội thất rộng, cận 3 món) + đo tam giác/vật liệu.

Quy ước: 1 đơn vị = 1 m, gốc (0,0,0) = tâm đáy lô 6,8 × 8,5 m.
Blender -Y (mặt tiền) -> glTF +Z (Y-up).

Chạy:
  $env:C3D_GPU="4060"
  "E:/Apps/Blender-5.3/blender.exe" -b --factory-startup --python blender/shops/build_05.py -- [--render-dir DIR]
"""
import os
import sys
import math
import json
import bpy
import bmesh
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, r"E:\CLAUDE CODE\concept3d")
import c3d

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(os.path.dirname(SCRIPT_DIR))
TEX_DIR = os.path.join(SCRIPT_DIR, "tex_05")
OUT_MODEL_DIR = os.path.join(REPO_ROOT, "client", "assets", "models", "shops")

# Bảng 15 màu chuẩn từ đề bài + tông phụ tự nhiên
PAL = {
    "do": "#d8433a",
    "luc": "#3f9f52",
    "lam": "#3a6fcc",
    "vang": "#f0c232",
    "cam": "#ef8530",
    "trang": "#f3efe6",
    "go": "#a8744a",
    "go_toi": "#6e4a30",
    "dong": "#c9a24a",
    "kem": "#efe3c8",
    "hong": "#ee93a8",
    "hien_hong": "#d86b70",
    "muc": "#3d2b3f",
    "sat": "#3a3344",
    "ngoi": "#c45a3a",
    "cua_chop": "#3f8a73",
    "da": "#f6c9a5",
    "da_hong": "#eb8f98",
    "kinh": "#9dc4d6",
}

# Kích thước chuẩn lô & nhà (mét)
LOT_W = 6.8
LOT_D = 8.5
FLOOR_H = 3.4
PLINTH_H = 0.55
ROOF_PITCH = 0.5536  # atan(1 / 1.618)

# Kích thước thân nhà nằm gọn trong lô 6,8 × 8,5 m (chừa hiên trước + kệ hông phải)
HOUSE_W = 5.88       # x in [-2.94, +2.94]
Y_FRONT = -3.35      # mặt tiền (Blender -Y -> glTF +Z)
Y_BACK = 4.15        # tường sau
HOUSE_D = Y_BACK - Y_FRONT  # 7.50 m
SLAB_Z = 0.10        # cao độ sàn tầng trệt
Z_F2 = 3.40          # mặt sàn tầng 2
Z_EAVE = 6.80        # đỉnh tường tầng 2 (2 × 3.4 m)
ROOF_RISE = (HOUSE_D / 2.0) * math.tan(ROOF_PITCH)  # ≈ 2.318 m
DOOR_W = 2.40        # ≥ 1.6 m
DOOR_H = 2.75        # ≥ 2.6 m


def hex_to_srgb(hex_str, mul=1.0):
    """Trả về RGBA sRGB (0..1) — đúng chuẩn cho Color Attribute BYTE_COLOR của Blender."""
    h = hex_str.lstrip("#")
    return tuple(max(0.0, min(1.0, (int(h[i:i + 2], 16) / 255.0) * mul)) for i in (0, 2, 4)) + (1.0,)


def hex_to_linear(hex_str, mul=1.0):
    """Trả về RGBA tuyến tính — dùng cho tham số node Shader (Principled BSDF Base Color)."""
    h = hex_str.lstrip("#")
    lin = []
    for i in (0, 2, 4):
        c = max(0.0, min(1.0, (int(h[i:i + 2], 16) / 255.0) * mul))
        lin.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (lin[0], lin[1], lin[2], 1.0)


def hex_to_rgb255(hex_str):
    h = hex_str.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def _load_font(size):
    for p in (
        r"C:\Windows\Fonts\timesbd.ttf",
        r"C:\Windows\Fonts\georgiab.ttf",
        r"C:\Windows\Fonts\arialbd.ttf",
    ):
        if os.path.isfile(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def generate_textures():
    """Tạo texture biển hiệu chữ Việt đúng dấu + atlas hoạ tiết áo dài / áo choàng / rèm / bảng số đo."""
    os.makedirs(TEX_DIR, exist_ok=True)

    # 1. Texture mặt ngoài 2048 × 1024 (≤ 4 vật liệu): nửa trên = biển hiệu ÁO DÀI - ÁO CHOÀNG, nửa dưới = ngói ống Flow
    sign_path = os.path.join(TEX_DIR, "sign_05.png")
    flow_dir = r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261207-004903-thi-cong-rubik-3d-blender-tiem-5-ngoai-noi-that-tha\flow_concepts"
    flow_sign = os.path.join(flow_dir, "tiles", "sign_flow.png")
    flow_roof = os.path.join(flow_dir, "tiles", "roof_flow.png")
    flow_chart = os.path.join(flow_dir, "tiles", "chart_flow.png")
    flow_sheet = os.path.join(flow_dir, "texture-sheet.png")
    gold = hex_to_rgb255(PAL["dong"]) + (255,)
    gold_hi = hex_to_rgb255(PAL["vang"]) + (255,)
    ink = hex_to_rgb255(PAL["muc"]) + (255,)
    cream = hex_to_rgb255(PAL["kem"]) + (255,)
    ext_tex = Image.new("RGBA", (2048, 1024), hex_to_rgb255(PAL["ngoi"]) + (255,))
    if os.path.isfile(flow_sign):
        sg_im = Image.open(flow_sign).convert("RGBA").resize((2048, 512), Image.Resampling.LANCZOS)
        ext_tex.paste(sg_im, (0, 0))
    else:
        W, H = 2048, 512
        img = Image.new("RGBA", (W, H), (94, 67, 50, 255))
        dr = ImageDraw.Draw(img)
        for y in range(0, H, 12):
            tone = (88, 62, 46, 255) if (y // 12) % 2 == 0 else (98, 70, 52, 255)
            dr.rectangle([0, y, W, y + 6], fill=tone)
        dr.rectangle([12, 12, W - 13, H - 13], outline=cream, width=14)
        dr.rectangle([34, 34, W - 35, H - 35], outline=gold, width=6)
        title = "ÁO DÀI - ÁO CHOÀNG"
        font = _load_font(124)
        bbox = dr.textbbox((0, 0), title, font=font)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        tx, ty = (W - tw) // 2 - bbox[0], (H - th) // 2 - bbox[1] - 6
        dr.text((tx + 6, ty + 7), title, font=font, fill=ink)
        dr.text((tx, ty), title, font=font, fill=cream)
        ext_tex.paste(img, (0, 0))
    if os.path.isfile(flow_roof):
        rf_raw = Image.open(flow_roof).convert("RGBA")
        # Cắt bỏ viền tối ngoài cùng để ghép liền mạch 3 cột × 2 hàng ngói ống cong
        rw_r, rh_r = rf_raw.size
        rf_crop = rf_raw.crop((8, 4, rw_r - 8, rh_r - 6))
        rf_tile = rf_crop.resize((683, 256), Image.Resampling.LANCZOS)
        rf_flip = rf_tile.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        for row_i in range(2):
            for col_i in range(3):
                src_t = rf_tile if col_i % 2 == 0 else rf_flip
                ext_tex.paste(src_t, (col_i * 682, 512 + row_i * 256))
    ext_tex.save(sign_path)

    # 2. Atlas hoạ tiết nội thất (2048 × 2048) tận dụng texture-sheet Flow
    #    Q1 [0,0..1024,1024]       : Áo dài đỏ lụa thêu sen vàng từ Flow + cổ & nẹp khuy đồng
    #    Q2 [1024,0..2048,1024]    : Áo choàng xanh lam lụa Flow + viền đồng gấu áo & cổ
    #    Q3 [0,1024..1024,2048]    : Rèm phòng thử sọc hồng-kem mềm từ Flow
    #    Q4 [1024,1024..2048,2048] : Bảng số đo may mặc + thước dây vàng + kính gương
    atlas_path = os.path.join(TEX_DIR, "atlas_05.png")
    A = 2048
    at = Image.new("RGBA", (A, A), (243, 239, 230, 255))
    ad = ImageDraw.Draw(at)
    sh_im = Image.open(flow_sheet).convert("RGBA") if os.path.isfile(flow_sheet) else None

    # Q1: Áo dài đỏ thêu sen vàng (ưu tiên trích lụa thêu sen từ texture-sheet Flow, giữ đỏ ấm #c0392e)
    if sh_im is not None:
        red_sw = sh_im.crop((698, 264, 910, 462))
        red_base = red_sw.crop((24, 18, red_sw.width - 24, 110)).resize((512, 760), Image.Resampling.LANCZOS)
        red_hem = red_sw.crop((10, 110, red_sw.width - 10, red_sw.height - 6)).resize((512, 264), Image.Resampling.LANCZOS)
        at.paste(red_base, (0, 0))
        at.paste(red_base.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (512, 0))
        at.paste(red_hem, (0, 760))
        at.paste(red_hem.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (512, 760))
    else:
        ad.rectangle([0, 0, 1023, 1023], fill=hex_to_rgb255(PAL["do"]) + (255,))
        ad.line([(0, 815), (1023, 815)], fill=gold_hi, width=6)
        ad.line([(0, 995), (1023, 995)], fill=gold, width=10)
        for cx in range(95, 960, 145):
            cy = 905
            ad.ellipse([cx - 38, cy - 38, cx + 38, cy + 38], outline=gold_hi, width=6)
            ad.ellipse([cx - 14, cy - 14, cx + 14, cy + 14], fill=gold_hi)
    # Viền cổ mảnh, viền tà dọc hai bên & nẹp cài nút chéo về phía trái người nhìn
    ad.rectangle([0, 0, 1023, 16], fill=gold)
    ad.rectangle([0, 1006, 1023, 1023], fill=gold_hi)
    for vx in (260, 764):
        ad.line([(vx, 220), (vx, 1012)], fill=gold, width=6)
    ad.line([(512, 16), (398, 178), (398, 330)], fill=ink, width=14)
    ad.line([(512, 16), (398, 178), (398, 330)], fill=gold_hi, width=8)
    for kx, ky in ((472, 74), (434, 130), (398, 194)):
        ad.ellipse([kx - 14, ky - 9, kx + 14, ky + 9], fill=gold_hi, outline=ink, width=3)

    # Q2: Áo choàng xanh lam lụa Flow thuần xanh lam (không viền vàng dày ở cổ/gấu)
    if sh_im is not None:
        blue_sw = sh_im.crop((934, 270, 1130, 418)).resize((512, 1024), Image.Resampling.LANCZOS)
        at.paste(blue_sw, (1024, 0))
        at.paste(blue_sw.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (1536, 0))
    else:
        ad.rectangle([1024, 0, 2047, 1023], fill=hex_to_rgb255(PAL["lam"]) + (255,))
        for sx in range(1060, 2047, 96):
            ad.line([(sx, 24), (sx, 1000)], fill=(48, 92, 178, 255), width=6)
    ad.rectangle([1024, 1008, 2047, 1023], fill=(38, 68, 132, 255))

    # Q3: Rèm phòng thử sọc hồng-kem mềm (bottom-left: x 0..1023, y 1024..2047)
    if sh_im is not None:
        curt_sw = sh_im.crop((1154, 264, 1370, 444)).resize((512, 1024), Image.Resampling.LANCZOS)
        at.paste(curt_sw, (0, 1024))
        at.paste(curt_sw, (512, 1024))
    else:
        ad.rectangle([0, 1024, 1023, 2047], fill=hex_to_rgb255(PAL["hong"]) + (255,))
        for sx in range(0, 1024, 128):
            ad.rectangle([sx, 1024, sx + 56, 2047], fill=cream)
            ad.rectangle([sx + 56, 1024, sx + 64, 2047], fill=gold)
            ad.rectangle([sx + 116, 1024, sx + 128, 2047], fill=(214, 118, 140, 255))

    # Q4: Bảng số đo may mặc (ưu tiên dùng bản Flow nếu có) + thước dây + mặt kính gương soi
    if os.path.isfile(flow_chart):
        ch_im = Image.open(flow_chart).convert("RGBA").resize((1000, 600), Image.Resampling.LANCZOS)
        at.paste(ch_im, (1036, 1036))
    else:
        ad.rectangle([1024, 1024, 2047, 1848], fill=cream)
        ad.rectangle([1048, 1048, 2023, 1836], outline=hex_to_rgb255(PAL["go_toi"]) + (255,), width=14)
        f_hdr = _load_font(62)
        f_sub = _load_font(40)
        ad.text((1140, 1095), "BẢNG SỐ ĐO MAY", font=f_hdr, fill=ink)
        ad.line([(1110, 1182), (1950, 1182)], fill=hex_to_rgb255(PAL["dong"]) + (255,), width=6)
        lines = [
            "• Áo dài truyền thống",
            "• Áo choàng lụa thêu",
            "• Đo vai · eo · tà áo",
            "• Nhận may lấy ngay",
        ]
        for idx, ln in enumerate(lines):
            ad.text((1120, 1222 + idx * 88), ln, font=f_sub, fill=hex_to_rgb255(PAL["go_toi"]) + (255,))
    ad.rectangle([1080, 1655, 1980, 1755], fill=gold_hi, outline=ink, width=4)
    for tx in range(1100, 1970, 28):
        hh = 48 if ((tx - 1100) // 28) % 5 == 0 else 26
        ad.line([(tx, 1655), (tx, 1655 + hh)], fill=ink, width=3)

    # Dải mặt gương soi kính xanh bạc + vệt loáng chéo (v 0.012..0.090)
    ad.rectangle([1040, 1860, 2032, 2032], fill=(208, 224, 232, 255))
    for i_g in range(172):
        shade = int(202 + (i_g / 172.0) * 28)
        ad.line([(1040, 1860 + i_g), (2032, 1860 + i_g)], fill=(shade, min(255, shade + 14), min(255, shade + 22), 255))
    ad.polygon([(1180, 2032), (1340, 2032), (1680, 1860), (1520, 1860)], fill=(242, 249, 252, 255))
    ad.polygon([(1400, 2032), (1465, 2032), (1805, 1860), (1740, 1860)], fill=(238, 246, 250, 255))

    at.save(atlas_path)
    return sign_path, atlas_path


# ------------------------------------------------------------------ Vật liệu (≤ 4 vỏ, ≤ 6 nội thất)
def _mat_vcol(name, roughness=0.82, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if metallic == 0.0 and "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.08
    attr = nt.nodes.new("ShaderNodeAttribute")
    attr.attribute_name = "Col"
    nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
    return m


def _mat_tex(name, img_path, roughness=0.76, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if metallic == 0.0 and "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.08
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(img_path, check_existing=True)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return m


def _mat_glass(name="mat_ext_glass"):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = hex_to_linear(PAL["kinh"])
    bsdf.inputs["Roughness"].default_value = 0.14
    bsdf.inputs["Alpha"].default_value = 0.42
    m.blend_method = "BLEND" if hasattr(m, "blend_method") else "HASHED"
    return m


def _mat_mirror(name="mat_int_mirror"):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.76, 0.88, 0.94, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.25
    bsdf.inputs["Roughness"].default_value = 0.08
    return m


# ------------------------------------------------------------------ Mesh Builder (bmesh + Color Attribute sRGB + UV)
class MeshBuilder:
    """Xây dựng mesh sạch có Color Attribute 'Col' (sRGB BYTE_COLOR), UVMap và đa vật liệu."""

    def __init__(self, name, materials):
        self.name = name
        self.materials = list(materials)
        self.bm = bmesh.new()
        self.col_layer = self.bm.loops.layers.color.new("Col")
        self.uv_layer = self.bm.loops.layers.uv.new("UVMap")

    def _paint_faces(self, faces, hex_col, mat_idx=0, mul=1.0, uv_rect=None):
        rgba = hex_to_srgb(hex_col, mul=mul)
        for f in faces:
            f.material_index = mat_idx
            for i, loop in enumerate(f.loops):
                loop[self.col_layer] = rgba
                if uv_rect is not None:
                    u0, v0, u1, v1 = uv_rect
                    coords = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
                    loop[self.uv_layer].uv = coords[i % 4]

    def add_box(self, cx, cy, cz, sx, sy, sz, hex_col, mat_idx=0, rot=(0.0, 0.0, 0.0), mul=1.0, uv_rect=None):
        mat = (
            Matrix.Translation((cx, cy, cz))
            @ Matrix.Rotation(rot[2], 4, "Z")
            @ Matrix.Rotation(rot[1], 4, "Y")
            @ Matrix.Rotation(rot[0], 4, "X")
            @ Matrix.Diagonal((sx, sy, sz, 1.0))
        )
        res = bmesh.ops.create_cube(self.bm, size=1.0, matrix=mat)
        verts = set(res["verts"])
        faces = [f for f in self.bm.faces if all(v in verts for v in f.verts)]
        self._paint_faces(faces, hex_col, mat_idx, mul=mul, uv_rect=uv_rect)
        return faces

    def add_quad(self, p0, p1, p2, p3, hex_col, mat_idx=0, mul=1.0, uv_rect=(0.0, 0.0, 1.0, 1.0)):
        vs = [self.bm.verts.new(p) for p in (p0, p1, p2, p3)]
        f = self.bm.faces.new(vs)
        self._paint_faces([f], hex_col, mat_idx, mul=mul, uv_rect=uv_rect)
        return f

    def add_cyl(self, cx, cy, cz, r1, r2, h, segs, hex_col, mat_idx=0, rot=(0.0, 0.0, 0.0), mul=1.0, uv_rect=None):
        mat = (
            Matrix.Translation((cx, cy, cz))
            @ Matrix.Rotation(rot[2], 4, "Z")
            @ Matrix.Rotation(rot[1], 4, "Y")
            @ Matrix.Rotation(rot[0], 4, "X")
        )
        res = bmesh.ops.create_cone(
            self.bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=h, matrix=mat
        )
        verts = set(res["verts"])
        faces = [f for f in self.bm.faces if all(v in verts for v in f.verts)]
        self._paint_faces(faces, hex_col, mat_idx, mul=mul, uv_rect=uv_rect)
        if segs >= 8:
            for f in faces:
                if len(f.verts) == 4:
                    f.smooth = True
        return faces

    def add_sphere(self, cx, cy, cz, rx, ry, rz, segs, rings, hex_col, mat_idx=0, rot=(0.0, 0.0, 0.0), mul=1.0):
        mat = (
            Matrix.Translation((cx, cy, cz))
            @ Matrix.Rotation(rot[2], 4, "Z")
            @ Matrix.Rotation(rot[1], 4, "Y")
            @ Matrix.Rotation(rot[0], 4, "X")
            @ Matrix.Diagonal((rx, ry, rz, 1.0))
        )
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=segs, v_segments=rings, radius=1.0, matrix=mat)
        verts = set(res["verts"])
        faces = [f for f in self.bm.faces if all(v in verts for v in f.verts)]
        self._paint_faces(faces, hex_col, mat_idx, mul=mul)
        if segs >= 8:
            for f in faces:
                f.smooth = True
        return faces

    def add_prism_roof(self, x0, x1, y0, y1, z_base, z_peak, hex_col, mat_idx=0):
        """Khối lăng trụ tam giác cho phần tường hồi tam giác dưới mái dốc."""
        ym = (y0 + y1) / 2.0
        v00 = self.bm.verts.new((x0, y0, z_base))
        v01 = self.bm.verts.new((x0, y1, z_base))
        v0p = self.bm.verts.new((x0, ym, z_peak))
        v10 = self.bm.verts.new((x1, y0, z_base))
        v11 = self.bm.verts.new((x1, y1, z_base))
        v1p = self.bm.verts.new((x1, ym, z_peak))
        faces = [
            self.bm.faces.new((v00, v01, v0p)),
            self.bm.faces.new((v11, v10, v1p)),
            self.bm.faces.new((v00, v10, v11, v01)),
            self.bm.faces.new((v00, v0p, v1p, v10)),
            self.bm.faces.new((v0p, v01, v11, v1p)),
        ]
        self._paint_faces(faces, hex_col, mat_idx)
        return faces

    def add_skirt_lathe(
        self, cx, cy, z_bot, profile, segs, hex_col, mat_idx=0, uv_rect=None,
        open_front=False, pleat_amp=0.0, pleat_freq=8, rot_z=0.0, split_sides=False
    ):
        """Tạo khối xoay hữu cơ (váy áo dài / áo choàng xếp nếp) theo danh sách (z_rel, rx, ry)."""
        rings = []
        ang_start = 0.26 if open_front else math.pi
        ang_span = (2.0 * math.pi - 0.52) if open_front else 2.0 * math.pi
        steps = segs + (1 if open_front else 0)
        cz_r, sz_r = math.cos(rot_z), math.sin(rot_z)
        for r_idx, (z_rel, rx, ry) in enumerate(profile):
            ring = []
            # Nếp nhún tăng dần về phía gấu (r_idx=0 là gấu dưới)
            p_fade = max(0.0, 1.0 - r_idx / max(1, len(profile) - 2))
            for i in range(steps):
                t = i / (steps - 1 if open_front else segs)
                a = ang_start + t * ang_span - math.pi / 2.0
                wave = 1.0 + pleat_amp * p_fade * math.sin(a * pleat_freq)
                # Tạo khe xẻ tà hai bên hông (góc ~0 và ~pi) cho áo dài ở phần thấp
                slit_in = 0.0
                if split_sides and z_rel < 0.48:
                    side_prox = max(0.0, abs(math.cos(a)) - 0.85) / 0.15
                    slit_in = 0.014 * side_prox * (1.0 - z_rel / 0.48)
                lx = math.cos(a) * (rx * wave - slit_in)
                ly = math.sin(a) * (ry * wave)
                wx = cx + lx * cz_r - ly * sz_r
                wy = cy + lx * sz_r + ly * cz_r
                ring.append(self.bm.verts.new((wx, wy, z_bot + z_rel)))
            rings.append(ring)
        faces = []
        rgba = hex_to_srgb(hex_col)
        n_r = len(rings)
        for ri in range(n_r - 1):
            r0, r1 = rings[ri], rings[ri + 1]
            v_lo = ri / max(1, n_r - 1)
            v_hi = (ri + 1) / max(1, n_r - 1)
            max_j = steps - 1 if open_front else segs
            for j in range(max_j):
                jn = j + 1 if open_front else (j + 1) % segs
                f = self.bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))
                f.material_index = mat_idx
                f.smooth = True
                u_lo = j / max(1, max_j)
                u_hi = (j + 1) / max(1, max_j)
                if uv_rect is not None:
                    ru0, rv0, ru1, rv1 = uv_rect
                    uvs = [
                        (ru0 + u_lo * (ru1 - ru0), rv0 + v_lo * (rv1 - rv0)),
                        (ru0 + u_hi * (ru1 - ru0), rv0 + v_lo * (rv1 - rv0)),
                        (ru0 + u_hi * (ru1 - ru0), rv0 + v_hi * (rv1 - rv0)),
                        (ru0 + u_lo * (ru1 - ru0), rv0 + v_hi * (rv1 - rv0)),
                    ]
                else:
                    uvs = [(u_lo, v_lo), (u_hi, v_lo), (u_hi, v_hi), (u_lo, v_hi)]
                for li, loop in enumerate(f.loops):
                    loop[self.col_layer] = rgba
                    loop[self.uv_layer].uv = uvs[li]
                faces.append(f)
        if not open_front and len(rings[0]) >= 3:
            f_bot = self.bm.faces.new(list(reversed(rings[0])))
            f_top = self.bm.faces.new(rings[-1])
            self._paint_faces([f_bot, f_top], hex_col, mat_idx)
            faces.extend([f_bot, f_top])
        return faces

    def build_object(self, collection=None):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.materials:
            me.materials.append(m)
        me.validate(verbose=False)
        obj = bpy.data.objects.new(self.name, me)
        col = collection or bpy.context.scene.collection
        col.objects.link(obj)
        return obj


# ------------------------------------------------------------------ Các khối chi tiết tái sử dụng (giữ DRY)
def build_louver_shutter(mb, cx, cy, cz, w, h, rot_z=0.0, mat_idx=0, slat_count=9):
    """Cánh cửa chớp xanh #3f8a73 có khung + tấm hậu + các nan nghiêng dày dặn."""
    t = 0.042
    fw = 0.048
    c, s = math.cos(rot_z), math.sin(rot_z)

    def place(lx, ly, lz, sx, sy, sz, rx=0.0, mul=1.0):
        wx = cx + lx * c - ly * s
        wy = cy + lx * s + ly * c
        mb.add_box(wx, wy, cz + lz, sx, sy, sz, PAL["cua_chop"], mat_idx=mat_idx, rot=(rx, 0.0, rot_z), mul=mul)

    place(0, 0.005, 0, w - fw * 1.5, 0.012, h - fw * 1.5, mul=0.78)
    place(-w / 2 + fw / 2, 0, 0, fw, t, h, mul=0.96)
    place(w / 2 - fw / 2, 0, 0, fw, t, h, mul=0.96)
    place(0, 0, h / 2 - fw / 2, w - fw * 2, t, fw, mul=0.96)
    place(0, 0, -h / 2 + fw / 2, w - fw * 2, t, fw, mul=0.96)
    span_h = h - fw * 2.2
    for i in range(slat_count):
        lz = -span_h / 2 + (i + 0.5) * span_h / slat_count
        place(0, -0.005, lz, w - fw * 1.9, t * 0.85, 0.028, rx=0.45, mul=1.08)


def build_window_unit(mb, cx, cy, cz, w, h, rot_z=0.0, vcol_idx=0, glass_idx=2, open_shutters=True):
    """Cửa sổ 6 ô kính + khung gỗ + bệ gỗ + 2 cánh cửa chớp xanh mở hai bên."""
    c, s = math.cos(rot_z), math.sin(rot_z)

    def pt(lx, ly, lz):
        return (cx + lx * c - ly * s, cy + lx * s + ly * c, cz + lz)

    px, py, pz = pt(0, -0.05, -h / 2 - 0.03)
    mb.add_box(px, py, pz, w + 0.14, 0.14, 0.06, PAL["go"], mat_idx=vcol_idx, rot=(0, 0, rot_z))
    for lx, sx, lz, sz in (
        (-w / 2 + 0.035, 0.07, 0, h),
        (w / 2 - 0.035, 0.07, 0, h),
        (0, w, h / 2 - 0.035, 0.07),
        (0, w, -h / 2 + 0.035, 0.07),
        (0, 0.035, 0, h - 0.10),
        (0, w - 0.10, 0.25, 0.035),
        (0, w - 0.10, -0.25, 0.035),
    ):
        wx, wy, wz = pt(lx, -0.02, lz)
        mb.add_box(wx, wy, wz, sx, 0.07, sz, PAL["cua_chop"], mat_idx=vcol_idx, rot=(0, 0, rot_z), mul=0.92)
    gx, gy, gz = pt(0, 0.0, 0)
    mb.add_box(gx, gy, gz, w - 0.10, 0.02, h - 0.10, PAL["kinh"], mat_idx=glass_idx, rot=(0, 0, rot_z))

    if open_shutters:
        sw = w * 0.48
        sx_l, sy_l, sz_l = pt(-w / 2 - sw / 2 - 0.02, -0.055, 0)
        build_louver_shutter(mb, sx_l, sy_l, sz_l, sw, h - 0.04, rot_z=rot_z + 0.08, mat_idx=vcol_idx)
        sx_r, sy_r, sz_r = pt(w / 2 + sw / 2 + 0.02, -0.055, 0)
        build_louver_shutter(mb, sx_r, sy_r, sz_r, sw, h - 0.04, rot_z=rot_z - 0.08, mat_idx=vcol_idx)


def build_fabric_rolls_stack(mb, cx, cy, cz, colors, cols=4, rows=2, r=0.06, length=0.42, mat_idx=0, axis="y", segs=10, with_core=True, step_mul=2.02):
    """Xếp hàng cuộn vải tròn nhiều màu lên kệ/tủ (có vòng xoắn & lõi kem ở hai đầu)."""
    rot = (math.pi / 2, 0, 0) if axis == "y" else (0, math.pi / 2, 0)
    idx = 0
    for row in range(rows):
        count = max(1, cols - row)
        step = r * step_mul
        start = -((count - 1) * step) / 2.0
        for col in range(count):
            hex_c = colors[idx % len(colors)]
            idx += 1
            off = start + col * step
            px = cx + (off if axis == "y" else 0.0)
            py = cy + (0.0 if axis == "y" else off)
            pz = cz + r + row * (r * 1.72)
            mb.add_cyl(px, py, pz, r, r, length, segs, hex_c, mat_idx=mat_idx, rot=rot)
            if with_core:
                if segs >= 10:
                    mb.add_cyl(px, py, pz, r * 0.62, r * 0.62, length + 0.006, segs, hex_c, mat_idx=mat_idx, rot=rot, mul=0.72)
                    mb.add_cyl(px, py, pz, r * 0.50, r * 0.50, length + 0.010, segs, hex_c, mat_idx=mat_idx, rot=rot, mul=1.04)
                mb.add_cyl(px, py, pz, r * 0.28, r * 0.28, length + 0.014, 6 if segs < 10 else 8, PAL["kem"], mat_idx=mat_idx, rot=rot)


def build_folded_fabric_stack(mb, cx, cy, cz, colors, w=0.28, d=0.38, h_each=0.052, mat_idx=0, rot_z=0.0):
    """Xếp chồng sấp vải gấp vuông vức bo tròn nhẹ cho kệ vải."""
    for i, hex_c in enumerate(colors):
        off = ((i % 2) - 0.5) * 0.012
        mb.add_box(
            cx + off, cy, cz + (i + 0.5) * h_each,
            w - i * 0.008, d - i * 0.006, h_each * 0.90,
            hex_c, mat_idx=mat_idx, rot=(0, 0, rot_z + (0.03 if i % 2 else -0.02))
        )


def build_tripod_stand(mb, cx, cy, z, rot_z=0.0, vcol_idx=0, leg_reach=0.215):
    """Chân đế gỗ 3 chạc uốn cong chữ S cổ điển + trụ đứng."""
    rgba = hex_to_srgb(PAL["go_toi"])
    s_k = leg_reach / 0.23
    stations = (
        (0.02 * s_k, 0.145, 0.020, 0.017),
        (0.08 * s_k, 0.132, 0.019, 0.016),
        (0.14 * s_k, 0.090, 0.018, 0.016),
        (0.19 * s_k, 0.036, 0.018, 0.015),
        (0.23 * s_k, 0.014, 0.020, 0.014),
    )
    for k in range(3):
        a = rot_z + k * (2 * math.pi / 3)
        ca, sa = math.cos(a), math.sin(a)
        px_v, py_v = -sa, ca
        rings = []
        for r_d, z_h, hw, hh in stations:
            bx, by, bz = cx + ca * r_d, cy + sa * r_d, z + z_h
            ring = [
                mb.bm.verts.new((bx - px_v * hw, by - py_v * hw, bz - hh)),
                mb.bm.verts.new((bx + px_v * hw, by + py_v * hw, bz - hh)),
                mb.bm.verts.new((bx + px_v * hw, by + py_v * hw, bz + hh)),
                mb.bm.verts.new((bx - px_v * hw, by - py_v * hw, bz + hh)),
            ]
            rings.append(ring)
        faces = []
        for i in range(len(rings) - 1):
            r0, r1 = rings[i], rings[i + 1]
            for j in range(4):
                jn = (j + 1) % 4
                faces.append(mb.bm.faces.new((r0[j], r0[jn], r1[jn], r1[j])))
        faces.append(mb.bm.faces.new(list(reversed(rings[0]))))
        faces.append(mb.bm.faces.new(rings[-1]))
        for f in faces:
            f.material_index = vcol_idx
            for loop in f.loops:
                loop[mb.col_layer] = rgba
    mb.add_cyl(cx, cy, z + 0.145, 0.042, 0.038, 0.09, 10, PAL["go_toi"], mat_idx=vcol_idx)
    mb.add_cyl(cx, cy, z + 0.36, 0.024, 0.032, 0.64, 10, PAL["go"], mat_idx=vcol_idx)


def build_mannequin_aodai(
    mb, cx, cy, z0, vcol_idx=0, metal_idx=0, tex_idx=0, with_pedestal=False, rot_z=0.0, uv_aodai=None, segs=22
):
    """Ma-nơ-canh mặc Áo Dài đỏ hoạ tiết vàng, vai rủ mềm & xẻ tà hai bên lộ quần lụa kem."""
    z = z0
    if with_pedestal:
        mb.add_box(cx, cy, z + 0.05, 0.56, 0.56, 0.10, PAL["go"], mat_idx=vcol_idx)
        mb.add_box(cx, cy, z + 0.11, 0.48, 0.48, 0.02, PAL["go_toi"], mat_idx=vcol_idx)
        z += 0.12
    build_tripod_stand(mb, cx, cy, z, rot_z=rot_z + math.pi / 6.0, vcol_idx=vcol_idx, leg_reach=0.205)
    # Quần ống suông màu kem gọn dưới tà xẻ
    for side in (-0.078, 0.078):
        mb.add_cyl(
            cx + side * math.cos(rot_z), cy + side * math.sin(rot_z),
            z + 0.30, 0.072, 0.066, 0.48, 12, PAL["kem"], mat_idx=vcol_idx
        )
    # Tà áo dài đỏ thon eo, ngực hơi đầy phía trước (-Y), vai xuôi đầy đặn chuẩn ortho
    prof = [
        (0.24, 0.216, 0.186),
        (0.41, 0.194, 0.168),
        (0.56, 0.162, 0.148),
        (0.71, 0.132, 0.132),
        (0.86, 0.192, 0.164),
        (0.99, 0.198, 0.148),
        (1.06, 0.162, 0.120),
        (1.09, 0.104, 0.086),
    ]
    mb.add_skirt_lathe(
        cx, cy, z, prof, segs, PAL["do"],
        mat_idx=tex_idx if uv_aodai else vcol_idx,
        uv_rect=uv_aodai, pleat_amp=0.024, pleat_freq=6, rot_z=rot_z, split_sides=True
    )
    # Cổ áo dài truyền thống màu đỏ viền mảnh + cổ kem & núm gỗ nâu ấm
    mb.add_cyl(cx, cy, z + 1.112, 0.066, 0.072, 0.058, 12, PAL["do"], mat_idx=vcol_idx, mul=0.88)
    mb.add_cyl(cx, cy, z + 1.142, 0.068, 0.068, 0.010, 12, PAL["dong"], mat_idx=metal_idx)
    mb.add_cyl(cx, cy, z + 1.168, 0.038, 0.044, 0.054, 10, PAL["kem"], mat_idx=vcol_idx)
    mb.add_sphere(cx, cy, z + 1.225, 0.036, 0.036, 0.050, 10, 6, PAL["go"], mat_idx=vcol_idx, mul=0.92)
    # Vai tròn mượt & hai tay áo dài khép gọn khớp ortho
    c_r, s_r = math.cos(rot_z), math.sin(rot_z)
    for side in (-1, 1):
        sx = cx + side * 0.178 * c_r
        sy = cy + side * 0.178 * s_r
        mb.add_sphere(sx, sy, z + 0.995, 0.066, 0.066, 0.066, 10, 6, PAL["do"], mat_idx=vcol_idx, mul=0.90)
        ax = cx + side * 0.222 * c_r
        ay = cy + side * 0.222 * s_r
        mb.add_cyl(ax, ay, z + 0.805, 0.068, 0.054, 0.37, 10, PAL["do"], mat_idx=vcol_idx, rot=(0, -side * 0.20, rot_z), mul=0.90)
    if not uv_aodai:
        mb.add_cyl(cx, cy, z + 0.26, 0.198, 0.194, 0.035, segs, PAL["vang"], mat_idx=vcol_idx)


def build_mannequin_aochoang(
    mb, cx, cy, z0, vcol_idx=0, metal_idx=0, tex_idx=0, with_pedestal=False, rot_z=0.0, uv_cloak=None, segs=26
):
    """Ma-nơ-canh mặc Áo Choàng xanh lam có cổ đứng, vai rủ mềm & 2 khuy đồng."""
    z = z0
    if with_pedestal:
        mb.add_box(cx, cy, z + 0.05, 0.56, 0.56, 0.10, PAL["go"], mat_idx=vcol_idx)
        mb.add_box(cx, cy, z + 0.11, 0.48, 0.48, 0.02, PAL["go_toi"], mat_idx=vcol_idx)
        z += 0.12
    build_tripod_stand(mb, cx, cy, z, rot_z=rot_z, vcol_idx=vcol_idx, leg_reach=0.222)
    # Thân áo trong kem gọn gàng, gấu không lòi dài hơn áo choàng
    c_r, s_r = math.cos(rot_z), math.sin(rot_z)
    mb.add_cyl(cx + 0.025 * s_r, cy - 0.025 * c_r, z + 0.63, 0.124, 0.084, 0.72, 14, PAL["kem"], mat_idx=vcol_idx)
    # Áo choàng xanh lam xoè rộng ngang, vai tròn đầy & cổ đứng
    prof = [
        (0.25, 0.365, 0.212),
        (0.45, 0.328, 0.194),
        (0.65, 0.292, 0.174),
        (0.84, 0.258, 0.154),
        (0.96, 0.246, 0.134),
        (1.02, 0.195, 0.108),
        (1.06, 0.112, 0.078),
    ]
    mb.add_skirt_lathe(
        cx, cy, z, prof, segs, PAL["lam"],
        mat_idx=tex_idx if uv_cloak else vcol_idx,
        uv_rect=uv_cloak, open_front=True, pleat_amp=0.022, pleat_freq=8, rot_z=rot_z
    )
    # Cổ đứng áo choàng xanh lam (hở nhẹ phía trước)
    mb.add_skirt_lathe(
        cx, cy, z + 1.06, [(0.0, 0.080, 0.068), (0.048, 0.076, 0.064)], 18, PAL["lam"],
        mat_idx=tex_idx if uv_cloak else vcol_idx, uv_rect=uv_cloak, open_front=True, rot_z=rot_z
    )
    # Hai khuy đồng cài cổ áo choàng (thanh đồng ngang + 2 nút tròn hai đầu)
    for kz in (0.98, 0.89):
        bx = cx + 0.122 * s_r
        by = cy - 0.122 * c_r
        mb.add_box(bx, by, z + kz, 0.104, 0.018, 0.018, PAL["dong"], mat_idx=metal_idx, rot=(0, 0, rot_z))
        for sx in (-0.048, 0.048):
            mb.add_sphere(bx + sx * c_r, by + sx * s_r, z + kz, 0.018, 0.015, 0.018, 8, 6, PAL["vang"], mat_idx=metal_idx)
    mb.add_cyl(cx, cy, z + 1.12, 0.042, 0.048, 0.08, 10, PAL["kem"], mat_idx=vcol_idx)
    mb.add_sphere(cx, cy, z + 1.195, 0.032, 0.032, 0.044, 10, 6, PAL["go"], mat_idx=vcol_idx, mul=0.92)


def build_sewing_machine(mb, cx, cy, cz, vcol_idx=0, metal_idx=0, rot_z=0.0, scale=1.0):
    """Máy khâu cổ điển cổ cong mềm mại màu sắt #3a3344 + chi tiết đồng #c9a24a + ống chỉ."""
    c, s = math.cos(rot_z), math.sin(rot_z)

    def pt(lx, ly, lz):
        lx, ly, lz = lx * scale, ly * scale, lz * scale
        return (cx + lx * c - ly * s, cy + lx * s + ly * c, cz + lz)

    # Đế gỗ bo tầng + bàn máy sắt đen
    bx, by, bz = pt(0, 0, 0.018)
    mb.add_box(bx, by, bz, 0.45 * scale, 0.22 * scale, 0.036 * scale, PAL["go"], mat_idx=vcol_idx, rot=(0, 0, rot_z))
    px, py, pz = pt(0, 0, 0.048)
    mb.add_box(px, py, pz, 0.39 * scale, 0.165 * scale, 0.026 * scale, PAL["sat"], mat_idx=metal_idx, rot=(0, 0, rot_z))
    # Thân cổ cong cổ điển nối liền chân trụ phải lên đầu kim trái
    px, py, pz = pt(0.118, 0, 0.145)
    mb.add_cyl(px, py, pz, 0.056 * scale, 0.044 * scale, 0.18 * scale, 12, PAL["sat"], mat_idx=metal_idx)
    for seg_i, (sx, sz, r_arm, ry_t) in enumerate((
        (0.085, 0.225, 0.038, 0.35),
        (0.015, 0.240, 0.034, 0.08),
        (-0.065, 0.236, 0.030, -0.10),
        (-0.125, 0.215, 0.028, -0.25),
    )):
        px, py, pz = pt(sx, 0, sz)
        mb.add_cyl(px, py, pz, r_arm * scale, r_arm * 0.92 * scale, 0.095 * scale, 10, PAL["sat"], mat_idx=metal_idx, rot=(0, math.pi / 2 + ry_t, rot_z))
    # Đầu máy đứng bên trái + kim đồng + bàn lừa bạc
    px, py, pz = pt(-0.132, 0, 0.155)
    mb.add_cyl(px, py, pz, 0.028 * scale, 0.032 * scale, 0.135 * scale, 10, PAL["sat"], mat_idx=metal_idx)
    px, py, pz = pt(-0.132, 0, 0.082)
    mb.add_cyl(px, py, pz, 0.007 * scale, 0.003 * scale, 0.048 * scale, 6, PAL["dong"], mat_idx=metal_idx)
    px, py, pz = pt(-0.132, 0, 0.062)
    mb.add_box(px, py, pz, 0.055 * scale, 0.065 * scale, 0.006 * scale, PAL["trang"], mat_idx=metal_idx, rot=(0, 0, rot_z))
    # Bánh đà tròn + trục đồng + ống chỉ trên thân
    px, py, pz = pt(0.190, 0, 0.205)
    mb.add_cyl(px, py, pz, 0.088 * scale, 0.088 * scale, 0.024 * scale, 16, PAL["sat"], mat_idx=metal_idx, rot=(0, math.pi / 2, rot_z))
    px, py, pz = pt(0.204, 0, 0.205)
    mb.add_cyl(px, py, pz, 0.036 * scale, 0.036 * scale, 0.022 * scale, 10, PAL["dong"], mat_idx=metal_idx, rot=(0, math.pi / 2, rot_z))
    px, py, pz = pt(0.055, 0, 0.278)
    mb.add_cyl(px, py, pz, 0.019 * scale, 0.019 * scale, 0.048 * scale, 8, PAL["do"], mat_idx=vcol_idx)


def build_potted_plant(mb, cx, cy, z0, pot_col, scale=1.0, vcol_idx=0, tall=True):
    """Chậu cây lá xanh sum suê hai tầng đặt ban công."""
    r = 0.15 * scale
    h = (0.34 if tall else 0.24) * scale
    mb.add_cyl(cx, cy, z0 + h / 2, r * 0.72, r, h, 10, pot_col, mat_idx=vcol_idx)
    mb.add_cyl(cx, cy, z0 + h - 0.015, r * 1.04, r * 1.04, 0.035, 10, pot_col, mat_idx=vcol_idx, mul=0.88)
    mb.add_cyl(cx, cy, z0 + h - 0.01, r * 0.90, r * 0.90, 0.02, 10, PAL["go_toi"], mat_idx=vcol_idx)
    # Tán lá xum xuê nhiều tầng
    mb.add_sphere(cx, cy, z0 + h + 0.16 * scale, 0.19 * scale, 0.19 * scale, 0.16 * scale, 10, 6, PAL["luc"], mat_idx=vcol_idx, mul=0.95)
    n_leaves = 9 if tall else 7
    for k in range(n_leaves):
        a = k * (2 * math.pi / n_leaves) + 0.25
        outer = (k % 2 == 1)
        rad = (0.18 if outer else 0.10) * scale
        lx = cx + math.cos(a) * rad
        ly = cy + math.sin(a) * rad
        lh = (0.38 if tall else 0.24) * scale
        lz = z0 + h + (0.20 if outer else 0.30) * scale
        tilt = 0.58 if outer else 0.28
        mb.add_sphere(
            lx, ly, lz,
            0.095 * scale, 0.032 * scale, lh * 0.52,
            6, 4, PAL["luc"], mat_idx=vcol_idx, rot=(tilt, 0.0, a + math.pi / 2), mul=0.92 + (k % 3) * 0.08
        )


# ------------------------------------------------------------------ 1. VỎ NHÀ NGOÀI (05-ngoai.glb)
def build_exterior(sign_path, atlas_path):
    """Dựng 05-ngoai.glb (≤ 4 vật liệu, ≤ 15.000 tam giác)."""
    m_vcol = _mat_vcol("mat_ext_vcol", roughness=0.76)
    m_sign = _mat_tex("mat_ext_sign", sign_path, roughness=0.62)
    m_glass = _mat_glass("mat_ext_glass")
    m_metal = _mat_vcol("mat_ext_metal", roughness=0.34, metallic=0.72)
    mats = [m_vcol, m_sign, m_glass, m_metal]
    VC, SG, GL, MT = 0, 1, 2, 3

    mb = MeshBuilder("05-ngoai", mats)

    # 1. Nền vỉa hè lát sáng & sàn gỗ trong tiệm
    mb.add_box(0.0, 0.0, 0.04, 6.72, 8.46, 0.08, PAL["kem"], mat_idx=VC, mul=0.96)
    mb.add_box(0.0, 0.40, SLAB_Z / 2, HOUSE_W - 0.10, HOUSE_D - 0.10, SLAB_Z, PAL["go"], mat_idx=VC)

    # 2. Tường tầng 1 & 2 (kem ấm #efe3c8 giống concept) + Chân tường 0,55 m
    wt = 0.24
    mb.add_box(0.0, Y_BACK - wt / 2, 3.40, HOUSE_W, wt, 6.80, PAL["kem"], mat_idx=VC)
    mb.add_box(0.0, Y_BACK + 0.01, PLINTH_H / 2, HOUSE_W + 0.04, 0.06, PLINTH_H, PAL["go_toi"], mat_idx=VC)
    for sx in (-HOUSE_W / 2 + wt / 2, HOUSE_W / 2 - wt / 2):
        mb.add_box(sx, (Y_FRONT + Y_BACK) / 2, 3.40, wt, HOUSE_D, 6.80, PAL["kem"], mat_idx=VC)
        mb.add_box(sx + (0.13 if sx > 0 else -0.13), (Y_FRONT + Y_BACK) / 2, PLINTH_H / 2, 0.06, HOUSE_D + 0.04, PLINTH_H, PAL["go_toi"], mat_idx=VC)

    # Mặt tiền tầng 1: mở rộng 4,40 m + cửa chớp xanh xếp gọn hai bên
    wing_w = (HOUSE_W - 4.40) / 2.0
    for side in (-1, 1):
        wx = side * (HOUSE_W / 2 - wing_w / 2)
        mb.add_box(wx, Y_FRONT + wt / 2, 1.70, wing_w, wt, 3.40, PAL["kem"], mat_idx=VC)
        mb.add_box(wx, Y_FRONT - 0.01, PLINTH_H / 2, wing_w + 0.02, wt + 0.04, PLINTH_H, PAL["go_toi"], mat_idx=VC)
    mb.add_box(0.0, Y_FRONT + wt / 2, 3.12, 4.40, wt, 0.56, PAL["kem"], mat_idx=VC)
    for side in (-1, 1):
        for leaf in range(2):
            lx = side * (2.06 - leaf * 0.10)
            ly = Y_FRONT + 0.16 + leaf * 0.24
            build_louver_shutter(mb, lx, ly, SLAB_Z + 1.38, 0.42, 2.74, rot_z=math.pi / 2 + side * 0.08, mat_idx=VC, slat_count=9)

    # Tường mặt tiền tầng 2: kem ấm #efe3c8 giống concept giữa các cột gỗ
    mb.add_box(0.0, Y_FRONT + wt / 2, 5.175, HOUSE_W - 0.44, wt, 3.25, PAL["kem"], mat_idx=VC)
    mb.add_box(0.0, Y_FRONT - 0.02, 6.72, HOUSE_W + 0.10, 0.20, 0.18, PAL["go_toi"], mat_idx=VC)

    # Cột gỗ góc nhà (#a8744a) + chân & đầu cột (#6e4a30)
    for cx in (-HOUSE_W / 2 + 0.12, HOUSE_W / 2 - 0.12):
        for cy in (Y_FRONT + 0.12, Y_BACK - 0.12):
            mb.add_box(cx, cy, 3.40, 0.30, 0.30, 6.80, PAL["go"], mat_idx=VC)
            mb.add_box(cx, cy, PLINTH_H / 2, 0.34, 0.34, PLINTH_H, PAL["go_toi"], mat_idx=VC)
            mb.add_box(cx, cy, 6.72, 0.34, 0.34, 0.16, PAL["go_toi"], mat_idx=VC)
    # Phào gỗ ngang giữa tầng & đỉnh tầng 2 (#a8744a)
    mb.add_box(0.0, Y_FRONT - 0.02, 6.74, HOUSE_W + 0.12, 0.22, 0.16, PAL["go"], mat_idx=VC)
    mb.add_box(HOUSE_W / 2 + 0.02, (Y_FRONT + Y_BACK) / 2, 3.42, 0.10, HOUSE_D + 0.08, 0.20, PAL["go"], mat_idx=VC)
    mb.add_box(HOUSE_W / 2 + 0.02, (Y_FRONT + Y_BACK) / 2, 6.74, 0.10, HOUSE_D + 0.08, 0.14, PAL["go"], mat_idx=VC)

    # 3. Ban công tầng 2 + Lan can sắt + Biển hiệu + 4 Chậu cây
    bal_d = 0.72
    bal_y = Y_FRONT - bal_d / 2
    mb.add_box(0.0, bal_y, 3.42, HOUSE_W + 0.14, bal_d + 0.10, 0.22, PAL["go"], mat_idx=VC)
    mb.add_box(0.0, Y_FRONT - bal_d - 0.04, 3.44, HOUSE_W + 0.18, 0.08, 0.26, PAL["go"], mat_idx=VC, mul=0.92)
    rail_y = Y_FRONT - bal_d + 0.03
    mb.add_box(0.0, rail_y, 4.38, HOUSE_W, 0.05, 0.05, PAL["sat"], mat_idx=MT)
    mb.add_box(0.0, rail_y, 3.62, HOUSE_W, 0.04, 0.04, PAL["sat"], mat_idx=MT)
    for i in range(25):
        px = -HOUSE_W / 2 + 0.10 + i * (HOUSE_W - 0.20) / 24.0
        mb.add_box(px, rail_y, 4.00, 0.028, 0.028, 0.78, PAL["sat"], mat_idx=MT)
    for side in (-1, 1):
        sx = side * (HOUSE_W / 2 - 0.03)
        mb.add_box(sx, bal_y, 4.38, 0.05, bal_d, 0.05, PAL["sat"], mat_idx=MT)
        mb.add_box(sx, bal_y, 3.62, 0.04, bal_d, 0.04, PAL["sat"], mat_idx=MT)
        for k in range(3):
            mb.add_box(sx, Y_FRONT - 0.15 - k * 0.22, 4.00, 0.028, 0.028, 0.78, PAL["sat"], mat_idx=MT)

    # Biển hiệu ÁO DÀI - ÁO CHOÀNG gắn giữa lan can
    mb.add_box(0.0, rail_y - 0.04, 3.92, 2.76, 0.06, 0.74, PAL["go_toi"], mat_idx=VC)
    mb.add_box(0.0, rail_y - 0.06, 3.92, 2.82, 0.04, 0.78, PAL["dong"], mat_idx=MT)
    mb.add_quad(
        (-1.38, rail_y - 0.082, 3.56),
        (1.38, rail_y - 0.082, 3.56),
        (1.38, rail_y - 0.082, 4.28),
        (-1.38, rail_y - 0.082, 4.28),
        PAL["trang"],
        mat_idx=SG,
        uv_rect=(0.0, 0.505, 1.0, 0.995),
    )

    # 4 chậu cây sum suê trên ban công (2 cây cao 2 bên + kệ gỗ nhỏ nâng 2 chậu giữa ló rõ trên biển hiệu)
    mb.add_box(-0.05, Y_FRONT - 0.30, 3.66, 1.38, 0.32, 0.26, PAL["go_toi"], mat_idx=VC)
    for px, py, pz, pcol, sc, tall in (
        (-2.36, Y_FRONT - 0.34, 3.53, PAL["cua_chop"], 1.44, True),
        (-0.50, Y_FRONT - 0.30, 3.79, PAL["kinh"], 1.18, True),
        (0.42, Y_FRONT - 0.30, 3.79, PAL["go"], 1.15, True),
        (2.36, Y_FRONT - 0.34, 3.53, PAL["cua_chop"], 1.44, True),
    ):
        build_potted_plant(mb, px, py, pz, pcol, scale=sc, vcol_idx=VC, tall=tall)

    # 4. Cửa sổ tầng 2: 3 cửa trước (cửa giữa không cửa chớp như concept) + 2 cửa hông phải
    for wx in (-1.72, 0.0, 1.72):
        build_window_unit(mb, wx, Y_FRONT - 0.02, 5.18, 0.80, 1.78, rot_z=0.0, vcol_idx=VC, glass_idx=GL, open_shutters=(wx != 0.0))
    for wy in (-1.55, 0.55):
        build_window_unit(mb, HOUSE_W / 2 + 0.03, wy, 5.18, 0.84, 1.80, rot_z=math.pi / 2, vcol_idx=VC, glass_idx=GL, open_shutters=True)

    # 5. Mái ngói dốc 0,5536 rad (tường hồi kem + dãy ngói ống đỏ + bờ hồi kem có đầu cuộn)
    y_mid = (Y_FRONT + Y_BACK) / 2.0
    z_peak = Z_EAVE + ROOF_RISE
    mb.add_prism_roof(-HOUSE_W / 2, HOUSE_W / 2, Y_FRONT, Y_BACK, Z_EAVE, z_peak, PAL["kem"], mat_idx=VC)
    for sx in (-HOUSE_W / 2 - 0.01, HOUSE_W / 2 + 0.01):
        mb.add_box(sx, y_mid, Z_EAVE + 0.04, 0.08, HOUSE_D, 0.08, PAL["go"], mat_idx=VC)

    eave_y = 0.48
    eave_x = 0.38
    half_span = HOUSE_D / 2.0 + eave_y
    slope_len = math.hypot(half_span, half_span * math.tan(ROOF_PITCH))
    roof_w = HOUSE_W + eave_x * 2
    for side in (-1, 1):  # -1 = mái trước, +1 = mái sau
        ry_c = y_mid + side * (half_span / 2.0)
        rz_c = Z_EAVE + ROOF_RISE - (half_span / 2.0) * math.tan(ROOF_PITCH) + 0.05
        mb.add_box(0.0, ry_c, rz_c, roof_w, slope_len, 0.10, PAL["ngoi"], mat_idx=VC, rot=(-side * ROOF_PITCH, 0, 0), mul=0.94)
        # Bề mặt ngói ống Flow (2 lớp × 3 cột ngói cong đều đặn, không bị thanh trụ đè mất lớp ngói)
        y_top_s = y_mid + side * 0.04
        z_top_s = z_peak + 0.108
        y_bot_s = y_mid + side * (half_span - 0.01)
        z_bot_s = z_peak - (half_span - 0.01) * math.tan(ROOF_PITCH) + 0.108
        if side == -1:
            mb.add_quad(
                (-roof_w / 2 + 0.12, y_bot_s, z_bot_s),
                (roof_w / 2 - 0.12, y_bot_s, z_bot_s),
                (roof_w / 2 - 0.12, y_top_s, z_top_s),
                (-roof_w / 2 + 0.12, y_top_s, z_top_s),
                PAL["trang"], mat_idx=SG, uv_rect=(0.005, 0.005, 0.995, 0.495),
            )
        else:
            mb.add_quad(
                (roof_w / 2 - 0.12, y_bot_s, z_bot_s),
                (-roof_w / 2 + 0.12, y_bot_s, z_bot_s),
                (-roof_w / 2 + 0.12, y_top_s, z_top_s),
                (roof_w / 2 - 0.12, y_top_s, z_top_s),
                PAL["trang"], mat_idx=SG, uv_rect=(0.005, 0.005, 0.995, 0.495),
            )
        # Hàng đầu ngói ống ở chân mái tạo diềm răng cưa 3D giống concept
        ye_cap = y_mid + side * (half_span - 0.06)
        ze_cap = z_peak - (half_span - 0.06) * math.tan(ROOF_PITCH) + 0.085
        for k in range(18):
            rx = -roof_w / 2 + 0.22 + k * (roof_w - 0.44) / 17.0
            mb.add_cyl(
                rx, ye_cap, ze_cap, 0.062, 0.062, 0.14, 6, PAL["ngoi"],
                mat_idx=VC, rot=(math.pi / 2 - side * ROOF_PITCH, 0, 0), mul=0.92 if k % 2 else 1.04
            )
        # Bờ hồi mái màu kem #f3efe6 + lót ngói đỏ + đầu cuộn ở chân mái
        for gx in (-roof_w / 2 + 0.06, roof_w / 2 - 0.06):
            mb.add_box(gx, ry_c, rz_c - 0.01, 0.12, slope_len + 0.04, 0.18, PAL["ngoi"], mat_idx=VC, rot=(-side * ROOF_PITCH, 0, 0), mul=0.90)
            mb.add_box(gx, ry_c, rz_c + 0.11, 0.13, slope_len + 0.06, 0.07, PAL["trang"], mat_idx=VC, rot=(-side * ROOF_PITCH, 0, 0))
            ye = y_mid + side * (half_span + 0.02)
            ze = z_peak - half_span * math.tan(ROOF_PITCH) + 0.12
            mb.add_box(gx, ye, ze, 0.15, 0.18, 0.16, PAL["trang"], mat_idx=VC)
    # Ngói nóc đỏ đất ấm đồng bộ concept + 2 đầu hồi kem
    mb.add_box(0.0, y_mid, z_peak + 0.11, roof_w + 0.04, 0.22, 0.15, PAL["ngoi"], mat_idx=VC, mul=0.92)
    for sx in (-roof_w / 2 + 0.04, roof_w / 2 - 0.04):
        mb.add_box(sx, y_mid, z_peak + 0.16, 0.17, 0.26, 0.20, PAL["trang"], mat_idx=VC)

    # 6. Mái hiên sọc hồng-kem trước tầng 1 + diềm cong mảnh + thanh gỗ chống chéo
    awn_cols = 14
    awn_w = HOUSE_W + 0.10
    sw = awn_w / awn_cols
    ay0, az0 = Y_FRONT - 0.04, 3.24
    ay1, az1 = Y_FRONT - 1.10, 2.62
    ay_c, az_c = (ay0 + ay1) / 2, (az0 + az1) / 2
    awn_len = math.hypot(ay1 - ay0, az1 - az0)
    awn_ang = math.atan2(az0 - az1, ay0 - ay1)
    for i in range(awn_cols):
        ax = -awn_w / 2 + (i + 0.5) * sw
        col = PAL["hien_hong"] if i % 2 == 0 else PAL["kem"]
        mb.add_box(ax, ay_c, az_c, sw - 0.002, awn_len, 0.04, col, mat_idx=VC, rot=(awn_ang, 0, 0))
        mb.add_box(ax, ay1, az1 - 0.055, sw - 0.002, 0.018, 0.11, col, mat_idx=VC)
        mb.add_cyl(ax, ay1, az1 - 0.11, sw * 0.49, sw * 0.49, 0.018, 12, col, mat_idx=VC, rot=(math.pi / 2, 0, 0))
    for side in (-1, 1):
        sx = side * (HOUSE_W / 2 - 0.15)
        mb.add_box(sx, Y_FRONT - 0.54, 2.50, 0.045, 1.08, 0.045, PAL["go"], mat_idx=VC, rot=(-0.44, 0, 0))
    mb.add_box(0.0, Y_FRONT - 1.08, 2.62, awn_w, 0.038, 0.038, PAL["go"], mat_idx=VC)

    # 7. Nội thất lờ mờ ấm áp nhìn thấy từ phố qua cửa mở
    # Tường hậu sáng màu để bên trong không bị tối đen
    mb.add_box(0.0, 2.40, 1.65, HOUSE_W - 0.56, 0.08, 3.10, PAL["kem"], mat_idx=VC, mul=0.96)
    for kx in (-1.20, 1.15):
        mb.add_box(kx, -0.15, 1.35, 1.50, 0.42, 2.45, PAL["go"], mat_idx=VC, mul=0.95)
        for tz in (0.65, 1.25, 1.85):
            mb.add_box(kx, -0.15, tz, 1.46, 0.44, 0.04, PAL["go_toi"], mat_idx=VC)
            build_fabric_rolls_stack(
                mb, kx, -0.15, tz + 0.02,
                [PAL["do"], PAL["lam"], PAL["luc"], PAL["vang"], PAL["hong"], PAL["cam"]],
                cols=4, rows=2, r=0.062, length=0.38, mat_idx=VC, segs=6, with_core=False
            )
    # Quầy vải bên trái ấm áp (thân gỗ + mặt gỗ + sấp vải màu)
    mb.add_box(-0.92, -1.55, 0.45, 1.24, 0.52, 0.72, PAL["go"], mat_idx=VC, mul=0.86)
    mb.add_box(-0.92, -1.55, 0.83, 1.30, 0.58, 0.05, PAL["go"], mat_idx=VC, mul=0.98)
    build_folded_fabric_stack(mb, -0.95, -1.55, 0.855, [PAL["kem"], PAL["do"], PAL["hong"]], w=0.52, d=0.36, h_each=0.05, mat_idx=VC)

    # 8. Đồ bày vỉa hè ngoài tiệm (giữ trống lối đi cửa X in [-1.05, +1.05])
    # Ma-nơ-canh trái: Áo dài đỏ
    build_mannequin_aodai(mb, -2.44, -3.82, 0.08, vcol_idx=VC, metal_idx=MT, with_pedestal=True, segs=12)
    # Tủ vải thấp trái bày đầy cuộn vải nhiều màu + 2 cây vải dài phía sau (giống concept)
    mb.add_box(-1.60, -3.55, 0.34, 1.00, 0.44, 0.52, PAL["go"], mat_idx=VC)
    mb.add_box(-1.60, -3.55, 0.61, 1.06, 0.48, 0.04, PAL["go_toi"], mat_idx=VC)
    build_fabric_rolls_stack(
        mb, -1.60, -3.60, 0.63,
        [PAL["do"], PAL["lam"], PAL["vang"], PAL["luc"], PAL["hong"], PAL["cam"]],
        cols=5, rows=2, r=0.054, length=0.34, mat_idx=VC, segs=6, with_core=True
    )
    mb.add_cyl(-1.60, -3.38, 0.86, 0.065, 0.065, 0.88, 8, PAL["do"], mat_idx=VC, rot=(0, math.pi / 2, 0))
    mb.add_cyl(-1.60, -3.38, 0.99, 0.058, 0.058, 0.84, 8, PAL["lam"], mat_idx=VC, rot=(0, math.pi / 2, 0))

    # Bàn máy may ngoài bên phải (ngoài hành lang cửa)
    mb.add_box(1.66, -3.56, 0.75, 0.96, 0.46, 0.05, PAL["go"], mat_idx=VC)
    for lx in (-0.42, 0.42):
        for ly in (-0.18, 0.18):
            mb.add_box(1.66 + lx, -3.56 + ly, 0.41, 0.05, 0.05, 0.66, PAL["go"], mat_idx=VC, mul=0.88)
    build_sewing_machine(mb, 1.76, -3.56, 0.78, vcol_idx=VC, metal_idx=MT)
    for k, sc in enumerate((PAL["do"], PAL["luc"], PAL["lam"])):
        mb.add_cyl(1.36 + k * 0.075, -3.52, 0.815, 0.02, 0.02, 0.07, 6, sc, mat_idx=VC)

    # Ma-nơ-canh phải: Áo choàng xanh lam
    build_mannequin_aochoang(mb, 2.48, -3.82, 0.08, vcol_idx=VC, metal_idx=MT, with_pedestal=True, segs=12)

    # Kệ 3 tầng dài bày cuộn vải áp tường hông phải (đầu tròn hướng -Y giống concept)
    rx_shelf = HOUSE_W / 2 + 0.20  # 3.14 m
    sy_c, sy_len = -1.15, 2.30
    mb.add_box(rx_shelf, sy_c, 0.34, 0.42, sy_len, 0.52, PAL["go"], mat_idx=VC)
    for py in (sy_c - sy_len / 2 + 0.06, sy_c + sy_len / 2 - 0.06):
        mb.add_box(rx_shelf - 0.16, py, 1.12, 0.06, 0.06, 1.10, PAL["go"], mat_idx=VC, mul=0.90)
    shelf_pals = [
        [PAL["luc"], PAL["vang"], PAL["cam"], PAL["do"], PAL["hong"]],
        [PAL["hong"], PAL["lam"], PAL["vang"], PAL["kem"], PAL["do"]],
        [PAL["do"], PAL["kem"], PAL["lam"], PAL["cam"], PAL["luc"]],
    ]
    for tier_idx, tz in enumerate((0.62, 1.08, 1.54)):
        mb.add_box(rx_shelf, sy_c, tz, 0.42, sy_len - 0.02, 0.04, PAL["go"], mat_idx=VC, mul=0.92)
        for gy_off in (-0.58, 0.46):
            build_fabric_rolls_stack(
                mb, rx_shelf, sy_c + gy_off, tz + 0.02,
                shelf_pals[(tier_idx + (0 if gy_off < 0 else 1)) % 3],
                cols=3, rows=2, r=0.056, length=0.84, mat_idx=VC, axis="y", segs=8, with_core=True
            )

    return mb.build_object()


# ------------------------------------------------------------------ 2. NỘI THẤT TRONG TIỆM (05-trong.glb)
def build_interior_room(mats):
    """Phòng trong: sàn gỗ ván ấm, 4 tường mặt trong, cửa chớp mở, trần xà gỗ + đèn lồng."""
    VC, AT, MR, MT, SH = 0, 1, 2, 3, 4
    mb = MeshBuilder("00-phong-trong", mats)
    rw, rd_f, rd_b, rh = 5.40, -3.20, 3.95, 3.32
    rd = rd_b - rd_f
    ry_c = (rd_f + rd_b) / 2.0

    # Sàn gỗ ván sáng ấm (#a8744a)
    mb.add_box(0.0, ry_c, SLAB_Z - 0.05, rw + 0.20, rd + 0.20, 0.10, PAL["go"], mat_idx=VC)
    for i in range(13):
        px = -rw / 2 + (i + 0.5) * (rw / 13.0)
        mb.add_box(px, ry_c, SLAB_Z + 0.002, rw / 13.0 - 0.015, rd, 0.006, PAL["go"], mat_idx=VC, mul=0.95 if i % 2 else 1.05)

    # 4 tường trong (màu kem ấm giống concept, chừa cửa 2,4 × 2,75 m ở mặt tiền Y = rd_f)
    wt = 0.14
    mb.add_box(0.0, rd_b + wt / 2, SLAB_Z + rh / 2, rw + wt * 2, wt, rh, PAL["kem"], mat_idx=VC)
    mb.add_box(0.0, rd_b, SLAB_Z + 0.09, rw, 0.04, 0.18, PAL["go_toi"], mat_idx=VC)
    for sx in (-rw / 2 - wt / 2, rw / 2 + wt / 2):
        mb.add_box(sx, ry_c, SLAB_Z + rh / 2, wt, rd, rh, PAL["kem"], mat_idx=VC)
        mb.add_box(sx + (0.04 if sx < 0 else -0.04), ry_c, SLAB_Z + 0.09, 0.04, rd, 0.18, PAL["go_toi"], mat_idx=VC)
    wing = (rw - DOOR_W) / 2.0
    for side in (-1, 1):
        wx = side * (rw / 2 - wing / 2)
        mb.add_box(wx, rd_f - wt / 2, SLAB_Z + rh / 2, wing, wt, rh, PAL["kem"], mat_idx=VC)
        mb.add_box(wx, rd_f, SLAB_Z + 0.09, wing, 0.04, 0.18, PAL["go_toi"], mat_idx=VC)
    mb.add_box(0.0, rd_f - wt / 2, SLAB_Z + DOOR_H + (rh - DOOR_H) / 2, DOOR_W, wt, rh - DOOR_H, PAL["kem"], mat_idx=VC)

    # Khung cửa xanh & 2 cánh cửa chớp xếp gọn sang hai bên (giữ thông thuỷ ≥ 2,4 m)
    mb.add_box(-DOOR_W / 2 - 0.04, rd_f, SLAB_Z + DOOR_H / 2, 0.08, 0.18, DOOR_H, PAL["cua_chop"], mat_idx=SH)
    mb.add_box(DOOR_W / 2 + 0.04, rd_f, SLAB_Z + DOOR_H / 2, 0.08, 0.18, DOOR_H, PAL["cua_chop"], mat_idx=SH)
    mb.add_box(0.0, rd_f, SLAB_Z + DOOR_H + 0.04, DOOR_W + 0.16, 0.18, 0.08, PAL["cua_chop"], mat_idx=SH)
    build_louver_shutter(mb, -DOOR_W / 2 - 0.42, rd_f + 0.12, SLAB_Z + DOOR_H / 2, 0.78, DOOR_H - 0.06, rot_z=0.14, mat_idx=SH, slat_count=9)
    build_louver_shutter(mb, DOOR_W / 2 + 0.42, rd_f + 0.12, SLAB_Z + DOOR_H / 2, 0.78, DOOR_H - 0.06, rot_z=-0.14, mat_idx=SH, slat_count=9)

    # Cột gỗ 4 góc phòng + trần + 2 đèn lồng ấm
    for cx in (-rw / 2 + 0.08, rw / 2 - 0.08):
        for cy in (rd_f + 0.08, rd_b - 0.08):
            mb.add_box(cx, cy, SLAB_Z + rh / 2, 0.22, 0.22, rh, PAL["go"], mat_idx=VC)
            mb.add_box(cx, cy, SLAB_Z + rh - 0.06, 0.26, 0.26, 0.12, PAL["go_toi"], mat_idx=VC)
    mb.add_box(0.0, ry_c, SLAB_Z + rh + 0.06, rw + wt * 2, rd + wt * 2, 0.12, PAL["kem"], mat_idx=VC)
    for by in (-1.2, 1.2):
        mb.add_box(0.0, by, SLAB_Z + rh - 0.06, rw, 0.14, 0.12, PAL["go_toi"], mat_idx=VC)
        mb.add_cyl(0.0, by, SLAB_Z + rh - 0.22, 0.015, 0.015, 0.22, 6, PAL["sat"], mat_idx=MT)
        mb.add_sphere(0.0, by, SLAB_Z + rh - 0.42, 0.18, 0.18, 0.16, 12, 8, PAL["vang"], mat_idx=VC)

    # Bảng số đo may mặc treo tường sau (dùng vùng trên Q4 atlas_05.png: v 0.105..0.49)
    mb.add_box(0.35, rd_b - 0.02, SLAB_Z + 2.38, 1.16, 0.04, 0.86, PAL["go_toi"], mat_idx=VC)
    mb.add_quad(
        (-0.20, rd_b - 0.045, SLAB_Z + 1.98),
        (0.90, rd_b - 0.045, SLAB_Z + 1.98),
        (0.90, rd_b - 0.045, SLAB_Z + 2.78),
        (-0.20, rd_b - 0.045, SLAB_Z + 2.78),
        PAL["trang"],
        mat_idx=AT,
        uv_rect=(0.51, 0.105, 0.99, 0.49),
    )
    return mb.build_object()


def build_item_01_counter(mats, cx=-1.65, cy=0.65):
    """01-quay-thu-ngan: Quầy gỗ thu ngân ấm + máy tính tiền vát nghiêng cổ điển (màn hình -Y, phím sau +Y)."""
    VC, MT = 0, 3
    mb = MeshBuilder("01-quay-thu-ngan", mats)
    for lx in (-0.65, 0.65):
        for ly in (-0.28, 0.28):
            mb.add_box(cx + lx, cy + ly, SLAB_Z + 0.03, 0.09, 0.09, 0.06, PAL["go_toi"], mat_idx=VC)
    mb.add_box(cx, cy, SLAB_Z + 0.445, 1.42, 0.70, 0.81, PAL["go"], mat_idx=VC, mul=0.98)
    mb.add_box(cx, cy - 0.34, SLAB_Z + 0.445, 1.24, 0.03, 0.62, PAL["go"], mat_idx=VC, mul=0.90)
    mb.add_box(cx, cy, SLAB_Z + 0.890, 1.48, 0.76, 0.08, PAL["go"], mat_idx=VC, mul=0.98)
    rx, ry = cx - 0.39, cy - 0.02
    # Đế ngăn kéo tiền + tháp màn hình trước (-Y) + thân máy tính tiền vát cong nối xuống bàn phím (+Y)
    mb.add_box(rx, ry, SLAB_Z + 0.975, 0.54, 0.50, 0.09, PAL["go_toi"], mat_idx=VC, mul=1.12)
    mb.add_box(rx, ry - 0.245, SLAB_Z + 0.975, 0.14, 0.02, 0.02, PAL["dong"], mat_idx=MT)
    rgba_k = hex_to_srgb(PAL["kem"], mul=0.96)
    prof_pts = [
        (-0.23, 0.00),
        (-0.23, 0.46),
        (-0.07, 0.46),
        (-0.04, 0.33),
        (0.11, 0.21),
        (0.20, 0.11),
        (0.20, 0.00),
    ]
    z0_reg = SLAB_Z + 1.020
    left_vs = [mb.bm.verts.new((rx - 0.235, ry + py, z0_reg + pz)) for py, pz in prof_pts]
    right_vs = [mb.bm.verts.new((rx + 0.235, ry + py, z0_reg + pz)) for py, pz in prof_pts]
    reg_faces = [mb.bm.faces.new(left_vs), mb.bm.faces.new(list(reversed(right_vs)))]
    n_p = len(prof_pts)
    for i in range(n_p):
        inext = (i + 1) % n_p
        reg_faces.append(mb.bm.faces.new((left_vs[i], right_vs[i], right_vs[inext], left_vs[inext])))
    for f in reg_faces:
        f.material_index = VC
        for lp in f.loops:
            lp[mb.col_layer] = rgba_k
    mb.add_box(rx, ry - 0.232, z0_reg + 0.36, 0.36, 0.02, 0.09, PAL["muc"], mat_idx=VC)
    mb.add_box(rx, ry - 0.165, z0_reg + 0.475, 0.49, 0.14, 0.032, PAL["kem"], mat_idx=VC, mul=0.94)
    for row_k, (ky, kz) in enumerate(((0.00, 0.295), (0.08, 0.240), (0.14, 0.185))):
        for k in range(5):
            col_k = PAL["hong"] if row_k == 0 and k % 2 else (PAL["luc"] if row_k == 1 and k % 2 == 0 else PAL["sat"])
            mb.add_box(rx - 0.13 + k * 0.065, ry + ky, z0_reg + kz, 0.036, 0.036, 0.028, col_k, mat_idx=MT)
    return mb.build_object()


def build_item_02_seller(mats, cx=-1.45, cy=1.22):
    """02-nguoi-ban: Cô thợ may chibi đầu tròn cân đối, tạp dề hồng + thước dây vàng + nụ cười ấm."""
    VC, MT = 0, 3
    mb = MeshBuilder("02-nguoi-ban", mats)
    z = SLAB_Z
    # Giày tròn nhô mũi trước (-Y) & quần ống suông
    for sx in (-0.115, 0.115):
        mb.add_sphere(cx + sx, cy - 0.085, z + 0.048, 0.076, 0.128, 0.048, 10, 6, PAL["go_toi"], mat_idx=VC)
        mb.add_cyl(cx + sx, cy - 0.015, z + 0.20, 0.086, 0.094, 0.27, 12, PAL["muc"], mat_idx=VC)
    # Váy tạp dề hồng xoè + áo kem ấm + nơ lưng nhỏ gọn
    mb.add_cyl(cx, cy - 0.060, z + 0.45, 0.265, 0.195, 0.30, 16, PAL["hong"], mat_idx=VC)
    mb.add_cyl(cx, cy - 0.042, z + 0.74, 0.195, 0.168, 0.28, 16, PAL["kem"], mat_idx=VC, mul=1.01)
    mb.add_box(cx, cy - 0.205, z + 0.73, 0.26, 0.060, 0.26, PAL["hong"], mat_idx=VC)
    mb.add_box(cx, cy + 0.155, z + 0.54, 0.14, 0.06, 0.06, PAL["hong"], mat_idx=VC, mul=0.92)
    for sx in (-0.102, 0.102):
        mb.add_box(cx + sx, cy - 0.06, z + 0.885, 0.042, 0.20, 0.024, PAL["hong"], mat_idx=VC)
    # Cổ & thước dây vàng nổi bật phía trước tạp dề hồng
    mb.add_cyl(cx, cy - 0.045, z + 0.91, 0.066, 0.072, 0.07, 10, PAL["da"], mat_idx=VC)
    mb.add_cyl(cx, cy - 0.052, z + 0.895, 0.114, 0.114, 0.025, 14, PAL["vang"], mat_idx=VC)
    for sx in (-0.094, 0.094):
        mb.add_box(cx + sx, cy - 0.238, z + 0.75, 0.038, 0.018, 0.26, PAL["vang"], mat_idx=VC)
        for tz in (0.64, 0.69, 0.74, 0.79, 0.84):
            mb.add_box(cx + sx, cy - 0.248, z + tz, 0.018, 0.004, 0.007, PAL["muc"], mat_idx=VC)
    # Hai tay áo kem xắn gấu & bàn tay tròn mũm mĩm lộ rõ ở góc nhìn trên
    for side in (-1, 1):
        mb.add_cyl(cx + side * 0.228, cy - 0.050, z + 0.77, 0.074, 0.068, 0.15, 10, PAL["kem"], mat_idx=VC, rot=(-0.10, -side * 0.26, 0), mul=1.01)
        mb.add_cyl(cx + side * 0.278, cy - 0.070, z + 0.61, 0.058, 0.060, 0.24, 10, PAL["da"], mat_idx=VC, rot=(-0.14, -side * 0.20, 0))
        mb.add_sphere(cx + side * 0.298, cy - 0.090, z + 0.48, 0.058, 0.058, 0.058, 10, 6, PAL["da"], mat_idx=VC)
    # Đầu tròn chibi cân đối (khớp front + right + top)
    mb.add_sphere(cx, cy - 0.055, z + 1.15, 0.285, 0.305, 0.278, 18, 12, PAL["da"], mat_idx=VC)
    for side in (-1, 1):
        mb.add_sphere(cx + side * 0.280, cy - 0.045, z + 1.13, 0.044, 0.036, 0.054, 8, 6, PAL["da"], mat_idx=VC)
    mb.add_sphere(cx, cy + 0.025, z + 1.22, 0.296, 0.326, 0.294, 18, 12, PAL["muc"], mat_idx=VC)
    for side in (-1, 1):
        mb.add_sphere(cx + side * 0.110, cy - 0.205, z + 1.32, 0.158, 0.105, 0.098, 10, 6, PAL["muc"], mat_idx=VC, rot=(0.25, side * 0.30, 0))
        mb.add_sphere(cx + side * 0.220, cy + 0.015, z + 1.07, 0.092, 0.114, 0.122, 10, 6, PAL["muc"], mat_idx=VC)
    mb.add_sphere(cx, cy + 0.215, z + 1.48, 0.132, 0.138, 0.120, 12, 8, PAL["muc"], mat_idx=VC)
    for sx in (-0.105, 0.105):
        mb.add_sphere(cx + sx, cy - 0.340, z + 1.14, 0.028, 0.016, 0.032, 8, 6, PAL["muc"], mat_idx=MT)
        mb.add_sphere(cx + sx * 1.44, cy - 0.312, z + 1.08, 0.044, 0.016, 0.024, 8, 6, PAL["da_hong"], mat_idx=VC)
    mb.add_box(cx, cy - 0.352, z + 1.064, 0.040, 0.012, 0.010, PAL["muc"], mat_idx=VC)
    for mx, mz, ry in ((-0.026, 1.072, 0.48), (0.026, 1.072, -0.48)):
        mb.add_box(cx + mx, cy - 0.350, z + mz, 0.028, 0.012, 0.010, PAL["muc"], mat_idx=VC, rot=(0.0, ry, 0.0))
    return mb.build_object()


def build_item_03_mannequin_aodai(mats, cx=-1.28, cy=-0.80):
    """03-ma-no-canh-ao-dai: Ma-nơ-canh Áo Dài đỏ hoạ tiết vàng trong phòng."""
    mb = MeshBuilder("03-ma-no-canh-ao-dai", mats)
    build_mannequin_aodai(mb, cx, cy, SLAB_Z, vcol_idx=0, metal_idx=3, tex_idx=1, with_pedestal=False, uv_aodai=(0.01, 0.51, 0.49, 0.99), segs=22)
    return mb.build_object()


def build_item_04_mannequin_aochoang(mats, cx=1.18, cy=-0.70):
    """04-ma-no-canh-ao-choang: Ma-nơ-canh Áo Choàng xanh lam khuy đồng trong phòng."""
    mb = MeshBuilder("04-ma-no-canh-ao-choang", mats)
    build_mannequin_aochoang(mb, cx, cy, SLAB_Z, vcol_idx=0, metal_idx=3, tex_idx=1, with_pedestal=False, uv_cloak=(0.51, 0.51, 0.99, 0.99), segs=26)
    return mb.build_object()


def build_item_05_fabric_shelf(mats, cx=-1.55, cy=3.45):
    """05-ke-cuon-vai: Kệ gỗ khung thang mở 3 tầng (khớp 3 góc ortho Flow): 2 tầng sấp vải + tầng trên 6 cuộn & chồng cam."""
    VC = 0
    mb = MeshBuilder("05-ke-cuon-vai", mats)
    w, d, h = 1.92, 0.88, 2.24
    pw = 0.088
    for sx in (-w / 2 + pw / 2, w / 2 - pw / 2):
        for sy in (-d / 2 + pw / 2, d / 2 - pw / 2):
            mb.add_box(cx + sx, cy + sy, SLAB_Z + h / 2, pw, pw, h, PAL["go"], mat_idx=VC)
    # Thanh giằng nóc chỉ ở 2 bên hông (không che ngang mặt trước trên cùng)
    for sx in (-w / 2 + pw / 2, w / 2 - pw / 2):
        mb.add_box(cx + sx, cy, SLAB_Z + h - 0.04, pw, d, 0.08, PAL["go"], mat_idx=VC, mul=0.92)

    # 3 mặt kệ ngang (tầng 1 nhấc cao 0.15m chừa hở chân thang, trên bày cuộn nhô nhẹ)
    for tz in (0.15, 0.88, 1.56):
        mb.add_box(cx, cy, SLAB_Z + tz, w - 0.02, d - 0.02, 0.075, PAL["go"], mat_idx=VC, mul=0.94)

    # Tầng 1 (dưới): 3 sấp vải gấp (đỏ, lam, lục)
    for sx, cols in ((-0.57, [PAL["do"]] * 3), (0.0, [PAL["lam"]] * 3), (0.57, [PAL["luc"]] * 3)):
        build_folded_fabric_stack(mb, cx + sx, cy, SLAB_Z + 0.188, cols, w=0.54, d=0.74, h_each=0.092, mat_idx=VC)

    # Tầng 2 (giữa): 3 sấp vải gấp (vàng, cam, hồng)
    for sx, cols in ((-0.57, [PAL["vang"]] * 3), (0.0, [PAL["cam"]] * 3), (0.57, [PAL["hong"]] * 3)):
        build_folded_fabric_stack(mb, cx + sx, cy, SLAB_Z + 0.918, cols, w=0.54, d=0.74, h_each=0.092, mat_idx=VC)

    # Tầng 3 (nóc kệ): 5 cuộn ngang (đỏ, đỏ, lam, lục, lục) + 3 cuộn chồng trên + sấp cam bên phải
    r_roll = 0.140
    roll_len = d + 0.06
    z_r0 = SLAB_Z + 1.598 + r_roll
    z_r1 = z_r0 + r_roll * 1.72
    rolls_bot = [(-0.68, PAL["do"]), (-0.41, PAL["do"]), (-0.14, PAL["lam"]), (0.14, PAL["luc"]), (0.41, PAL["luc"])]
    rolls_top = [(-0.545, PAL["do"]), (-0.01, PAL["lam"]), (0.28, PAL["luc"])]
    for rx_off, rcol in rolls_bot:
        mb.add_cyl(cx + rx_off, cy, z_r0, r_roll, r_roll, roll_len, 12, rcol, mat_idx=VC, rot=(math.pi / 2, 0, 0))
        mb.add_cyl(cx + rx_off, cy, z_r0, r_roll * 0.50, r_roll * 0.50, roll_len + 0.008, 10, rcol, mat_idx=VC, rot=(math.pi / 2, 0, 0), mul=0.72)
        mb.add_cyl(cx + rx_off, cy, z_r0, r_roll * 0.24, r_roll * 0.24, roll_len + 0.012, 8, PAL["kem"], mat_idx=VC, rot=(math.pi / 2, 0, 0))
    for rx_off, rcol in rolls_top:
        mb.add_cyl(cx + rx_off, cy, z_r1, r_roll, r_roll, roll_len, 12, rcol, mat_idx=VC, rot=(math.pi / 2, 0, 0))
        mb.add_cyl(cx + rx_off, cy, z_r1, r_roll * 0.50, r_roll * 0.50, roll_len + 0.008, 10, rcol, mat_idx=VC, rot=(math.pi / 2, 0, 0), mul=0.72)
        mb.add_cyl(cx + rx_off, cy, z_r1, r_roll * 0.24, r_roll * 0.24, roll_len + 0.012, 8, PAL["kem"], mat_idx=VC, rot=(math.pi / 2, 0, 0))
    build_folded_fabric_stack(mb, cx + 0.69, cy, SLAB_Z + 1.598, [PAL["cam"]] * 3, w=0.31, d=0.74, h_each=0.075, mat_idx=VC)
    return mb.build_object()


def build_item_06_sewing_table(mats, cx=2.00, cy=0.65, rot_z=0.0):
    """06-ban-may: Bàn may gọn chắc (gầm trước thoáng) + ghế đẩu gỗ + máy khâu cổ cong + 3 cuộn chỉ + gối ghim + kéo."""
    VC, MT = 0, 3
    mb = MeshBuilder("06-ban-may", mats)
    c, s = math.cos(rot_z), math.sin(rot_z)

    def pt(lx, ly, lz):
        return (cx + lx * c - ly * s, cy + lx * s + ly * c, SLAB_Z + lz)

    # Bàn may (w=1.18, d=0.68, h=0.76) + ngăn kéo dày dặn + ghế đẩu gỗ đặt gọn dưới gầm
    px, py, pz = pt(0, 0, 0.74)
    mb.add_box(px, py, pz, 1.18, 0.68, 0.07, PAL["go"], mat_idx=VC, rot=(0, 0, rot_z))
    px, py, pz = pt(0, 0, 0.58)
    mb.add_box(px, py, pz, 1.02, 0.54, 0.25, PAL["go"], mat_idx=VC, rot=(0, 0, rot_z), mul=0.90)
    px, py, pz = pt(0, -0.275, 0.58)
    mb.add_box(px, py, pz, 0.54, 0.020, 0.13, PAL["go"], mat_idx=VC, rot=(0, 0, rot_z), mul=1.02)
    px, py, pz = pt(0, -0.290, 0.58)
    mb.add_sphere(px, py, pz, 0.022, 0.018, 0.022, 8, 6, PAL["go_toi"], mat_idx=VC)
    for lx in (-0.53, 0.53):
        for ly in (-0.25, 0.25):
            px, py, pz = pt(lx, ly, 0.36)
            mb.add_box(px, py, pz, 0.070, 0.070, 0.72, PAL["go"], mat_idx=VC, rot=(0, 0, rot_z), mul=0.88)

    px, py, pz = pt(0.06, 0.0, 0.765)
    build_sewing_machine(mb, px, py, pz, vcol_idx=VC, metal_idx=MT, rot_z=rot_z, scale=1.26)
    for idx, sc in enumerate((PAL["do"], PAL["lam"], PAL["luc"])):
        px, py, pz = pt(-0.48 + idx * 0.082, 0.05, 0.828)
        mb.add_cyl(px, py, pz, 0.032, 0.032, 0.106, 10, sc, mat_idx=VC)
    px, py, pz = pt(0.45, 0.16, 0.815)
    mb.add_sphere(px, py, pz, 0.076, 0.076, 0.056, 10, 6, PAL["do"], mat_idx=VC)
    for ox, oy, oz, rx_p, ry_p in (
        (-0.026, 0.016, 0.058, 0.3, -0.3),
        (0.026, -0.012, 0.060, -0.2, 0.35),
        (0.0, 0.028, 0.054, 0.4, 0.0),
        (-0.016, -0.024, 0.056, -0.35, -0.2),
    ):
        ppx, ppy, ppz = pt(0.45 + ox, 0.16 + oy, 0.815 + oz)
        mb.add_cyl(ppx, ppy, ppz, 0.004, 0.004, 0.048, 5, PAL["trang"], mat_idx=MT, rot=(rx_p, ry_p, rot_z))
        mb.add_sphere(ppx, ppy, ppz + 0.024, 0.011, 0.011, 0.011, 6, 4, PAL["vang"], mat_idx=VC)
    # Kéo cắt vải có lưỡi & hai vòng quai cầm rõ nét trên mặt bàn
    px, py, pz = pt(-0.34, -0.17, 0.785)
    mb.add_box(px, py, pz, 0.018, 0.18, 0.010, PAL["sat"], mat_idx=MT, rot=(0, 0, rot_z + 0.35))
    mb.add_box(px, py, pz, 0.018, 0.18, 0.010, PAL["sat"], mat_idx=MT, rot=(0, 0, rot_z - 0.35))
    for hs in (-0.036, 0.036):
        hx, hy, hz = pt(-0.34 + hs, -0.255, 0.785)
        mb.add_cyl(hx, hy, hz, 0.024, 0.024, 0.010, 10, PAL["sat"], mat_idx=MT)
    # Ghế đẩu gỗ đặt gọn dưới gầm (lùi -Y = -0.14 để nằm gọn trong mặt bàn ở góc right & không đẩy lệch máy khâu)
    sx, sy, sz = pt(0.0, -0.14, 0.39)
    mb.add_box(sx, sy, sz, 0.42, 0.30, 0.056, PAL["go"], mat_idx=VC, rot=(0, 0, rot_z))
    for lx in (-0.145, 0.145):
        for ly in (-0.105, 0.105):
            px, py, pz = pt(lx, -0.14 + ly, 0.185)
            mb.add_box(px, py, pz, 0.050, 0.050, 0.37, PAL["go"], mat_idx=VC, rot=(0, 0, rot_z), mul=0.88)
    px, py, pz = pt(0.0, -0.14 - 0.105, 0.14)
    mb.add_box(px, py, pz, 0.29, 0.040, 0.038, PAL["go"], mat_idx=VC, rot=(0, 0, rot_z), mul=0.86)
    for lx in (-0.145, 0.145):
        px, py, pz = pt(lx, -0.14, 0.14)
        mb.add_box(px, py, pz, 0.040, 0.21, 0.038, PAL["go"], mat_idx=VC, rot=(0, 0, rot_z), mul=0.86)
    return mb.build_object()


def build_item_07_low_cabinet(mats, cx=-2.26, cy=-1.15, rot_z=0.0):
    """07-tu-vai-thap: Tủ thấp có 4 chân góc bày lụa & 6+5 cuộn vải chạm sát theo tỉ lệ concept."""
    VC = 0
    mb = MeshBuilder("07-tu-vai-thap", mats)
    c, s = math.cos(rot_z), math.sin(rot_z)

    def pt(lx, ly, lz):
        return (cx + lx * c - ly * s, cy + lx * s + ly * c, SLAB_Z + lz)

    for lx in (-0.64, 0.64):
        for ly in (-0.28, 0.28):
            px, py, pz = pt(lx, ly, 0.03)
            mb.add_box(px, py, pz, 0.08, 0.08, 0.06, PAL["go_toi"], mat_idx=VC, rot=(0, 0, rot_z))
    px, py, pz = pt(0, 0, 0.345)
    mb.add_box(px, py, pz, 1.40, 0.64, 0.61, PAL["go"], mat_idx=VC, rot=(0, 0, rot_z), mul=0.96)
    px, py, pz = pt(0, -0.31, 0.345)
    mb.add_box(px, py, pz, 1.24, 0.03, 0.48, PAL["go"], mat_idx=VC, rot=(0, 0, rot_z), mul=0.88)
    px, py, pz = pt(0, 0, 0.660)
    mb.add_box(px, py, pz, 1.50, 0.74, 0.068, PAL["go"], mat_idx=VC, rot=(0, 0, rot_z), mul=0.95)
    axis = "x" if abs(math.sin(rot_z)) > 0.7 else "y"
    build_fabric_rolls_stack(
        mb, cx, cy, SLAB_Z + 0.680,
        [PAL["hong"], PAL["vang"], PAL["do"], PAL["lam"], PAL["cua_chop"], PAL["luc"],
         PAL["hong"], PAL["vang"], PAL["do"], PAL["lam"], PAL["luc"]],
        cols=6, rows=2, r=0.112, length=0.66, mat_idx=VC, axis=axis, segs=12, step_mul=1.96
    )
    return mb.build_object()


def build_item_08_mirror(mats, cx=0.35, cy=3.48):
    """08-guong-thu: Gương soi đứng khung gỗ chân chữ A cân đối, ngả sau +Y khớp ortho 3 góc Flow."""
    VC, AT, MR, MT = 0, 1, 2, 3
    mb = MeshBuilder("08-guong-thu", mats)
    for sx in (-0.45, 0.45):
        # Chân chữ A 2 thanh chéo gặp nhau ở núm gỗ + thanh giằng hông z=0.09 (khép kín tam giác A khớp right ortho)
        mb.add_box(cx + sx, cy - 0.145, SLAB_Z + 0.50, 0.064, 0.062, 1.04, PAL["go"], mat_idx=VC, rot=(-0.285, 0, 0), mul=0.98)
        mb.add_box(cx + sx, cy + 0.145, SLAB_Z + 0.50, 0.064, 0.062, 1.04, PAL["go"], mat_idx=VC, rot=(0.285, 0, 0), mul=0.98)
        mb.add_box(cx + sx, cy, SLAB_Z + 0.09, 0.062, 0.54, 0.056, PAL["go"], mat_idx=VC, mul=0.98)
        mb.add_sphere(cx + sx * 1.16, cy, SLAB_Z + 0.90, 0.048, 0.042, 0.048, 10, 6, PAL["go"], mat_idx=VC, mul=1.00)
    mb.add_box(cx, cy, SLAB_Z + 0.09, 0.90, 0.050, 0.054, PAL["go"], mat_idx=VC, mul=1.00)
    tilt = -0.140
    mb.add_box(cx, cy, SLAB_Z + 0.91, 0.80, 0.056, 1.52, PAL["go"], mat_idx=VC, rot=(tilt, 0, 0), mul=1.00)
    mb.add_box(cx, cy - 0.038, SLAB_Z + 0.91, 0.66, 0.015, 1.38, PAL["trang"], mat_idx=MR, rot=(tilt, 0, 0))
    # Mặt kính trước có vệt phản chiếu chéo (dùng dải kính Q4 atlas_05.png)
    c_t, s_t = math.cos(tilt), math.sin(tilt)
    def mpt(lx, ly, lz):
        return (cx + lx, cy + ly * c_t - lz * s_t, SLAB_Z + 0.91 + ly * s_t + lz * c_t)
    mb.add_quad(
        mpt(-0.325, -0.048, -0.685),
        mpt(0.325, -0.048, -0.685),
        mpt(0.325, -0.048, 0.685),
        mpt(-0.325, -0.048, 0.685),
        PAL["trang"],
        mat_idx=AT,
        uv_rect=(0.515, 0.012, 0.985, 0.090),
    )
    return mb.build_object()


def build_item_09_fitting_curtain(mats, cx=1.82, cy=3.02):
    """09-rem-phong-thu: Phòng thử đồ vòng cung đồng ôm thảm tròn + rèm sọc hồng-kem góc (-X,-Y) + ghế đẩu gỗ."""
    VC, AT, MT = 0, 1, 3
    mb = MeshBuilder("09-rem-phong-thu", mats)
    rad = 0.86
    # Thảm tròn dệt 3 vòng đồng tâm sát vòng thanh treo
    mb.add_cyl(cx, cy, SLAB_Z + 0.010, rad - 0.015, rad - 0.015, 0.020, 24, PAL["hong"], mat_idx=VC)
    mb.add_cyl(cx, cy, SLAB_Z + 0.013, rad * 0.74, rad * 0.74, 0.020, 22, PAL["kem"], mat_idx=VC)
    mb.add_cyl(cx, cy, SLAB_Z + 0.016, rad * 0.50, rad * 0.50, 0.020, 20, PAL["hong"], mat_idx=VC)
    # Ghế đẩu gỗ tròn 4 chân ở (+X, +Y) khớp cả front lẫn right
    st_x, st_y = cx + 0.45, cy + 0.49
    mb.add_cyl(st_x, st_y, SLAB_Z + 0.46, 0.22, 0.22, 0.062, 14, PAL["go"], mat_idx=VC)
    for k in range(4):
        a = k * (math.pi / 2.0) + math.pi / 4.0
        mb.add_cyl(st_x + math.cos(a) * 0.160, st_y + math.sin(a) * 0.160, SLAB_Z + 0.23, 0.030, 0.034, 0.44, 8, PAL["go_toi"], mat_idx=VC, rot=(-math.sin(a) * 0.16, math.cos(a) * 0.16, 0))
    mb.add_cyl(st_x, st_y, SLAB_Z + 0.15, 0.155, 0.155, 0.028, 8, PAL["go_toi"], mat_idx=VC)

    # Thanh đồng vòng tròn bao quanh thảm, neo gọn trong phạm vi bán kính rad
    segs = 30
    z_rod = SLAB_Z + 1.84
    mb.add_cyl(cx, cy + rad - 0.03, z_rod, 0.030, 0.030, 0.04, 10, PAL["dong"], mat_idx=MT, rot=(math.pi / 2, 0, 0))
    mb.add_cyl(cx + rad - 0.03, cy, z_rod, 0.030, 0.030, 0.04, 10, PAL["dong"], mat_idx=MT, rot=(0, math.pi / 2, 0))

    rod_pts = []
    for i in range(segs + 1):
        a = (i / segs) * (2.0 * math.pi)
        rod_pts.append((cx + math.cos(a) * rad, cy + math.sin(a) * rad))
    for i in range(segs):
        p0, p1 = rod_pts[i], rod_pts[i + 1]
        mx, my = (p0[0] + p1[0]) / 2.0, (p0[1] + p1[1]) / 2.0
        seg_l = math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + 0.010
        ang = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
        mb.add_cyl(mx, my, z_rod, 0.020, 0.020, seg_l, 8, PAL["dong"], mat_idx=MT, rot=(0, math.pi / 2, ang))

    # Rèm kéo cung (-X, -Y) [180°..270°] nằm đúng nửa trái ở cả góc front (-Y) lẫn góc right (+X)
    curtain_top = []
    curtain_bot = []
    n_curt = 28
    a_start = 1.11 * math.pi
    a_span = 0.39 * math.pi
    for i in range(n_curt + 1):
        t = i / n_curt
        a = a_start + t * a_span
        wave = 0.048 * math.sin(t * math.pi * 12.0)
        rr = rad + wave
        px = cx + math.cos(a) * rr
        py = cy + math.sin(a) * rr
        curtain_top.append(mb.bm.verts.new((px, py, z_rod - 0.025)))
        curtain_bot.append(mb.bm.verts.new((px, py, SLAB_Z + 0.06)))
        if i % 3 == 0:
            mb.add_cyl(cx + math.cos(a) * rad, cy + math.sin(a) * rad, z_rod, 0.032, 0.032, 0.020, 10, PAL["dong"], mat_idx=MT, rot=(0, math.pi / 2, a + math.pi / 2))

    rgba_w = hex_to_srgb(PAL["trang"])
    for i in range(n_curt):
        u0 = 0.01 + (i / n_curt) * 0.48
        u1 = 0.01 + ((i + 1) / n_curt) * 0.48
        f = mb.bm.faces.new((curtain_bot[i], curtain_bot[i + 1], curtain_top[i + 1], curtain_top[i]))
        f.material_index = AT
        f.smooth = True
        uvs = [(u0, 0.01), (u1, 0.01), (u1, 0.49), (u0, 0.49)]
        for li, loop in enumerate(f.loops):
            loop[mb.col_layer] = rgba_w
            loop[mb.uv_layer].uv = uvs[li]
    return mb.build_object()


def build_interior(atlas_path):
    """Dựng toàn bộ nội thất 05-trong.glb (≤ 6 vật liệu, ≤ 30.000 tam giác)."""
    m_vcol = _mat_vcol("mat_int_vcol", roughness=0.76)
    m_atlas = _mat_tex("mat_int_atlas", atlas_path, roughness=0.70)
    m_atlas.use_backface_culling = False
    m_mirror = _mat_mirror("mat_int_mirror")
    m_metal = _mat_vcol("mat_int_metal", roughness=0.32, metallic=0.76)
    m_shutter = _mat_vcol("mat_int_shutter", roughness=0.72)
    mats = [m_vcol, m_atlas, m_mirror, m_metal, m_shutter]

    objs = [
        build_interior_room(mats),
        build_item_01_counter(mats),
        build_item_02_seller(mats),
        build_item_03_mannequin_aodai(mats),
        build_item_04_mannequin_aochoang(mats),
        build_item_05_fabric_shelf(mats),
        build_item_06_sewing_table(mats, rot_z=-math.pi / 2),
        build_item_07_low_cabinet(mats, rot_z=math.pi / 2),
        build_item_08_mirror(mats),
        build_item_09_fitting_curtain(mats),
    ]
    return objs


# ------------------------------------------------------------------ 3. COLLIDERS & METADATA (05.json)
def write_shop_json(json_path):
    """Ghi 05.json: hộp va chạm [cx, cz, w, d, ry] hệ lô (glTF Y-up, mặt tiền +Z) + người bán + điểm cửa."""
    items = [
        ("01-quay-thu-ngan", -1.65, 0.65, 1.48, 0.72, 0.0),
        ("02-nguoi-ban", -1.45, 1.22, 0.66, 0.60, 0.0),
        ("03-ma-no-canh-ao-dai", -1.28, -0.80, 0.55, 0.55, 0.0),
        ("04-ma-no-canh-ao-choang", 1.18, -0.70, 0.71, 0.42, 0.0),
        ("05-ke-cuon-vai", -1.55, 3.45, 1.92, 0.88, 0.0),
        ("06-ban-may", 2.00, 0.65, 0.68, 1.18, 0.0),
        ("06-ban-may-ghe", 1.86, 0.65, 0.30, 0.42, 0.0),
        ("07-tu-vai-thap", -2.26, -1.15, 0.72, 1.48, 0.0),
        ("08-guong-thu", 0.35, 3.48, 0.90, 0.54, 0.0),
        ("09-rem-phong-thu", 1.82, 3.02, 1.72, 1.72, 0.0),
    ]
    colliders = []
    named = []
    for iid, bx, by, w, d, ry in items:
        box = [round(bx, 3), round(-by, 3), round(w, 3), round(d, 3), round(ry, 4)]
        colliders.append(box)
        named.append({"id": iid, "box": box})

    aisle_mannequin = (1.18 - 0.30) - (-1.28 + 0.275)
    assert aisle_mannequin >= 1.6, f"Lối đi giữa ma-nơ-canh hẹp: {aisle_mannequin:.2f} m"
    for iid, bx, by, w, d, _ in items:
        dx = max(0.0, abs(bx) - w / 2.0)
        dy = max(0.0, abs(by - Y_FRONT) - d / 2.0)
        dist = math.hypot(dx, dy)
        assert dist >= 1.6, f"Vật {iid} vi phạm vùng trống cửa 1.6 m (dist={dist:.2f})"

    data = {
        "id": "05",
        "name": "Áo Dài - Áo Choàng",
        "lot": {"w": LOT_W, "d": LOT_D, "floors": 2, "floor_h": FLOOR_H, "plinth": PLINTH_H, "roof_pitch_rad": ROOF_PITCH},
        "door": {"x": 0.0, "y": SLAB_Z, "z": round(-Y_FRONT, 3), "w": DOOR_W, "h": DOOR_H, "ry": 0.0},
        "seller": {"id": "02-nguoi-ban", "name": "Cô Thợ May", "x": -1.45, "y": SLAB_Z, "z": -1.22, "ry": 0.0},
        "colliders": colliders,
        "items": named,
    }
    os.makedirs(os.path.dirname(json_path), exist_ok=True)
    with open(json_path, "w", encoding="utf8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    return data


# ------------------------------------------------------------------ 4. XUẤT GLB DRACO & RENDER CYCLES GPU
def count_tris_mats(objs):
    tris = 0
    mats = set()
    for o in objs:
        for p in o.data.polygons:
            tris += max(1, len(p.vertices) - 2)
        for m in o.data.materials:
            if m:
                mats.add(m.name)
    return tris, len(mats)


def export_objs_draco(objs, glb_path):
    os.makedirs(os.path.dirname(glb_path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(
        filepath=os.path.abspath(glb_path),
        export_format="GLB",
        use_selection=True,
        export_image_format="JPEG",
        export_image_quality=88,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
    )


def render_evidence(ext_obj, int_objs, out_dir):
    """Render Cycles GPU đẹp: mặt tiền 3/4 ban ngày, nội thất góc rộng, cận 3 món."""
    os.makedirs(out_dir, exist_ok=True)
    sc = bpy.context.scene
    gpu_name = c3d.gpu(sc, samples=48)
    print("Render GPU:", gpu_name, flush=True)
    sc.render.resolution_x = 1200
    sc.render.resolution_y = 896
    sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "Standard"
    sc.render.image_settings.file_format = "PNG"
    sc.render.film_transparent = False

    w = bpy.data.worlds.new("day_world")
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.98, 0.95, 0.88, 1.0)
    bg.inputs[1].default_value = 0.85
    sc.world = w

    sun_d = bpy.data.lights.new("Sun", "SUN")
    sun_d.energy = 3.0
    sun_d.angle = math.radians(3.0)
    sun = bpy.data.objects.new("Sun", sun_d)
    sun.rotation_euler = (math.radians(48), math.radians(12), math.radians(-35))
    sc.collection.objects.link(sun)

    fill_d = bpy.data.lights.new("Fill", "AREA")
    fill_d.energy = 210.0
    fill_d.size = 4.2
    fill = bpy.data.objects.new("Fill", fill_d)
    fill.location = (0.0, 0.2, 3.05)
    sc.collection.objects.link(fill)

    cam_d = bpy.data.cameras.new("EvCam")
    cam = bpy.data.objects.new("EvCam", cam_d)
    sc.collection.objects.link(cam)
    sc.camera = cam

    def aim(loc, target, lens=36.0):
        cam.location = Vector(loc)
        cam_d.lens = lens
        d = Vector(target) - Vector(loc)
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

    def set_vis(ext_on, int_on):
        ext_obj.hide_render = not ext_on
        for o in int_objs:
            o.hide_render = not int_on

    # 1. Ngoại thất 3/4 ban ngày (khung rộng thấy trọn đỉnh mái & nền vỉa hè + cả 2 ma-nơ-canh)
    set_vis(True, False)
    fill.hide_render = True
    aim((9.6, -14.2, 5.7), (0.20, -0.15, 3.85), lens=32.0)
    sc.render.filepath = os.path.join(out_dir, "render-05-ngoai-34.png")
    bpy.ops.render.render(write_still=True)

    # 2. Nội thất góc rộng (lùi sát cửa nhìn trọn phòng & cả 9 món)
    set_vis(False, True)
    fill.hide_render = False
    aim((0.45, -2.95, 2.25), (-0.15, 1.35, 0.95), lens=23.0)
    sc.render.filepath = os.path.join(out_dir, "render-05-trong-rong.png")
    bpy.ops.render.render(write_still=True)

    # 3. Cận 3 món chính: Quầy + Cô thợ may, 2 Ma-nơ-canh, Bàn may + Máy khâu
    aim((-0.25, -1.65, 1.60), (-1.50, 0.85, 0.98), lens=34.0)
    sc.render.filepath = os.path.join(out_dir, "render-05-can-quay-nguoi-ban.png")
    bpy.ops.render.render(write_still=True)

    aim((-0.05, -3.05, 1.48), (-0.05, -0.75, 0.82), lens=27.0)
    sc.render.filepath = os.path.join(out_dir, "render-05-can-manocanh.png")
    bpy.ops.render.render(write_still=True)

    aim((0.15, -0.65, 1.50), (1.90, 0.65, 0.85), lens=42.0)
    sc.render.filepath = os.path.join(out_dir, "render-05-can-ban-may.png")
    bpy.ops.render.render(write_still=True)


def make_comparison_sheet(render_dir):
    """Ghép so-sanh-05.jpg: concept gốc ngoài/trong cạnh render Cycles GPU."""
    c_ext = r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261205-041354-do-hoa-rubik-3d-concept-5-cua-hang-moi-ngoai-tron\05-ao-dai-ao-choang-ngoai.png"
    c_int = r"E:\CLAUDE CODE\antigravity-viec\ket-qua\20261205-041354-do-hoa-rubik-3d-concept-5-cua-hang-moi-ngoai-tron\05-ao-dai-ao-choang-trong.png"
    r_ext = os.path.join(render_dir, "render-05-ngoai-34.png")
    r_int = os.path.join(render_dir, "render-05-trong-rong.png")
    r_c1 = os.path.join(render_dir, "render-05-can-manocanh.png")
    r_c2 = os.path.join(render_dir, "render-05-can-ban-may.png")

    W, H = 800, 600
    canvas = Image.new("RGB", (W * 2, H * 3), (245, 239, 224))
    pairs = [
        (c_ext, r_ext, "Concept gốc (Ngoài)", "Blender Cycles GPU (05-ngoai)"),
        (c_int, r_int, "Concept gốc (Trong)", "Blender Cycles GPU (05-trong)"),
        (r_c1, r_c2, "Cận: 2 Ma-nơ-canh Áo Dài & Áo Choàng", "Cận: Bàn may & Máy khâu"),
    ]
    font = _load_font(26)
    dr = ImageDraw.Draw(canvas)
    for row, (p_left, p_right, t_left, t_right) in enumerate(pairs):
        for col, (p, txt) in enumerate(((p_left, t_left), (p_right, t_right))):
            im = Image.open(p).convert("RGB").resize((W, H), Image.Resampling.LANCZOS)
            canvas.paste(im, (col * W, row * H))
            dr.rectangle([col * W + 12, row * H + 12, col * W + 540, row * H + 52], fill=(42, 34, 48))
            dr.text((col * W + 22, row * H + 18), txt, font=font, fill=(243, 239, 230))
    out_jpg = os.path.join(render_dir, "so-sanh-05.jpg")
    canvas.save(out_jpg, quality=92)
    return out_jpg


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    render_dir = os.path.join(REPO_ROOT, "blender", "shops", "preview_05")
    for i, a in enumerate(argv):
        if a == "--render-dir" and i + 1 < len(argv):
            render_dir = argv[i + 1]

    bpy.ops.wm.read_factory_settings(use_empty=True)
    sign_path, atlas_path = generate_textures()

    ext_obj = build_exterior(sign_path, atlas_path)
    int_objs = build_interior(atlas_path)

    ext_tris, ext_mats = count_tris_mats([ext_obj])
    int_tris, int_mats = count_tris_mats(int_objs)
    assert ext_tris <= 15000, f"Vượt ngân sách tam giác ngoài: {ext_tris} > 15000"
    assert int_tris <= 30000, f"Vượt ngân sách tam giác trong: {int_tris} > 30000"
    assert ext_mats <= 4, f"Vượt số vật liệu ngoài: {ext_mats} > 4"
    assert int_mats <= 6, f"Vượt số vật liệu trong: {int_mats} > 6"

    glb_ext = os.path.join(OUT_MODEL_DIR, "05-ngoai.glb")
    glb_int = os.path.join(OUT_MODEL_DIR, "05-trong.glb")
    json_path = os.path.join(OUT_MODEL_DIR, "05.json")

    export_objs_draco([ext_obj], glb_ext)
    export_objs_draco(int_objs, glb_int)
    shop_meta = write_shop_json(json_path)

    render_evidence(ext_obj, int_objs, render_dir)
    comp_jpg = make_comparison_sheet(render_dir)

    stats = {
        "ext_tris": ext_tris,
        "ext_mats": ext_mats,
        "ext_kb": round(os.path.getsize(glb_ext) / 1024.0, 1),
        "int_tris": int_tris,
        "int_mats": int_mats,
        "int_kb": round(os.path.getsize(glb_int) / 1024.0, 1),
        "colliders": len(shop_meta["colliders"]),
        "comparison": comp_jpg,
    }
    with open(os.path.join(render_dir, "stats_05.json"), "w", encoding="utf8") as f:
        json.dump(stats, f, ensure_ascii=False, indent=2)
    print("BUILD_05_STATS:", json.dumps(stats, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
