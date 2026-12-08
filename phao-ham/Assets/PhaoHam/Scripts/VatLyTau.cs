using Unity.Netcode;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Trạng thái chuyển động của một con tàu (mặt phẳng biển). Máy chủ mô phỏng bản gốc;
    /// máy khách dự đoán tàu của mình bằng đúng hàm <see cref="VatLyTau.Buoc"/> rồi hòa giải.</summary>
    public struct TrangThaiDC : INetworkSerializable
    {
        public Vector2 viTri;   // (x, z) thế giới
        public float huong;     // góc mũi tàu (độ, quanh trục Y)
        public float tocDo;     // m/s dọc mũi (âm = lùi)
        public float troi;      // m/s ngang thân (dương = trôi sang phải)
        public float quay;      // tốc độ quay thực (độ/s)
        public float lai;       // bánh lái thực −1..1
        public float may;       // số máy thực −0,382..1 (chuyển dần theo chuông máy)

        public void NetworkSerialize<T>(BufferSerializer<T> s) where T : IReaderWriter
        {
            s.SerializeValue(ref viTri); s.SerializeValue(ref huong);
            s.SerializeValue(ref tocDo); s.SerializeValue(ref troi); s.SerializeValue(ref quay);
            s.SerializeValue(ref lai); s.SerializeValue(ref may);
        }

        public Vector3 ViTri3 => new Vector3(viTri.x, 0, viTri.y);
        public Vector3 Truoc => Quaternion.Euler(0, huong, 0) * Vector3.forward;
        public Vector3 Phai => Quaternion.Euler(0, huong, 0) * Vector3.right;
        /// <summary>Vận tốc thế giới (gồm cả phần trôi ngang).</summary>
        public Vector3 VanToc => Truoc * tocDo + Phai * troi;

        public static TrangThaiDC Tu(Transform t)
        {
            var p = t.position;
            return new TrangThaiDC { viTri = new Vector2(p.x, p.z), huong = t.eulerAngles.y };
        }

        /// <summary>a − b (góc lấy đường ngắn nhất).</summary>
        public static TrangThaiDC Hieu(in TrangThaiDC a, in TrangThaiDC b) => new TrangThaiDC
        {
            viTri = a.viTri - b.viTri, huong = Mathf.DeltaAngle(b.huong, a.huong),
            tocDo = a.tocDo - b.tocDo, troi = a.troi - b.troi, quay = a.quay - b.quay, lai = a.lai - b.lai, may = a.may - b.may,
        };

        public void Cong(in TrangThaiDC d)
        {
            viTri += d.viTri; huong = Mathf.Repeat(huong + d.huong, 360);
            tocDo += d.tocDo; troi += d.troi; quay += d.quay; lai += d.lai; may += d.may;
        }

        public static TrangThaiDC Lerp(in TrangThaiDC a, in TrangThaiDC b, float t) => new TrangThaiDC
        {
            viTri = Vector2.LerpUnclamped(a.viTri, b.viTri, t), huong = Mathf.LerpAngle(a.huong, b.huong, t),
            tocDo = Mathf.LerpUnclamped(a.tocDo, b.tocDo, t), troi = Mathf.LerpUnclamped(a.troi, b.troi, t),
            quay = Mathf.LerpUnclamped(a.quay, b.quay, t), lai = Mathf.LerpUnclamped(a.lai, b.lai, t), may = Mathf.LerpUnclamped(a.may, b.may, t),
        };
    }

    /// <summary>Một gói trạng thái máy chủ gửi khách: thời điểm mô phỏng + trạng thái + nhập liệu đã xử lý (để hòa giải).</summary>
    public struct GoiDC : INetworkSerializable
    {
        public double t;        // Time.fixedTimeAsDouble của máy chủ
        public TrangThaiDC s;
        public ushort ack;      // số thứ tự nhập liệu mới nhất máy chủ đang dùng
        public byte buoc;       // số bước vật lý máy chủ đã chạy với nhập liệu đó
        public byte doiCho;     // tăng mỗi lần máy chủ đặt thẳng vị trí (hồi sinh, dịch chuyển) → khách nhảy thẳng, không nội suy trượt
        public sbyte laiKhoa;   // bánh lái kẹt −100..100 · KhongKhoa = không kẹt
        public float tocMax, quayMax, giaToc;   // thông số đang hiệu lực (tăng tốc, hỏng máy, thủng…) để khách dự đoán khớp
        public const sbyte KhongKhoa = sbyte.MinValue;
        public void NetworkSerialize<T>(BufferSerializer<T> b) where T : IReaderWriter
        {
            b.SerializeValue(ref t); b.SerializeValue(ref ack); b.SerializeValue(ref buoc);
            b.SerializeValue(ref doiCho); b.SerializeValue(ref laiKhoa);
            b.SerializeValue(ref tocMax); b.SerializeValue(ref quayMax); b.SerializeValue(ref giaToc);
            s.NetworkSerialize(b);
        }
    }

    /// <summary>Vật lý tàu buồm hoạt hình — hàm thuần, chạy y hệt ở máy chủ và máy khách (dự đoán).
    /// Mọi hằng số theo φ.</summary>
    public static class VatLyTau
    {
        public const float LuiToiDa = 0.382f;      // lùi tối đa 38,2% tốc độ
        public const float TgDoiMay = 1.618f;      // chuông máy: từ dừng → hết máy mất 1,618 s (mỗi nấc ~0,4 s)
        public const float TocDoBanhLai = 2.618f;  // bánh lái thực đuổi theo lệnh: hết lái trong 0,382 s
        public const float CanNgang = 1.618f;      // sống tàu cản trôi ngang (1/s): trôi tắt sau ~0,6 s
        public const float NayDao = 0.236f;        // nảy nhẹ khi chạm bờ
        public const float MaSatBo = 0.382f;       // cọ bờ mất tốc (1/s)

        /// <summary>Một bước vật lý. <paramref name="ga"/>: nấc máy −1..4; <paramref name="lai"/>: lệnh lái −1..1.</summary>
        public static void Buoc(ref TrangThaiDC st, int ga, float lai, ThongSo S, float dt, ShipNet tauNay)
        {
            // 1) chuông máy: số máy thực chuyển dần về nấc được đặt
            float mayMuc = ga >= 0 ? Mathf.Clamp(ga, 0, 4) / 4f : -LuiToiDa;
            st.may = Mathf.MoveTowards(st.may, mayMuc, dt / TgDoiMay);

            // 2) gia tốc / giảm tốc mềm theo đường cong (nhanh lúc đầu, êm khi gần tốc độ đích)
            float muc = S.tocDo * st.may;
            float chenh = muc - st.tocDo;
            float mem = Mathf.SmoothStep(0.236f, 1f, Mathf.Clamp01(Mathf.Abs(chenh) / (S.tocDo * 0.382f)));
            bool thaTroi = Mathf.Abs(muc) < Mathf.Abs(st.tocDo) && muc * st.tocDo >= 0;   // giảm máy cùng chiều: chỉ nước cản
            float a = S.giaToc * mem;
            if (thaTroi) a *= 0.618f;
            if (muc < 0 && st.tocDo <= 0.01f) a *= 0.618f;                                // lùi: chậm và nặng
            st.tocDo = Mathf.MoveTowards(st.tocDo, muc, a * dt);

            // 3) bánh lái + quán tính quay; bán kính quay tăng theo tốc độ
            st.lai = Mathf.MoveTowards(st.lai, Mathf.Clamp(lai, -1, 1), TocDoBanhLai * dt);
            float v = Mathf.Abs(st.tocDo), vMax = Mathf.Max(S.tocDo, 0.1f);
            float hieuLuc = Mathf.Max(0.236f, Mathf.Clamp01(v / (vMax * 0.618f)));          // đứng yên vẫn xoay nhẹ (chân vịt)
            hieuLuc *= 1 - 0.236f * Mathf.Clamp01((v - vMax * 0.618f) / (vMax * 0.382f));   // chạy hết máy: vòng quay rộng hơn
            float quayMuc = S.quay * st.lai * hieuLuc * (st.tocDo >= -0.01f ? 1 : -1);
            float tcQuay = 0.382f * Mathf.Sqrt(S.L / 26f);                                    // tàu to quán tính quay lớn
            st.quay = Mathf.Lerp(st.quay, quayMuc, 1 - Mathf.Exp(-dt / tcQuay));

            // 4) xoay thân: vận tốc thế giới giữ nguyên → tách lại theo hướng mới ⇒ trôi ngang khi bẻ lái
            float d = st.quay * dt * Mathf.Deg2Rad;
            float c = Mathf.Cos(d), s = Mathf.Sin(d);
            float doc = st.tocDo * c + st.troi * s;
            float ngang = -st.tocDo * s + st.troi * c;
            st.huong = Mathf.Repeat(st.huong + st.quay * dt, 360);
            st.tocDo = doc;
            st.troi = ngang * Mathf.Exp(-CanNgang * dt);

            // 5) dịch chuyển + va chạm êm
            Vector3 truoc = st.Truoc, phai = st.Phai;
            Vector3 vel = truoc * st.tocDo + phai * st.troi;
            Vector3 cu = st.ViTri3;
            Vector3 moi = cu + vel * dt;

            if (ChamDao(moi, truoc, vel, S, out Vector3 n))
            {
                float vn = Vector3.Dot(vel, n);
                if (vn < 0) vel -= n * vn * (1 + NayDao);           // bỏ phần lao vào bờ, giữ phần trượt dọc
                vel *= 1 - MaSatBo * dt;
                moi = cu + vel * dt;
                if (ChamDao(moi, truoc, vel, S, out Vector3 n2))
                {
                    moi = cu + n2 * (1.618f * dt);                   // vẫn kẹt (mũi đang xoay vào bờ): nhích ra 1,6 m/s
                    vel *= 0.618f;
                }
            }

            if (tauNay != null)
                foreach (var o in ShipNet.TatCa)
                {
                    if (o == tauNay || o.S == null || o.chim.Value) continue;
                    Vector3 kc = moi - o.ViTriMoPhong; kc.y = 0;
                    float r = (S.L + o.S.L) * 0.2f;
                    float m = kc.magnitude;
                    if (m >= r || m < 1e-3f) continue;
                    Vector3 nn = kc / m;
                    moi += nn * (r - m) * 0.5f * (1 - Mathf.Exp(-dt * 6.18f));   // đẩy nhau ra từ từ, không giật
                    float vn = Vector3.Dot(vel, nn);
                    if (vn < 0) vel -= nn * vn;
                    vel *= 1 - 0.236f * dt;
                }

            float gioiHan = BangTau.NuaBanDo - S.L;
            if (Mathf.Abs(moi.x) > gioiHan) { moi.x = Mathf.Clamp(moi.x, -gioiHan, gioiHan); vel.x = 0; }
            if (Mathf.Abs(moi.z) > gioiHan) { moi.z = Mathf.Clamp(moi.z, -gioiHan, gioiHan); vel.z = 0; }

            st.viTri = new Vector2(moi.x, moi.z);
            st.tocDo = Vector3.Dot(vel, truoc);
            st.troi = Vector3.Dot(vel, phai);
        }

        /// <summary>Kiểm tra mũi / giữa / đuôi tàu có chạm đảo; trả về pháp tuyến bờ (mặt phẳng ngang).</summary>
        static bool ChamDao(Vector3 tam, Vector3 truoc, Vector3 vel, ThongSo S, out Vector3 n)
        {
            n = Vector3.zero;
            float r = S.B * 0.5f;
            Vector3 goc = new Vector3(tam.x, 0.5f, tam.z);
            bool cham = false;
            for (int i = -1; i <= 1; i++)
            {
                Vector3 p = goc + truoc * (S.L * 0.45f * i);
                if (!Physics.CheckSphere(p, r, TheGioi.LopDao, QueryTriggerInteraction.Ignore)) continue;
                cham = true;
                n += PhapTuyen(goc, p, vel, r);
            }
            if (!cham) return false;
            n.y = 0;
            if (n.sqrMagnitude < 1e-6f) n = vel.sqrMagnitude > 1e-4f ? -vel.normalized : -truoc;
            n.y = 0; n.Normalize();
            return true;
        }

        static Vector3 PhapTuyen(Vector3 goc, Vector3 p, Vector3 vel, float r)
        {
            Vector3 h = vel; h.y = 0;
            if (h.sqrMagnitude > 1e-4f)
            {
                h.Normalize();
                if (Physics.Raycast(p - h * r * 1.618f, h, out var hit, r * 3.236f, TheGioi.LopDao, QueryTriggerInteraction.Ignore))
                    return Phang(hit.normal);
            }
            Vector3 ra = p - goc; ra.y = 0;
            if (ra.sqrMagnitude > 1e-4f)
            {
                float dai = ra.magnitude; ra /= dai;
                if (Physics.Raycast(goc, ra, out var hit, dai + r, TheGioi.LopDao, QueryTriggerInteraction.Ignore))
                    return Phang(hit.normal);
                return -ra;
            }
            return h.sqrMagnitude > 1e-4f ? -h : Vector3.zero;
        }

        static Vector3 Phang(Vector3 v) { v.y = 0; return v.sqrMagnitude > 1e-6f ? v.normalized : Vector3.zero; }
    }

    /// <summary>Chiều cao mặt biển — đúng công thức sóng Gerstner trong Shaders/Nuoc.shader (3 con sóng),
    /// để tàu nhấp nhô khớp với nước nhìn thấy.</summary>
    public static class SongBien
    {
        // (hướng x, hướng z, độ dốc, bước sóng) — giống hệt shader
        static readonly Vector4[] Song =
        {
            new Vector4(1f, 0.618f, 0.10f, 68f),
            new Vector4(-0.382f, 1f, 0.08f, 42f),
            new Vector4(0.618f, -0.8f, 0.06f, 26f),
        };
        static readonly Vector2[] huong = new Vector2[3];
        static readonly float[] k = new float[3], c = new float[3];
        static float bienDo = 1, hetHan = -1;
        static Material vl;

        static SongBien()
        {
            for (int i = 0; i < Song.Length; i++)
            {
                huong[i] = new Vector2(Song[i].x, Song[i].y).normalized;
                k[i] = 6.28318f / Song[i].w;
                c[i] = Mathf.Sqrt(9.8f / k[i]);
            }
        }

        /// <summary>Hệ số biên độ _BienDo của vật liệu nước (đọc lại mỗi 2,618 s).</summary>
        static float BienDo()
        {
            if (Time.unscaledTime >= hetHan)
            {
                hetHan = Time.unscaledTime + 2.618f;
                if (vl == null && !Application.isBatchMode) vl = HieuUng.VatLieu("Nuoc");
                if (vl != null && vl.HasProperty("_BienDo")) bienDo = vl.GetFloat("_BienDo");
            }
            return bienDo;
        }

        static Vector3 DichChuyen(Vector2 xz, float t, float bd)
        {
            Vector3 p = Vector3.zero;
            for (int i = 0; i < 3; i++)
            {
                float f = k[i] * (Vector2.Dot(huong[i], xz) - c[i] * t);
                float a = Song[i].z * bd / k[i];
                float co = Mathf.Cos(f);
                p.x += huong[i].x * a * co; p.y += a * Mathf.Sin(f); p.z += huong[i].y * a * co;
            }
            return p;
        }

        /// <summary>Độ cao mặt nước tại (x, z) thế giới. Sóng Gerstner xô ngang đỉnh sóng nên lùi điểm mẫu 1 lần cho khớp.</summary>
        public static float Cao(float x, float z)
        {
            float t = Time.timeSinceLevelLoad;   // = _Time.y của shader
            float bd = BienDo();
            var q = new Vector2(x, z);
            Vector3 d = DichChuyen(q, t, bd);
            q.x -= d.x; q.y -= d.z;
            return DichChuyen(q, t, bd).y;
        }
    }
}
