using UnityEngine;
using UnityEngine.Rendering;

namespace PhaoHam
{
    /// <summary>Vòng sóng dâng lan ra trên mặt biển (cá voi đổ xuống nước, megalodon vọt lên/cắn).
    /// Lưới vành khăn dùng vật liệu "Vong" có sẵn, nở rộng và mờ dần rồi tự hủy. Chỉ máy có hình.</summary>
    public class VongSong : MonoBehaviour
    {
        static Mesh luoi;
        float t0, giay, r0, r1, dam;
        MeshRenderer mr;
        MaterialPropertyBlock mpb;

        public static void Tao(Vector3 p, float r0, float r1, float giay, float dam)
        {
            if (Application.isBatchMode) return;
            var vl = HieuUng.VatLieu("Vong");
            if (vl == null) return;
            if (luoi == null) luoi = TaoLuoi();
            var g = new GameObject("VongSong");
            g.transform.position = new Vector3(p.x, 0, p.z);
            g.AddComponent<MeshFilter>().sharedMesh = luoi;
            var mr = g.AddComponent<MeshRenderer>();
            mr.sharedMaterial = vl;
            mr.shadowCastingMode = ShadowCastingMode.Off; mr.receiveShadows = false;
            var v = g.AddComponent<VongSong>();
            v.t0 = Time.time; v.giay = Mathf.Max(giay, 0.1f); v.r0 = r0; v.r1 = r1; v.dam = dam; v.mr = mr;
            v.mpb = new MaterialPropertyBlock();
            v.Update();
        }

        /// <summary>Vành khăn bán kính 0,764…1 (uv.y 0 trong → 1 ngoài: vật liệu "Vong" mờ hai mép).</summary>
        static Mesh TaoLuoi()
        {
            const int N = 48;
            var v = new Vector3[N * 2]; var uv = new Vector2[N * 2]; var c = new Color[N * 2]; var t = new int[N * 6];
            for (int i = 0; i < N; i++)
            {
                float a = 2 * Mathf.PI * i / N, x = Mathf.Cos(a), z = Mathf.Sin(a);
                v[i * 2] = new Vector3(x, 0, z) * 0.764f; v[i * 2 + 1] = new Vector3(x, 0, z);
                uv[i * 2] = new Vector2(i / (float)N, 0); uv[i * 2 + 1] = new Vector2(i / (float)N, 1);
                c[i * 2] = c[i * 2 + 1] = Color.white;
                int j = (i + 1) % N, k = i * 6;
                t[k] = i * 2; t[k + 1] = j * 2; t[k + 2] = i * 2 + 1;
                t[k + 3] = j * 2; t[k + 4] = j * 2 + 1; t[k + 5] = i * 2 + 1;
            }
            var m = new Mesh { name = "VongSong", vertices = v, uv = uv, colors = c, triangles = t };
            m.RecalculateBounds();
            return m;
        }

        void Update()
        {
            float u = (Time.time - t0) / giay;
            if (u >= 1) { Destroy(gameObject); return; }
            float r = Mathf.Lerp(r0, r1, 1 - (1 - u) * (1 - u));
            var p = transform.position;
            transform.position = new Vector3(p.x, SongBien.Cao(p.x, p.z) + 0.42f, p.z);
            transform.localScale = new Vector3(r, 1, r);
            mpb.SetColor("_Mau", new Color(0.96f, 0.99f, 1f, dam * (1 - u) * (1 - u)));
            mr.SetPropertyBlock(mpb);
        }
    }

    /// <summary>Đàn cá nhỏ ở vùng nước nông quanh đảo: bóng cá thon sẫm lượn thành đàn ngay dưới mặt nước
    /// + đốm nắng lấp lánh trên lưng cá. Dùng hai hệ hạt điều khiển bằng tay (SetParticles), không mô phỏng → rẻ.
    /// Tàu chạy ngang qua thì đàn tản ra. Chỉ máy có hình; không đồng bộ mạng.</summary>
    public class DanCaNho
    {
        readonly GameObject goc;
        readonly ParticleSystem psBong, psSang;
        readonly ParticleSystem.Particle[] bufBong, bufSang;
        readonly Vector3[] lech;
        readonly float[] pha;
        readonly int so, chiSo;
        Vector3 tam, tamMuc;
        float goc0, tan = 1, yaw;
        int dao = -1;
        float henDoi;

        public DanCaNho(Transform cha, int so, int chiSo)
        {
            this.so = so; this.chiSo = chiSo;
            goc = new GameObject("DanCaNho_" + chiSo);
            goc.transform.SetParent(cha, false);
            psBong = TaoHe("Bong", HieuUng.VatLieu("HatMo"), ParticleSystemRenderMode.HorizontalBillboard);
            psSang = TaoHe("Sang", HieuUng.VatLieu("HatCong"), ParticleSystemRenderMode.Billboard);
            bufBong = new ParticleSystem.Particle[so]; bufSang = new ParticleSystem.Particle[so];
            lech = new Vector3[so]; pha = new float[so];
            var rnd = new System.Random(4236 + chiSo * 17);
            for (int i = 0; i < so; i++)
            {
                // phân bố trong elip dẹt (đàn kéo dài theo hướng bơi)
                float a = (float)rnd.NextDouble() * Mathf.PI * 2, r = Mathf.Sqrt((float)rnd.NextDouble());
                lech[i] = new Vector3(Mathf.Cos(a) * r * 2.618f, 0, Mathf.Sin(a) * r * 4.236f);
                pha[i] = (float)rnd.NextDouble() * 100;
            }
            goc0 = chiSo * 2.4f;
            goc.SetActive(false);
        }

        ParticleSystem TaoHe(string ten, Material vl, ParticleSystemRenderMode kieu)
        {
            var g = new GameObject(ten);
            g.transform.SetParent(goc.transform, false);
            var ps = g.AddComponent<ParticleSystem>();
            ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
            var mn = ps.main;
            mn.loop = true; mn.playOnAwake = false; mn.simulationSpace = ParticleSystemSimulationSpace.World;
            mn.maxParticles = so; mn.startLifetime = 1000; mn.startSpeed = 0; mn.gravityModifier = 0;
            mn.startSize3D = kieu == ParticleSystemRenderMode.HorizontalBillboard;
            var em = ps.emission; em.enabled = false;
            var sh = ps.shape; sh.enabled = false;
            var r = g.GetComponent<ParticleSystemRenderer>();
            r.renderMode = kieu; r.sharedMaterial = vl;
            r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = false;
            r.alignment = ParticleSystemRenderSpace.World;
            ps.Play();
            return ps;
        }

        public void An() { if (goc.activeSelf) goc.SetActive(false); dao = -1; }

        public void CapNhat(float dt, Vector3 viTriCam, Vector3 tieuDiem)
        {
            var ds = TheGioi.I.daos;
            // chọn đảo thứ `chiSo` gần tiêu điểm nhất (đổi mỗi 26 s)
            if (dao < 0 || dao >= ds.Count || Time.time > henDoi)
            {
                int tot = -1, nhi = -1; float d1 = float.MaxValue, d2 = float.MaxValue;
                for (int i = 0; i < ds.Count; i++)
                {
                    float d = (ds[i].tam - tieuDiem).sqrMagnitude;
                    if (d < d1) { d2 = d1; nhi = tot; d1 = d; tot = i; } else if (d < d2) { d2 = d; nhi = i; }
                }
                int moi = chiSo == 0 || nhi < 0 ? tot : nhi;
                if (moi != dao) { dao = moi; tam = Vector3.zero; }
                henDoi = Time.time + 26;
            }
            var dd = ds[dao];
            // tâm đàn bơi vòng trong vành nước nông sát bờ
            float R = dd.r + 9 + chiSo * 4.236f;
            goc0 += 1.618f / R * dt;
            tamMuc = dd.tam + new Vector3(Mathf.Cos(goc0), 0, Mathf.Sin(goc0)) * R; tamMuc.y = 0;
            if ((tamMuc - viTriCam).magnitude > 420) { if (goc.activeSelf) goc.SetActive(false); return; }
            if (!goc.activeSelf) { goc.SetActive(true); tam = Vector3.zero; }
            if (tam == Vector3.zero) tam = tamMuc;
            Vector3 buoc = tamMuc - tam;
            tam += buoc * (1 - Mathf.Exp(-dt * 1.618f));
            if (buoc.sqrMagnitude > 0.01f) yaw = Mathf.LerpAngle(yaw, Mathf.Atan2(buoc.x, buoc.z) * Mathf.Rad2Deg, dt * 2.618f);

            // tàu đi gần → đàn tản rộng và lặn mờ đi
            float gan = float.MaxValue;
            foreach (var s in ShipNet.TatCa)
                if (s != null && s.IsSpawned) gan = Mathf.Min(gan, (s.transform.position - tam).magnitude - s.S.L * 0.5f);
            float tanMuc = 1 + 1.618f * Mathf.Clamp01(1 - gan / 26f);
            tan = Mathf.Lerp(tan, tanMuc, 1 - Mathf.Exp(-dt * 2.618f));

            var q = Quaternion.Euler(0, yaw, 0);
            float t = Time.time;
            for (int i = 0; i < so; i++)
            {
                float ph = pha[i];
                Vector3 lo = lech[i] * tan + new Vector3(Mathf.Sin(t * 0.618f + ph) * 0.62f, 0, Mathf.Sin(t * 0.382f + ph * 1.3f) * 0.9f);
                Vector3 p = tam + q * lo;
                p.y = SongBien.Cao(p.x, p.z) + 0.12f;
                float huong = yaw + Mathf.Sin(t * 1.618f + ph) * 16;
                float mo = Mathf.Clamp01(1.618f - tan * 0.618f);
                bufBong[i].position = p;
                bufBong[i].startSize3D = new Vector3(0.62f, 0.26f, 1);
                bufBong[i].rotation = huong - 90;
                bufBong[i].startColor = new Color(0.02f, 0.11f, 0.15f, 0.42f * mo);
                bufBong[i].remainingLifetime = bufBong[i].startLifetime = 1000;
                // đốm lấp lánh: lóe lên ngắn khi lưng cá nghiêng bắt nắng
                float lap = Mathf.Pow(Mathf.Max(0, Mathf.Sin(t * 6.854f + ph * 7)), 26);
                bufSang[i].position = p + Vector3.up * 0.06f;
                bufSang[i].startSize = 0.42f + lap * 0.62f;
                bufSang[i].startColor = new Color(0.9f, 0.97f, 1f, lap * mo);
                bufSang[i].remainingLifetime = bufSang[i].startLifetime = 1000;
            }
            psBong.SetParticles(bufBong, so);
            psSang.SetParticles(bufSang, so);
        }
    }
}
