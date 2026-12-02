using Unity.Netcode;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Phần DI CHUYỂN của tàu (phiên 2): vật lý máy chủ, đồng bộ mạng tự viết thay NetworkTransform,
    /// dự đoán + hòa giải cho tàu của mình, nội suy Hermite cho tàu người khác, và hình ảnh tàu
    /// (nhấp nhô theo sóng Gerstner, nghiêng khi bẻ lái, chúi mũi khi tăng tốc, giật khi bắn / trúng đạn).</summary>
    public partial class ShipNet
    {
        public const int TanSoGui = 25;                // trạng thái + nhập liệu: 25 gói/s (mỗi 2 bước vật lý 50 Hz)
        const int SoLichSu = 128;                       // ~2,56 s lịch sử dự đoán
        const float TreNoiSuy = 0.105f;                 // vẽ tàu khác trễ 2,618 khoảng gói (≈105 ms) để luôn có 2 gói kẹp
        const float NgoaiSuyToiDa = 0.262f;             // thiếu gói: đoán tiếp tối đa 262 ms
        const float TgXoaLech = 0.162f;                 // sai lệch hòa giải tan dần trong ~162 ms (không thấy giật)

        TrangThaiDC st, stTruoc;                        // trạng thái hiện tại / bước vật lý trước (để vẽ mượt giữa 2 bước)
        public TrangThaiDC TrangThai => st;
        public Vector3 ViTriMoPhong => st.ViTri3;
        public Vector3 VanToc { get; private set; }

        // ── máy chủ
        ushort soVao; int buocTuVao; bool coVao; int nhipGuiMC;
        TrangThaiDC stSauBuoc; byte doiChoMC;          // phát hiện vị trí bị đặt thẳng (HoiSinh) giữa 2 bước
        int doiChoKhach = -1; float laiKhoaKhach = float.NaN;

        // ── khách: dự đoán tàu của mình
        struct MucLS { public int buoc; public TrangThaiDC s; }
        readonly MucLS[] lichSu = new MucLS[SoLichSu];
        readonly int[] buocCuaSo = new int[SoLichSu];
        int buocKhach, buocGuiCuoi, lechMap; ushort soGui; DauVao vaoGui;
        Vector3 lechHinh; float lechHuong;

        // ── khách: bộ đệm nội suy
        readonly GoiDC[] demGoi = new GoiDC[16];
        int soGoi;

        // ── hình ảnh
        float caoSong, chuiSong, nghiengSong, tocDoHinhTruoc, giaLoc;
        float nghieng, nghiengV, chui, chuiV, nay, nayV, boQuaGiatDen;
        float[] napLuu;

        void KhoiTaoDiChuyen()
        {
            st = stTruoc = stSauBuoc = TrangThaiDC.Tu(transform);
            tocDoHinhTruoc = 0;
            chim.OnValueChanged += KhiChimRung;
            nhipGuiMC = (int)(NetworkObjectId & 1);   // so le các tàu để gói gửi đều đặn
            hp.OnValueChanged += KhiMatMau;
            danNV.OnValueChanged += KhiDoiDan;
        }

        static float LaiTu(in DauVao v) => v.laiTho != 0 ? Mathf.Clamp(v.laiTho, -100, 100) / 100f : Mathf.Clamp(v.lai, -1, 1);

        // ───────────────────────── nhập liệu
        [Rpc(SendTo.Server, Delivery = RpcDelivery.Unreliable)]
        public void DauVaoRpc(DauVao v, RpcParams p = default)
        {
            if (p.Receive.SenderClientId != OwnerClientId || laBotNV.Value || tuLai) return;
            if (coVao && (short)(v.so - soVao) <= 0) return;            // UDP: gói cũ đến muộn → bỏ
            v.ga = (sbyte)Mathf.Clamp(v.ga, -1, 4); v.lai = (sbyte)Mathf.Clamp(v.lai, -1, 1);
            v.laiTho = (sbyte)Mathf.Clamp(v.laiTho, -100, 100);
            if (!float.IsFinite(v.ngam.x) || !float.IsFinite(v.ngam.z)) return;
            vao = v; soVao = v.so; buocTuVao = 0; coVao = true;
        }

        /// <summary>Chủ phòng tự chơi: đọc thẳng nhập liệu, không qua mạng.</summary>
        void LayVaoChuPhong()
        {
            if (DieuKhien.I == null) return;
            var v = DieuKhien.I.dauVao;
            if (!float.IsFinite(v.ngam.x) || !float.IsFinite(v.ngam.z)) v.ngam = vao.ngam;
            vao = v;
        }

        // ───────────────────────── máy chủ: một bước vật lý + gửi trạng thái
        void BuocDiChuyenMayChu(bool danh, float dt)
        {
            // ai đó (HoiSinh…) đặt thẳng st giữa 2 bước → đánh dấu để khách nhảy thẳng thay vì trượt dài
            if ((st.viTri - stSauBuoc.viTri).sqrMagnitude > 0.01f || Mathf.Abs(Mathf.DeltaAngle(st.huong, stSauBuoc.huong)) > 0.5f) doiChoMC++;
            stTruoc = st;
            float lai = danh ? LaiTu(vao) : 0;
            if (Hong(BoPhan.BanhLai)) lai = laiKet;   // kẹt lái (ShipNet.ChienDau.cs): bánh lái đứng yên ở góc lúc hỏng
            VatLyTau.Buoc(ref st, danh ? vao.ga : 0, lai, S, dt, this);
            stSauBuoc = st;
            if (buocTuVao < 255) buocTuVao++;
            tocDoNV.Value = st.tocDo;
            if ((nhipGuiMC++ & 1) == 0)
                TrangThaiRpc(new GoiDC
                {
                    t = Time.fixedTimeAsDouble, s = st, ack = soVao, buoc = (byte)Mathf.Max(1, buocTuVao), doiCho = doiChoMC,
                    laiKhoa = Hong(BoPhan.BanhLai) ? (sbyte)Mathf.RoundToInt(Mathf.Clamp(laiKet, -1, 1) * 100) : GoiDC.KhongKhoa,
                    tocMax = S.tocDo, quayMax = S.quay, giaToc = S.giaToc,
                });
        }

        [Rpc(SendTo.NotServer, Delivery = RpcDelivery.Unreliable)]
        void TrangThaiRpc(GoiDC g)
        {
            DongHoMayChu.NhanGoi(g.t);
            if (soGoi > 0 && g.t <= demGoi[soGoi - 1].t) return;       // đến sai thứ tự → bỏ
            if (S != null)
            {
                // thông số đang hiệu lực (tăng tốc / hỏng máy / thủng / xích) — dự đoán dùng đúng số như máy chủ
                S.tocDo = g.tocMax; S.quay = g.quayMax; S.giaToc = g.giaToc;
                laiKhoaKhach = g.laiKhoa == GoiDC.KhongKhoa ? float.NaN : g.laiKhoa / 100f;
            }
            if (doiChoKhach >= 0 && g.doiCho != doiChoKhach)
            {
                // hồi sinh / dịch chuyển: bỏ bộ đệm, nhảy thẳng, xóa lịch sử dự đoán
                soGoi = 0;
                st = stTruoc = g.s; lechHinh = Vector3.zero; lechHuong = 0;
                for (int i = 0; i < SoLichSu; i++) lichSu[i].buoc = -1;
                caoSong = chuiSong = nghiengSong = 0; nghieng = nghiengV = chui = chuiV = nay = nayV = 0;
                tocDoHinhTruoc = g.s.tocDo; giaLoc = 0;
                doiChoKhach = g.doiCho;
                demGoi[soGoi++] = g;
                return;
            }
            doiChoKhach = g.doiCho;
            if (soGoi == demGoi.Length) { System.Array.Copy(demGoi, 1, demGoi, 0, soGoi - 1); soGoi--; }
            demGoi[soGoi++] = g;
            if (LaCuaToi && !chim.Value) HoaGiai(g);
        }

        // ───────────────────────── khách: dự đoán tàu của mình (FixedUpdate)
        void BuocKhach(float dt)
        {
            if (!LaCuaToi || S == null) return;
            var dk = DieuKhien.I;
            var v = dk != null ? dk.dauVao : vaoGui;
            buocKhach++;
            bool doi = v.ga != vaoGui.ga || v.ban != vaoGui.ban || v.dan != vaoGui.dan || v.suaChua != vaoGui.suaChua;
            if (!chim.Value && (doi || buocKhach - buocGuiCuoi >= 50 / TanSoGui))
            {
                v.so = ++soGui;
                buocCuaSo[soGui % SoLichSu] = buocKhach;
                DauVaoRpc(v);
                vaoGui = v; buocGuiCuoi = buocKhach;
            }
            // dự đoán bằng đúng nhập liệu đã gửi (máy chủ cũng chỉ có nó) → hai bên khớp nhau
            bool danh = !chim.Value && TranDau.I != null && TranDau.I.trangThai.Value == 1;
            stTruoc = st;
            float lai = danh ? LaiTu(vaoGui) : 0;
            if (!float.IsNaN(laiKhoaKhach)) lai = laiKhoaKhach;       // kẹt lái: như máy chủ
            VatLyTau.Buoc(ref st, danh ? vaoGui.ga : 0, lai, S, dt, this);
            lichSu[buocKhach % SoLichSu] = new MucLS { buoc = buocKhach, s = st };
        }

        /// <summary>So trạng thái máy chủ với trạng thái mình đã đoán ở đúng thời điểm đó; lệch bao nhiêu
        /// thì dời cả hiện tại lẫn lịch sử bấy nhiêu, còn hình vẽ thì trượt êm về chỗ mới.</summary>
        void HoaGiai(in GoiDC g)
        {
            if (soGui == 0 || (ushort)(soGui - g.ack) >= SoLichSu - 1) { KhongKhop(g); return; }
            int idx = Mathf.Min(buocCuaSo[g.ack % SoLichSu] + g.buoc - 1, buocKhach);
            var h = lichSu[((idx % SoLichSu) + SoLichSu) % SoLichSu];
            if (h.buoc != idx) { KhongKhop(g); return; }
            lechMap = 0;
            var sai = TrangThaiDC.Hieu(g.s, h.s);
            float saiVT = sai.viTri.magnitude;
            if (saiVT < 0.01f && Mathf.Abs(sai.huong) < 0.05f && Mathf.Abs(sai.tocDo) < 0.02f && Mathf.Abs(sai.troi) < 0.02f) return;
            for (int b = idx; b <= buocKhach; b++)
            {
                ref var m = ref lichSu[b % SoLichSu];
                if (m.buoc == b) m.s.Cong(sai);
            }
            st.Cong(sai); stTruoc.Cong(sai);
            if (saiVT > S.L) { lechHinh = Vector3.zero; lechHuong = 0; }                // lệch quá xa: nhảy thẳng
            else { lechHinh -= new Vector3(sai.viTri.x, 0, sai.viTri.y); lechHuong -= sai.huong; }
        }

        /// <summary>Không tìm được bước tương ứng (mất nhiều gói / vừa vào trận): kéo dần về trạng thái máy chủ.</summary>
        void KhongKhop(in GoiDC g)
        {
            if (++lechMap < 13) return;
            var sai = TrangThaiDC.Hieu(g.s, st);
            if (sai.viTri.magnitude < S.L * 0.382f) return;
            st = stTruoc = g.s; lechHinh = Vector3.zero; lechHuong = 0; lechMap = 0;
        }

        // ───────────────────────── khách: nội suy tàu người khác
        void NoiSuy()
        {
            if (soGoi == 0) return;
            double tv = DongHoMayChu.TVe;
            var cuoi = demGoi[soGoi - 1];
            if (tv >= cuoi.t)
            {
                float e = Mathf.Min((float)(tv - cuoi.t), NgoaiSuyToiDa);
                st = cuoi.s;
                Vector3 v = st.VanToc;
                st.viTri += new Vector2(v.x, v.z) * e;
                st.huong = Mathf.Repeat(st.huong + st.quay * e, 360);
                return;
            }
            if (tv <= demGoi[0].t) { st = demGoi[0].s; return; }
            int j = soGoi - 2;
            while (j > 0 && demGoi[j].t > tv) j--;
            var a = demGoi[j]; var b = demGoi[j + 1];
            float hh = Mathf.Max((float)(b.t - a.t), 1e-4f);
            float u = Mathf.Clamp01((float)((tv - a.t) / hh));
            var s = TrangThaiDC.Lerp(a.s, b.s, u);
            // Hermite bậc 3: đi qua 2 điểm với đúng vận tốc → đường cong trơn, không gãy góc mỗi gói
            Vector3 p = Hermite(a.s.ViTri3, a.s.VanToc * hh, b.s.ViTri3, b.s.VanToc * hh, u);
            s.viTri = new Vector2(p.x, p.z);
            st = s;
        }

        static Vector3 Hermite(Vector3 p0, Vector3 m0, Vector3 p1, Vector3 m1, float t)
        {
            float t2 = t * t, t3 = t2 * t;
            return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1;
        }

        // ───────────────────────── mỗi khung hình: đặt thân tàu + hình ảnh
        void CapNhatChuyenDong(float dt)
        {
            if (!IsSpawned || S == null) return;
            TrangThaiDC hien;
            if (IsServer || (LaCuaToi && !chim.Value))
            {
                // vật lý chạy 50 Hz, màn hình 60–144 Hz: vẽ ở giữa 2 bước cho khỏi giật
                float alpha = Mathf.Clamp01((Time.time - Time.fixedTime) / Time.fixedDeltaTime);
                hien = TrangThaiDC.Lerp(stTruoc, st, alpha);
            }
            else { NoiSuy(); hien = st; }

            float tat = Mathf.Exp(-dt / TgXoaLech);
            lechHinh *= tat; lechHuong *= tat;
            transform.SetPositionAndRotation(hien.ViTri3 + lechHinh, Quaternion.Euler(0, hien.huong + lechHuong, 0));
            VanToc = hien.VanToc;
            HinhTau(hien, dt);
        }

        void HinhTau(in TrangThaiDC h, float dt)
        {
            if (model == null) return;
            if (chim.Value)
            {
                float t = Time.time - thoiDiemChim;
                model.localPosition = new Vector3(0, -Mathf.Min(t, 26) * S.fb * 0.162f, 0);
                model.localRotation = Quaternion.Euler(Mathf.Min(t * 1.6f, 16), 0, Mathf.Min(t * 2.6f, 26));
                return;
            }
            dt = Mathf.Clamp(dt, 1e-4f, 0.05f);
            float L = S.L, B = S.B;

            // 1) sóng Gerstner: lấy mẫu mũi / đuôi / 2 mạn
            Vector3 p = transform.position, f = transform.forward, r = transform.right;
            float hM = SongBien.Cao(p.x + f.x * L * 0.382f, p.z + f.z * L * 0.382f);
            float hD = SongBien.Cao(p.x - f.x * L * 0.382f, p.z - f.z * L * 0.382f);
            float hT = SongBien.Cao(p.x - r.x * B * 0.5f, p.z - r.z * B * 0.5f);
            float hP = SongBien.Cao(p.x + r.x * B * 0.5f, p.z + r.z * B * 0.5f);
            float tcSong = 0.236f * Mathf.Sqrt(L / 26f);                     // thân tàu to "lì" sóng hơn
            float kS = 1 - Mathf.Exp(-dt / tcSong);
            caoSong = Mathf.Lerp(caoSong, (hM + hD + hT + hP) * 0.25f, kS);
            chuiSong = Mathf.Lerp(chuiSong, Mathf.Atan2(hD - hM, L * 0.764f) * Mathf.Rad2Deg, kS);
            nghiengSong = Mathf.Lerp(nghiengSong, Mathf.Atan2(hP - hT, B) * Mathf.Rad2Deg, kS);

            // 2) chuyển động: ngóc mũi khi tăng tốc, chúi khi giảm; nghiêng ra ngoài khi bẻ lái
            float gia = (h.tocDo - tocDoHinhTruoc) / dt; tocDoHinhTruoc = h.tocDo;
            giaLoc = Mathf.Lerp(giaLoc, gia, 1 - Mathf.Exp(-dt / 0.262f));
            float chuiMuc = Mathf.Clamp(-giaLoc * 1.618f, -4.236f, 4.236f);
            float vMax = Mathf.Max(S.tocDo, 0.1f);
            float nghiengMuc = 6.8f * Mathf.Clamp(h.quay / Mathf.Max(S.quay, 0.1f), -1, 1) * Mathf.Clamp01(Mathf.Abs(h.tocDo) / vMax)
                               + Mathf.Clamp(-h.troi * 0.618f, -2.618f, 2.618f);

            // 3) lò xo giảm chấn (chu kỳ 1,618 s ở tàu nhỏ, ζ = 0,382): nghiêng/chúi có đà, lắc lại nhẹ rồi đứng
            float w = 6.28318f / (1.618f * Mathf.Sqrt(L / 26f));
            const float z = 0.382f;
            nghiengV += (-w * w * (nghieng - nghiengMuc) - 2 * z * w * nghiengV) * dt; nghieng += nghiengV * dt;
            chuiV += (-w * w * (chui - chuiMuc) - 2 * z * w * chuiV) * dt; chui += chuiV * dt;
            nayV += (-w * w * nay - 2 * z * w * nayV) * dt; nay += nayV * dt;

            // 4) giật khi pháo khai hỏa (phát hiện qua bộ đếm nạp đạn được đặt lại)
            if (napLuu == null || napLuu.Length != thaps.Count) napLuu = new float[thaps.Count];
            for (int i = 0; i < thaps.Count; i++)
            {
                var th = thaps[i];
                if (th.nap > napLuu[i] + 0.2f && Time.time >= boQuaGiatDen) GiatPhao(th);
                napLuu[i] = th.nap;
            }

            model.localPosition = new Vector3(0, caoSong + nay, 0);
            model.localRotation = Quaternion.Euler(chuiSong + chui, 0, nghiengSong + nghieng);
        }

        void GiatPhao(Thap th)
        {
            Vector3 d = transform.InverseTransformDirection(th.mieng.position - th.nong.position); d.y = 0;
            if (d.sqrMagnitude < 1e-6f) return;
            d.Normalize();
            float k = 4.236f * Mathf.Sqrt(26f / S.L) * (0.618f + 0.236f * Mathf.Max(1, S.soNong));
            nghiengV += d.x * k;             // phản lực trên boong: bắn sang phải → thân nghiêng sang trái
            chuiV -= d.z * k * 0.618f;       // bắn về trước → ngóc mũi
            if (LaCuaToi) { DieuKhien.I?.Rung(0.1f); RungTay.Phat(0); }   // cả loạt pháo cộng dồn vẫn chỉ rung vừa
        }

        void KhiMatMau(float cu, float moi)
        {
            float mat = cu - moi;
            if (S == null || chim.Value || mat < S.hp * 0.005f) return;     // bỏ qua máu cháy rỉ rả
            float m = Mathf.Clamp(mat / S.hp * 42f, 0.382f, 1f);
            nghiengV += (Random.value < 0.5f ? -10f : 10f) * m;
            chuiV += (Random.value - 0.5f) * 6.8f * m;
            nayV -= 1.618f * m;
            if (LaCuaToi) { DieuKhien.I?.Rung(0.382f + 0.618f * m); RungTay.Phat(m > 0.618f ? 2 : 1); }
        }

        void KhiDoiDan(byte cu, byte moi) => BoQuaGiat();

        /// <summary>Tàu chìm gần camera: rung theo khoảng cách (tàu mình chìm: rung mạnh nhất).</summary>
        void KhiChimRung(bool cu, bool moi)
        {
            if (!moi || cu || Application.isBatchMode) return;
            var dk = DieuKhien.I;
            if (dk == null || dk.cam == null) return;
            if (LaCuaToi) { dk.Rung(1f); RungTay.Phat(2); return; }
            float d = Vector3.Distance(dk.cam.transform.position, transform.position);
            float m = 0.618f * Mathf.Clamp01(1 - d / 686f);
            if (m > 0.05f) dk.Rung(m);
        }

        /// <summary>Đổi đạn làm mọi pháo nạp lại — không phải phát bắn, đừng giật.</summary>
        public void BoQuaGiat() => boQuaGiatDen = Time.time + 0.262f;
    }

    /// <summary>Đồng hồ máy chủ phía khách: ước lượng độ lệch giờ + thời điểm vẽ trơn (không nhảy cóc).</summary>
    static class DongHoMayChu
    {
        static double lech, tVe;
        static bool co;
        static int khung = -1;

        public static void NhanGoi(double tMayChu)
        {
            double mau = tMayChu - Time.unscaledTimeAsDouble;
            if (!co || System.Math.Abs(mau - lech) > 2.618) { lech = mau; co = true; tVe = Time.unscaledTimeAsDouble + lech - 0.105; return; }
            if (mau > lech) lech = mau;                 // gói đến nhanh nhất = độ trễ thật
            else lech += (mau - lech) * 0.0382;         // từ từ thích nghi nếu đường truyền chậm đi
        }

        /// <summary>Thời điểm (giờ máy chủ) đang vẽ tàu người khác.</summary>
        public static double TVe
        {
            get
            {
                if (khung != Time.frameCount)
                {
                    khung = Time.frameCount;
                    double muc = Time.unscaledTimeAsDouble + lech - 0.105;
                    tVe += Time.unscaledDeltaTime;
                    double sai = muc - tVe;
                    if (System.Math.Abs(sai) > 0.262) tVe = muc;
                    else tVe += sai * System.Math.Min(1.0, Time.unscaledDeltaTime * 1.618);   // đuổi nhẹ, tàu không giật
                }
                return tVe;
            }
        }
    }
}
