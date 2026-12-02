using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.UI;

namespace PhaoHam
{
    /// <summary>Hướng dẫn chơi lần đầu: 7 bước ngắn, tự qua bước khi người chơi làm đúng (hoặc sau 26 s),
    /// bỏ qua được (nút / phím H). Nội dung riêng cho PC và điện thoại. Lưu “đã xem” vào PlayerPrefs.</summary>
    public class HuongDan
    {
        const string Khoa = "PhaoHam.DaHuongDan";
        readonly GiaoDien g;
        readonly RectTransform khung;
        readonly CanvasGroup cg;
        readonly Text tBuoc, tNoiDung;
        readonly Image thanhTienDo;
        int buoc = -1;
        float batDauBuoc, hetBuocCuoi;
        float huongDau, lechDau; sbyte gaDau; byte danDau;

        struct Buoc { public string tieuDe, pc, dt; }
        static readonly Buoc[] Cac =
        {
            new() { tieuDe = "Ra khơi", pc = "Bấm <b>W</b> để tăng số máy (S để giảm, lùi được).", dt = "Gạt <b>cần lái lên</b> để tăng số máy (gạt xuống để giảm)." },
            new() { tieuDe = "Bẻ lái", pc = "Giữ <b>A / D</b> để bẻ lái — tàu có quán tính, lái sớm!", dt = "Kéo <b>cần lái sang trái / phải</b> để bẻ lái — tàu có quán tính, lái sớm!" },
            new() { tieuDe = "Ngắm", pc = "<b>Di chuột</b> để xoay camera và ngắm. Pháo mỗi mạn chỉ bắn được ±62°.", dt = "<b>Vuốt màn hình</b> để xoay camera và ngắm. Pháo mỗi mạn chỉ bắn được ±62°." },
            new() { tieuDe = "Ống nhòm", pc = "Giữ <b>chuột phải</b> (hoặc Shift) để nhìn xa bằng ống nhòm.", dt = "Bấm <b>NHÒM</b> để nhìn xa, bấm lần nữa để thôi." },
            new() { tieuDe = "Khai hỏa", pc = "Chấm pháo <color=#5CCC5C>xanh</color> = sẵn sàng. <b>Chuột trái</b> để bắn — đạn bay vòng cung, nhớ <b>ngắm đón đầu</b>.", dt = "Chấm pháo <color=#5CCC5C>xanh</color> = sẵn sàng. Giữ <b>BẮN</b> — đạn bay vòng cung, nhớ <b>ngắm đón đầu</b>." },
            new() { tieuDe = "Chọn đạn", pc = "<b>1</b> xuyên giáp (bắn mạn tàu) · <b>2</b> nổ mảnh (gây cháy). Đổi đạn phải nạp lại.", dt = "Bấm <b>ĐẠN</b>: xuyên giáp (bắn mạn tàu) ↔ nổ mảnh (gây cháy). Đổi đạn phải nạp lại." },
            new() { tieuDe = "Chiến thắng", pc = "Chiếm <b>vòng tròn giữa biển</b> hoặc đánh chìm cả hạm đội địch. <b>E</b> dập lửa · <b>Tab</b> bảng điểm. Chúc may mắn!", dt = "Chiếm <b>vòng tròn giữa biển</b> hoặc đánh chìm cả hạm đội địch. <b>DẬP LỬA</b> khi tàu cháy. Chúc may mắn!" },
        };

        public static bool DaXem => PlayerPrefs.GetInt(Khoa, 0) == 1;
        public static void DatLai() { PlayerPrefs.SetInt(Khoa, 0); PlayerPrefs.Save(); }

        public HuongDan(GiaoDien gd, RectTransform hud)
        {
            g = gd;
            // khung giữa trên (dưới bảng tỉ số), rộng 618 — chữ to vừa đọc lúc đang lái
            khung = GiaoDien.Hop(hud, "HuongDan", new Vector2(0.5f, 1), new Vector2(0.5f, 1), new Vector2(-309, -226 - 136), new Vector2(309, -226));
            g.Nen(khung, GiaoDien.NenKinh, g.bo).raycastTarget = false;
            cg = GiaoDien.Nhom(khung);
            var vien = GiaoDien.Hop(khung, "Vien", new Vector2(0, 0), new Vector2(0, 1), new Vector2(0, 10), new Vector2(4, -10));
            g.Nen(vien, GiaoDien.Vang);
            tBuoc = g.ChuTL(khung, "", 16, GiaoDien.Vang, TextAnchor.MiddleLeft, 26, 10, 420, 26, FontStyle.Bold);
            tNoiDung = g.ChuTL(khung, "", 26, GiaoDien.Kem, TextAnchor.UpperLeft, 26, 40, 566, 84);
            tNoiDung.supportRichText = true;
            var nenTd = GiaoDien.Hop(khung, "TienDo", new Vector2(0, 0), new Vector2(1, 0), new Vector2(26, 8), new Vector2(-26, 12));
            g.Nen(nenTd, GiaoDien.TrangMo, g.bo);
            thanhTienDo = g.Nen(GiaoDien.Hop(nenTd, "To", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero), GiaoDien.Vang);
            thanhTienDo.sprite = g.trang; thanhTienDo.type = Image.Type.Filled; thanhTienDo.fillMethod = Image.FillMethod.Horizontal;
            var nut = g.Nut(khung, DieuKhien.CamUng ? "Bỏ qua" : "Bỏ qua (H)", 16, GiaoDien.NenNhat, GiaoDien.Kem,
                new Vector2(1, 1), new Vector2(1, 1), new Vector2(-26 - 162, -36), new Vector2(-26, -6), Xong);
            nut.transform.SetAsLastSibling();
            khung.gameObject.SetActive(false); cg.alpha = 0;
        }

        /// <summary>Vào trận: hiện nếu chưa xem.</summary>
        public void BatDau()
        {
            buoc = -1;
            if (DaXem || Application.isBatchMode) { Tat(); return; }
            buoc = 0; DatBuoc(0, false);
            g.Mo(cg, true, 0.424f, null, true);
        }

        /// <summary>Bấm “xem lại hướng dẫn” khi đang trong trận.</summary>
        public void BatDauNeuDangTran() { if (ShipNet.CuaToi != null) BatDau(); }

        public void Tat()
        {
            if (khung.gameObject.activeSelf) g.Mo(cg, false, 0.262f);
            buoc = -1;
        }

        void Xong()
        {
            PlayerPrefs.SetInt(Khoa, 1); PlayerPrefs.Save();
            Tat();
        }

        void DatBuoc(int b, bool am)
        {
            buoc = b;
            batDauBuoc = Time.time; coSan = false;
            var c = Cac[b];
            tBuoc.text = $"HƯỚNG DẪN  ·  {b + 1}/{Cac.Length}  ·  {c.tieuDe.ToUpper()}";
            tNoiDung.text = DieuKhien.CamUng ? c.dt : c.pc;
            thanhTienDo.fillAmount = (b + 1f) / Cac.Length;
            var toi = ShipNet.CuaToi; var dk = DieuKhien.I;
            if (toi != null) huongDau = toi.transform.eulerAngles.y;
            if (dk != null) { lechDau = dk.lechMan; gaDau = dk.ga; danDau = dk.dan; }
            if (b == Cac.Length - 1) hetBuocCuoi = Time.time + 6.854f;
            if (am) AmThanh.PhatGiaoDien("trungdich", 0.5f);
        }

        /// <summary>Gọi mỗi khung hình khi HUD đang hiện.</summary>
        public void CapNhat()
        {
            if (buoc < 0) return;
            if (!DieuKhien.CamUng && Keyboard.current != null && Keyboard.current.hKey.wasPressedThisFrame) { Xong(); return; }
            var toi = ShipNet.CuaToi; var dk = DieuKhien.I;
            if (toi == null || dk == null || !toi.IsSpawned || toi.chim.Value) { batDauBuoc = Time.time; return; }
            bool xong = buoc switch
            {
                0 => dk.ga > gaDau || toi.gaNV.Value >= 2,
                1 => Mathf.Abs(Mathf.DeltaAngle(huongDau, toi.transform.eulerAngles.y)) > 16,
                2 => Mathf.Abs(Mathf.DeltaAngle(lechDau, dk.lechMan)) > 26,
                3 => dk.ongNhom,
                4 => DaBan(toi),
                5 => dk.dan != danDau,
                _ => Time.time > hetBuocCuoi,
            };
            if (!xong && buoc < Cac.Length - 1 && Time.time - batDauBuoc > 26) xong = true;   // đừng để kẹt
            if (!xong) return;
            if (buoc >= Cac.Length - 1) { Xong(); return; }
            DatBuoc(buoc + 1, true);
        }

        // vừa bắn = một khẩu đang sẵn sàng (nạp 0) rồi nhảy lên gần đầy
        bool coSan;
        bool DaBan(ShipNet toi)
        {
            foreach (var th in toi.thaps)
                if (th.nap <= 0) coSan = true;
                else if (coSan && th.nap > toi.S.napDan * 0.9f) return true;
            return false;
        }
    }
}
