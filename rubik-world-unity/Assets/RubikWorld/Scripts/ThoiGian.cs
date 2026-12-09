using UnityEngine;
using UnityEngine.Rendering;

namespace RubikWorld
{
    /// <summary>Giờ trong ngày: GIỜ VÀNG (16:48, nắng xiên ấm từ tây tây nam chiếu vào mặt tiền trường) và ĐÊM (22:00, trăng lam,
    /// đèn đường + cửa sổ vàng ấm #ffd98a, sao tròn mịn). Màu theo Rubik-World-3h/gemini/chi-dao-nghe-thuat.md §3.
    /// Đặt: đèn chính, ánh trời Trilight, sương, bầu trời + mây (biến toàn cục của shader Pháo Hạm), gió lá, đèn phụ.</summary>
    public class ThoiGian : MonoBehaviour
    {
        public static ThoiGian I;
        public static float XaToiDa;     // >0: điện thoại — sương kết thúc trước mặt phẳng cắt xa (không thấy vật hiện ra đột ngột)
        public enum Gio { Vang, Dem }
        public Gio gio = Gio.Vang;
        [Range(0, 1)] public float tron;     // 0 = giờ vàng → 1 = đêm (cho phép chuyển mượt khi quay phim)
        public Light mat;
        public DungCanh canh;
        Material troi;

        struct Bo
        {
            public float cao, phuongVi, cuongDo, bong, may, sangMT, suong0, suong1, dem, den;
            public Color mt, dinh, chan, tint, mauMay, aTroi, aGiua, aDat, suong;
        }
        static Color S(string h) { ColorUtility.TryParseHtmlString(h, out var c); return c; }

        static Bo Mau(Gio g) => g == Gio.Vang
            ? new Bo
            {
                cao = 26, phuongVi = 67.6f, cuongDo = 2.2f, bong = 0.9f, may = 0.2f, sangMT = 1.618f, suong0 = 210, suong1 = 1600, dem = 0, den = 0,
                mt = S("#ffd9ae"), dinh = S("#5c8fd6"), chan = S("#f5dcc0"), tint = new Color(1f, 0.88f, 0.76f, 0.62f), mauMay = S("#fff1e2"),
                aTroi = S("#8296bd"), aGiua = S("#a88f74"), aDat = S("#4a3e30"), suong = S("#ead8c4"),
            }
            : new Bo
            {
                cao = 34, phuongVi = -118, cuongDo = 0.42f, bong = 0.7f, may = 0.24f, sangMT = 0, suong0 = 144, suong1 = 1000, dem = 1, den = 21f,
                mt = S("#b4c6ff"), dinh = S("#1a2a5e"), chan = S("#3a5288"), tint = new Color(0.36f, 0.42f, 0.62f, 0.86f), mauMay = S("#4f5f86"),
                aTroi = S("#3a4a78"), aGiua = S("#28324f"), aDat = S("#10141c"), suong = S("#2c3c64"),
            };

        static Bo Tron(Bo a, Bo b, float t) => new Bo
        {
            cao = Mathf.Lerp(a.cao, b.cao, t), phuongVi = Mathf.LerpAngle(a.phuongVi, b.phuongVi, t), cuongDo = Mathf.Lerp(a.cuongDo, b.cuongDo, t),
            bong = Mathf.Lerp(a.bong, b.bong, t), may = Mathf.Lerp(a.may, b.may, t), sangMT = Mathf.Lerp(a.sangMT, b.sangMT, t),
            suong0 = Mathf.Lerp(a.suong0, b.suong0, t), suong1 = Mathf.Lerp(a.suong1, b.suong1, t), dem = Mathf.Lerp(a.dem, b.dem, t), den = Mathf.Lerp(a.den, b.den, t),
            mt = Color.Lerp(a.mt, b.mt, t), dinh = Color.Lerp(a.dinh, b.dinh, t), chan = Color.Lerp(a.chan, b.chan, t), tint = Color.Lerp(a.tint, b.tint, t),
            mauMay = Color.Lerp(a.mauMay, b.mauMay, t), aTroi = Color.Lerp(a.aTroi, b.aTroi, t), aGiua = Color.Lerp(a.aGiua, b.aGiua, t),
            aDat = Color.Lerp(a.aDat, b.aDat, t), suong = Color.Lerp(a.suong, b.suong, t),
        };

        void Awake()
        {
            I = this;
            troi = Resources.Load<Material>("VatLieu/BauTroi");
            if (troi != null)
            {
                RenderSettings.skybox = troi;
                Shader.SetGlobalTexture("_PH_TexTroi", troi.GetTexture("_PH_TexTroi"));
            }
            RenderSettings.fog = true; RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.defaultReflectionMode = DefaultReflectionMode.Skybox;
            Shader.SetGlobalVector("_PH_Gio", new Vector4(0.8f, 0.6f, 0.786f, 0));
            Shader.SetGlobalFloat("_PH_Mua", 0);
            Shader.SetGlobalFloat("_PH_SoTau", 0);
        }

        public void Dat(Gio g) { gio = g; tron = g == Gio.Dem ? 1 : 0; }

        void Update()
        {
            var c = Tron(Mau(Gio.Vang), Mau(Gio.Dem), tron);
            if (mat == null) mat = RenderSettings.sun;
            if (mat != null)
            {
                mat.transform.rotation = Quaternion.Euler(c.cao, c.phuongVi, 0);
                mat.color = c.mt;
                mat.intensity = c.cuongDo;
                mat.shadowStrength = c.bong;
            }
            RenderSettings.ambientSkyColor = c.aTroi;
            RenderSettings.ambientEquatorColor = c.aGiua;
            RenderSettings.ambientGroundColor = c.aDat;
            RenderSettings.fogColor = c.suong;
            RenderSettings.fogStartDistance = XaToiDa > 0 ? Mathf.Min(c.suong0, XaToiDa * 0.382f) : c.suong0;
            RenderSettings.fogEndDistance = XaToiDa > 0 ? Mathf.Min(c.suong1, XaToiDa * 0.96f) : c.suong1;
            Vector3 toi = mat != null ? -mat.transform.forward : Vector3.up;
            Shader.SetGlobalFloat("_PH_May", c.may);
            Shader.SetGlobalVector("_PH_MatTroi", new Vector4(toi.x, toi.y, toi.z, c.sangMT));
            Shader.SetGlobalColor("_PH_MauMatTroi", c.mt * Mathf.Min(c.cuongDo, 1.6f) * (1 - c.dem * 0.8f));
            Shader.SetGlobalColor("_PH_TroiDinh", c.dinh);
            Shader.SetGlobalColor("_PH_TroiChan", c.chan);
            Shader.SetGlobalVector("_PH_TroiTint", new Vector4(c.tint.r, c.tint.g, c.tint.b, c.tint.a));
            Shader.SetGlobalColor("_PH_MauMay", c.mauMay);
            Shader.SetGlobalFloat("_RW_Dem", c.dem);
            Shader.SetGlobalVector("_RW_Trang", new Vector4(toi.x, toi.y, toi.z, 1));
            Shader.SetGlobalVector("_RW_Gio", new Vector4(0.8f, 0.6f, 1.0f, Time.time));
            if (canh != null)
                foreach (var d in canh.Den) if (d) { d.intensity = c.den; d.enabled = c.den > 0.05f; }
        }
    }
}
