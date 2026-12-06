using UnityEditor;

namespace PhaoHam
{
    /// <summary>Kit đảo Blender (Assets/Resources/Dao/*.fbx, hợp đồng Tools/art/HOP-DONG-KIT.md): KhoDao đọc đỉnh/màu lúc chạy
    /// nên lưới phải bật Read/Write; không nhập vật liệu (lưới được chép vào LuoiMau dùng chung VatLieu/Dat).</summary>
    class NhapKitDao : AssetPostprocessor
    {
        void OnPreprocessModel()
        {
            if (!assetPath.StartsWith("Assets/Resources/Dao/")) return;
            var mi = (ModelImporter)assetImporter;
            mi.isReadable = true;
            mi.materialImportMode = ModelImporterMaterialImportMode.None;
            mi.animationType = ModelImporterAnimationType.None;
            mi.importAnimation = false; mi.importCameras = false; mi.importLights = false; mi.importBlendShapes = false;
            mi.meshCompression = ModelImporterMeshCompression.Off;
            mi.importNormals = ModelImporterNormals.Calculate;   // LuoiMau tự tính lại pháp tuyến khi gộp
        }
    }
}
