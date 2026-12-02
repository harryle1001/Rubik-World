using System.IO;
using Unity.Netcode;
using Unity.Netcode.Components;
using UnityEditor;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Dựng phần sinh vật biển: vật liệu (shader uốn thân), nhập FBX từ Tools/art/sinhvat.py (nếu có),
    /// prefab mạng SinhVatMang. Gọi từ XayDung.ChiDung.</summary>
    public static class XayDungSinhVat
    {
        const string ThuMuc = "Assets/Resources/SinhVat";

        [MenuItem("Pháo Hạm/Dựng sinh vật biển")]
        public static void Dung()
        {
            Directory.CreateDirectory(ThuMuc);
            AssetDatabase.Refresh();

            // vật liệu: màu nằm trong vertex color (cả lưới dựng bằng mã lẫn FBX)
            var sh = Shader.Find("PhaoHam/SinhVat");
            string pVL = ThuMuc + "/SinhVat.mat";
            if (sh == null) Debug.LogError("[PH] thiếu shader PhaoHam/SinhVat");
            else
            {
                var m = AssetDatabase.LoadAssetAtPath<Material>(pVL);
                if (m == null) { m = new Material(sh); AssetDatabase.CreateAsset(m, pVL); }
                else m.shader = sh;
                EditorUtility.SetDirty(m);
            }

            // vật liệu bóng in hình con vật trên mặt biển
            var shB = Shader.Find("PhaoHam/SinhVatBong");
            if (shB == null) Debug.LogError("[PH] thiếu shader PhaoHam/SinhVatBong");
            else
            {
                string pB = ThuMuc + "/SinhVatBong.mat";
                var mb = AssetDatabase.LoadAssetAtPath<Material>(pB);
                if (mb == null) { mb = new Material(shB); AssetDatabase.CreateAsset(mb, pB); }
                else mb.shader = shB;
                mb.renderQueue = 2950;   // sau mặt nước (2900)
                EditorUtility.SetDirty(mb);
            }

            // FBX (tùy chọn): Blender → Assets/Resources/SinhVat/SV_*.fbx
            int soFbx = 0;
            foreach (var d in SinhVatHinh.Bang)
            {
                string p = $"{ThuMuc}/{d.model}.fbx";
                if (!File.Exists(p)) continue;
                var mi = (ModelImporter)AssetImporter.GetAtPath(p);
                mi.animationType = ModelImporterAnimationType.None;
                mi.importAnimation = false; mi.importCameras = false; mi.importLights = false;
                mi.materialImportMode = ModelImporterMaterialImportMode.None;   // lúc chạy gán SinhVat.mat
                mi.importNormals = ModelImporterNormals.Import;
                mi.isReadable = false;
                mi.SaveAndReimport();
                var go = AssetDatabase.LoadAssetAtPath<GameObject>(p);
                var b = new Bounds(); bool dau = true;
                foreach (var r in go.GetComponentsInChildren<Renderer>()) { if (dau) { b = r.bounds; dau = false; } else b.Encapsulate(r.bounds); }
                Debug.Log($"[PH] sinh vật {d.model}: khung {b.size} (chuẩn dài {d.L} m theo +Z), tâm {b.center}");
                soFbx++;
            }
            if (soFbx == 0) Debug.Log("[PH] chưa có FBX sinh vật — game tự dựng lưới bằng mã (SinhVatHinh)");

            // prefab mạng: megalodon / cá mập tấn công. Máy chủ di chuyển, NetworkTransform đồng bộ đủ 3 trục quay (vọt lên chúc đầu).
            var g = new GameObject("SinhVatMang");
            g.AddComponent<NetworkObject>();
            var nt = g.AddComponent<NetworkTransform>();
            nt.SyncScaleX = false; nt.SyncScaleY = false; nt.SyncScaleZ = false;
            nt.Interpolate = true;
            g.AddComponent<SinhVatMang>();
            string pPf = ThuMuc + "/SinhVatMang.prefab";
            PrefabUtility.SaveAsPrefabAsset(g, pPf);
            Object.DestroyImmediate(g);
            AssetDatabase.SaveAssets();
            AssetDatabase.ImportAsset(pPf, ImportAssetOptions.ForceUpdate);
            var no = AssetDatabase.LoadAssetAtPath<GameObject>(pPf).GetComponent<NetworkObject>();
            Debug.Log($"[PH] prefab SinhVatMang hash {no.PrefabIdHash} · shader {(sh != null ? "OK" : "THIẾU PhaoHam/SinhVat")}");
        }
    }
}
