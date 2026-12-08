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

        /// <summary>Ảnh trời Flow 2:1 (Resources/Troi): lặp ngang, kẹp dọc, không mip (lấy mẫu LOD 0), giữ 2048.</summary>
        void OnPreprocessTexture()
        {
            if (!assetPath.StartsWith("Assets/Resources/Troi/")) return;
            var ti = (TextureImporter)assetImporter;
            ti.wrapModeU = UnityEngine.TextureWrapMode.Repeat; ti.wrapModeV = UnityEngine.TextureWrapMode.Clamp;
            ti.mipmapEnabled = false; ti.npotScale = TextureImporterNPOTScale.None; ti.maxTextureSize = 2048;
            ti.textureCompression = TextureImporterCompression.CompressedHQ;
        }
    }
}
