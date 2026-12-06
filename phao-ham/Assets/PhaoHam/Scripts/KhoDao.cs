using System.Collections.Generic;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Kho vật thể đảo dựng bằng Blender (Assets/Resources/Dao/Dao_&lt;Loai&gt;_&lt;BienThe&gt;.fbx, hợp đồng Tools/art/HOP-DONG-KIT.md).
    /// Mỗi FBX = 1 lưới màu theo đỉnh (tuyến tính, alpha = lay gió) → được CHÉP vào LuoiMau của đảo (cùng vật liệu Dat, không thêm draw call).
    /// Chưa có FBX của loại nào thì <see cref="Co"/> = false và nơi gọi dùng lại hình dựng bằng mã như cũ.
    /// CHỈ hình ảnh: máy chủ batchmode không gọi tới (va chạm vẫn là lưới thô cố định của TheGioi).</summary>
    internal static class KhoDao
    {
        sealed class Mau { public Vector3[] v; public Color[] c; public int[] t; public float caoDinh, banKinhChan, rong; }

        static Dictionary<string, List<Mau>> kho;

        static void Nap()
        {
            if (kho != null) return;
            kho = new Dictionary<string, List<Mau>>();
            foreach (var m in Resources.LoadAll<Mesh>("Dao"))
            {
                if (!m.isReadable) { Debug.LogWarning($"[KhoDao] {m.name} không bật Read/Write — bỏ qua"); continue; }
                string ten = m.name;
                int cuoi = ten.LastIndexOf('_');
                if (!ten.StartsWith("Dao_") || cuoi <= 4) continue;
                string loai = ten.Substring(0, cuoi);
                var v = m.vertices; var c = m.colors;
                if (c == null || c.Length != v.Length) { c = new Color[v.Length]; for (int i = 0; i < c.Length; i++) c[i] = Color.white; }
                float cao = 0; foreach (var p in v) cao = Mathf.Max(cao, p.y);
                float xMin = 0, xMax = 0; foreach (var p in v) { xMin = Mathf.Min(xMin, p.x); xMax = Mathf.Max(xMax, p.x); }
                float bkc = 0; foreach (var p in v) if (p.y < cao * 0.236f) bkc = Mathf.Max(bkc, new Vector2(p.x, p.z).magnitude);
                if (!kho.TryGetValue(loai, out var ds)) kho[loai] = ds = new List<Mau>();
                ds.Add(new Mau { v = v, c = c, t = m.triangles, caoDinh = cao, banKinhChan = bkc, rong = xMax - xMin });
            }
            foreach (var ds in kho.Values) ds.Sort((a, b) => a.caoDinh.CompareTo(b.caoDinh));   // biến thể xếp từ thấp tới cao
            if (kho.Count > 0) Debug.Log($"[KhoDao] {kho.Count} loại: {string.Join(", ", kho.Keys)}");
        }

        /// <summary>Có ít nhất một biến thể của loại (vd "Dao_Dua").</summary>
        internal static bool Co(string loai) { Nap(); return kho.ContainsKey(loai); }

        internal static int SoBienThe(string loai) { Nap(); return kho.TryGetValue(loai, out var ds) ? ds.Count : 0; }

        /// <summary>Chiều cao gốc (m) của biến thể — để co giãn về kích thước mong muốn.</summary>
        internal static float Cao(string loai, int chon)
        {
            Nap();
            return kho.TryGetValue(loai, out var ds) ? ds[((chon % ds.Count) + ds.Count) % ds.Count].caoDinh : 0;
        }

        /// <summary>Chép biến thể <paramref name="chon"/> (lấy modulo) của loại vào lưới, đặt tại <paramref name="p"/>,
        /// mặt trước (+Z của FBX) quay về hướng (cos <paramref name="xoay"/>, 0, sin <paramref name="xoay"/>) — cùng quy ước CayDua,
        /// co giãn đều <paramref name="tiLe"/>, <paramref name="nghieng"/>: ngả đỉnh về phía mặt trước (rad). Trả về false nếu chưa có loại đó.</summary>
        internal static bool Ve(TheGioi.LuoiMau lm, string loai, int chon, Vector3 p, float xoay, float tiLe, float nghieng = 0)
            => Ve(lm, loai, chon, p, xoay, Vector3.one * tiLe, nghieng);

        /// <summary>Co giãn riêng từng trục (x, z ngang · y cao).</summary>
        internal static bool Ve(TheGioi.LuoiMau lm, string loai, int chon, Vector3 p, float xoay, Vector3 tiLe, float nghieng = 0)
        {
            Nap();
            if (!kho.TryGetValue(loai, out var ds)) return false;
            var m = ds[((chon % ds.Count) + ds.Count) % ds.Count];
            var q = Quaternion.Euler(0, 90f - xoay * Mathf.Rad2Deg, 0) * Quaternion.Euler(nghieng * Mathf.Rad2Deg, 0, 0);
            lm.ChepLuoi(m.v, m.c, m.t, Matrix4x4.TRS(p, q, tiLe));
            return true;
        }

        /// <summary>Đặt sao cho đỉnh cao <paramref name="cao"/> m và bán kính chân <paramref name="banKinh"/> m (cột đá khớp lưới va chạm).</summary>
        internal static bool VeCot(TheGioi.LuoiMau lm, string loai, int chon, Vector3 p, float xoay, float cao, float banKinh, float nghieng = 0)
        {
            Nap();
            if (!kho.TryGetValue(loai, out var ds)) return false;
            var m = ds[((chon % ds.Count) + ds.Count) % ds.Count];
            if (m.caoDinh < 0.01f || m.banKinhChan < 0.01f) return false;
            float ngang = banKinh / m.banKinhChan;
            return Ve(lm, loai, chon, p, xoay, new Vector3(ngang, cao / m.caoDinh, ngang), nghieng);
        }

        /// <summary>Biến thể có chiều cao gốc gần <paramref name="cao"/> nhất (đỡ phải kéo giãn méo).</summary>
        internal static int ChonGanCao(string loai, float cao)
        {
            Nap();
            if (!kho.TryGetValue(loai, out var ds)) return 0;
            int tot = 0;
            for (int i = 1; i < ds.Count; i++) if (Mathf.Abs(ds[i].caoDinh - cao) < Mathf.Abs(ds[tot].caoDinh - cao)) tot = i;
            return tot;
        }

        /// <summary>Mảng vách: kéo cho ngang đúng <paramref name="rong"/> m (trục x của FBX) và cao đúng <paramref name="cao"/> m; bề dày co theo ngang.</summary>
        internal static bool VeVach(TheGioi.LuoiMau lm, string loai, int chon, Vector3 p, float xoay, float rong, float cao)
        {
            Nap();
            if (!kho.TryGetValue(loai, out var ds)) return false;
            var m = ds[((chon % ds.Count) + ds.Count) % ds.Count];
            if (m.rong < 0.01f || m.caoDinh < 0.01f) return false;
            float sx = rong / m.rong;
            return Ve(lm, loai, chon, p, xoay, new Vector3(sx, cao / m.caoDinh, Mathf.Clamp(sx, 0.618f, 1.618f)));
        }

        /// <summary>Như <see cref="Ve"/> nhưng tự co giãn để đỉnh cao đúng <paramref name="caoMuon"/> m.</summary>
        internal static bool VeCao(TheGioi.LuoiMau lm, string loai, int chon, Vector3 p, float xoay, float caoMuon, float nghieng = 0)
        {
            float c = Cao(loai, chon);
            return c > 0.01f && Ve(lm, loai, chon, p, xoay, caoMuon / c, nghieng);
        }

        /// <summary>Huỷ bộ nhớ đệm (Editor: sau khi nhập lại kit).</summary>
        internal static void XoaDem() => kho = null;
    }
}
