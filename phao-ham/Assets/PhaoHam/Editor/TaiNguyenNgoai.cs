using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Gói Asset Store đã nhập (ngoài git): đổi vật liệu Built-in (Standard / Legacy Diffuse) sang URP Lit,
    /// rồi lập danh mục Resources/BangTaiNguyen.asset cho TrangTriNgoai. Gọi từ XayDung.ChiDung hoặc menu.</summary>
    public static class TaiNguyenNgoai
    {
        static readonly string[] ThuMucGoi =
            { "Assets/AdobeMano", "Assets/SkyIsland_Pack_Free_01", "Assets/GolemKin", "Assets/FreeCharacter",
              "Assets/Stylized Sea Chest", "Assets/Sat Productions" };

        // tên prefab (chứa) → nhóm
        static readonly string[] DoBo =
            { "Barrel_01", "Crate_01", "Chest_01", "Campfire_01", "Bucket_01", "Water Jug_01", "Cannon ball_01",
              "Coconut", "SeaChest.prefab", "Gold Chest", "SkyIslandPackFree01_Barrel_A01", "SkyIslandPackFree01_TreasureChest_A01",
              "SkyIslandPackFree01_TreasureChest_B01", "SkyIslandPackFree01_ShipAnchor_A01", "SkyIslandPackFree01_CannonWheeled_A01" };
        static readonly string[] DiemNhan =
            { "Shipwreck_01", "Pirate Tower_01", "SkyIslandPackFree01_WoodenWatchtower_A01", "SkyIslandPackFree01_WoodenPier_A01",
              "SkyIslandPackFree01_Rowboat_A01", "SkyIslandPackFree01_PirateFlag_A01" };
        static readonly string[] ThuyThu = { "Lumberjack1", "Lumberjack2", "Lumberjack3" };

        [MenuItem("Pháo Hạm/Tài nguyên ngoài (URP + danh mục)")]
        public static void Chay()
        {
            var co = ThuMucGoi.Where(AssetDatabase.IsValidFolder).ToArray();
            int doi = ChuyenURP(co);
            var bang = AssetDatabase.LoadAssetAtPath<BangTaiNguyen>("Assets/Resources/BangTaiNguyen.asset");
            if (bang == null)
            {
                if (co.Length == 0) { Debug.Log("[PH] tài nguyên ngoài: không có gói Asset Store nào → bỏ qua"); return; }
                bang = ScriptableObject.CreateInstance<BangTaiNguyen>();
                AssetDatabase.CreateAsset(bang, "Assets/Resources/BangTaiNguyen.asset");
            }
            var pfs = co.Length == 0 ? new string[0] : AssetDatabase.FindAssets("t:Prefab", co).Select(AssetDatabase.GUIDToAssetPath).ToArray();
            GameObject[] Lay(string[] ten) => ten.Select(t => pfs.FirstOrDefault(p => Path.GetFileName(p).Contains(t)))
                                                 .Where(p => p != null).Distinct()
                                                 .Select(AssetDatabase.LoadAssetAtPath<GameObject>).Where(g => g != null).ToArray();
            bang.doBo = Lay(DoBo); bang.diemNhan = Lay(DiemNhan); bang.thuyThu = Lay(ThuyThu);
            EditorUtility.SetDirty(bang);
            AssetDatabase.SaveAssets();
            Debug.Log($"[PH] tài nguyên ngoài: {co.Length} gói, đổi URP {doi} vật liệu · đồ bờ {bang.doBo.Length} · điểm nhấn {bang.diemNhan.Length} · thủy thủ {bang.thuyThu.Length}");
        }

        /// <summary>Standard / Standard (Specular) / Legacy Diffuse / Mobile Diffuse → Universal Render Pipeline/Lit, giữ texture + màu.</summary>
        static int ChuyenURP(string[] thuMuc)
        {
            if (thuMuc.Length == 0) return 0;
            var lit = Shader.Find("Universal Render Pipeline/Lit");
            if (lit == null) return 0;
            int n = 0;
            foreach (var g in AssetDatabase.FindAssets("t:Material", thuMuc))
            {
                var duong = AssetDatabase.GUIDToAssetPath(g);
                var m = AssetDatabase.LoadAssetAtPath<Material>(duong);
                if (m == null || m.shader == null) continue;
                string sh = m.shader.name;
                bool cu = sh == "Standard" || sh == "Standard (Specular setup)" || sh.StartsWith("Legacy Shaders/") ||
                          sh.StartsWith("Mobile/") || sh == "Hidden/InternalErrorShader";
                if (!cu) continue;
                Texture tex = m.HasProperty("_MainTex") ? m.GetTexture("_MainTex") : null;
                Color mau = m.HasProperty("_Color") ? m.GetColor("_Color") : Color.white;
                Texture nor = m.HasProperty("_BumpMap") ? m.GetTexture("_BumpMap") : null;
                Texture em = m.HasProperty("_EmissionMap") ? m.GetTexture("_EmissionMap") : null;
                Color emMau = m.HasProperty("_EmissionColor") ? m.GetColor("_EmissionColor") : Color.black;
                float kl = m.HasProperty("_Metallic") ? m.GetFloat("_Metallic") : 0;
                float min = m.HasProperty("_Glossiness") ? m.GetFloat("_Glossiness") : 0.382f;
                bool emBat = m.IsKeywordEnabled("_EMISSION");
                m.shader = lit;
                if (tex) m.SetTexture("_BaseMap", tex);
                m.SetColor("_BaseColor", mau);
                if (nor) { m.SetTexture("_BumpMap", nor); m.EnableKeyword("_NORMALMAP"); }
                m.SetFloat("_Metallic", kl);
                m.SetFloat("_Smoothness", Mathf.Min(min, 0.618f));
                if (emBat || em) { if (em) m.SetTexture("_EmissionMap", em); m.SetColor("_EmissionColor", emMau); m.EnableKeyword("_EMISSION"); }
                m.enableInstancing = true;
                EditorUtility.SetDirty(m);
                n++;
            }
            AssetDatabase.SaveAssets();
            return n;
        }
    }
}
