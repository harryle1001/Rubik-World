"""Kiểm kit đảo theo HOP-DONG-KIT.md.
    blender -b --python Tools/art/kiem_kit.py -- Assets/Resources/Dao
Mỗi FBX: đúng 1 lưới tên = tên file, có màu đỉnh 'Col' (FLOAT_COLOR, CORNER), đúng 1 vật liệu 'Mat_Dat',
tam giác trong ngân sách theo loại, chân vật ở z≈0 (±0,1 m; riêng Dao_SanHo_* / Dao_Ran_* / Dao_Phao_* / Dao_MocChiem_* được chìm tới -6,9 m).
In bảng, thoát 1 nếu có lỗi."""
import bpy, sys, os, glob

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
THU_MUC = ARGS[0] if ARGS else "Assets/Resources/Dao"
NGAN_SACH = {"nho": 1200, "cay": 2600, "vua": 6800, "lon": 11000}
LOAI = {  # tiền tố → hạng ngân sách
    "Dao_Thung": "nho", "Dao_HoaDa": "nho", "Dao_Phao": "nho", "Dao_Co": "nho", "Dao_Dua": "cay", "Dao_Bang": "cay",
    "Dao_Choi": "vua", "Dao_XacTau": "vua", "Dao_SanHo": "vua", "Dao_Ran": "vua", "Dao_Da": "vua",
    "Dao_HaiDang": "lon", "Dao_CauTau": "lon", "Dao_Vach": "lon", "Dao_DaVoi": "lon", "Dao_MocChiem": "vua", "Dao_Cang": "lon",
}

def hang(ten):
    for k, v in sorted(LOAI.items(), key=lambda kv: -len(kv[0])):
        if ten.startswith(k): return v
    return "vua"

loi_tong = 0
dong = []
for f in sorted(glob.glob(os.path.join(THU_MUC, "*.fbx"))):
    ten = os.path.splitext(os.path.basename(f))[0]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=f)
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    loi = []
    if len(meshes) != 1: loi.append(f"{len(meshes)} lưới")
    tri = 0
    for o in meshes:
        me = o.data
        me.calc_loop_triangles(); tri += len(me.loop_triangles)
        ca = me.color_attributes.get("Col")
        if ca is None: loi.append("thiếu Col")
        elif ca.domain != "CORNER" or ca.data_type not in ("FLOAT_COLOR", "BYTE_COLOR"): loi.append(f"Col {ca.domain}/{ca.data_type}")
        mats = [m.name.split(".")[0] for m in me.materials if m]
        if mats != ["Mat_Dat"]: loi.append(f"vật liệu {mats}")
        if o.name.split(".")[0] != ten: loi.append(f"tên lưới {o.name}")
    if meshes:
        zs = [(o.matrix_world @ v.co).z for o in meshes for v in o.data.vertices]
        zmin = min(zs)
        chim = ten.startswith(("Dao_SanHo", "Dao_Ran", "Dao_Phao", "Dao_MocChiem"))
        if (chim and not (-6.9 <= zmin <= 0.1)) or (not chim and abs(zmin) > 0.1): loi.append(f"chân z={zmin:.2f}")
    h = hang(ten)
    if tri > NGAN_SACH[h]: loi.append(f"{tri} tam giác > {NGAN_SACH[h]} ({h})")
    loi_tong += len(loi)
    dong.append(f"{'OK ' if not loi else 'LOI'} {ten:28s} {tri:6d} tg  {'; '.join(loi)}")

print("\n".join(dong) if dong else f"không có FBX trong {THU_MUC}")
print(f"[KIEM-KIT] {len(dong)} file, {loi_tong} lỗi")
sys.exit(1 if loi_tong or not dong else 0)
