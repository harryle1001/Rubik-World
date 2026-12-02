using System.Collections.Generic;
using Unity.Netcode;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace PhaoHam
{
    /// <summary>Toàn bộ giao diện dựng bằng mã (uGUI): menu cảng + HUD trận + bảng kết quả.
    /// Bố cục theo φ: bảng menu 38,2% bên trái, tàu trưng bày trên đường 0,618; cỡ chữ 10/16/26/42/68.</summary>
    public class GiaoDien : MonoBehaviour
    {
        public static GiaoDien I;
        public float LTauXem = 42;
        bool coKeyArt;
        float nhipHud; string diaChiPhong = "";
        public CanDieuKhien canLai;
        public NutGiu nutBan, nutNhom, nutDan, nutMan, nutLua;

        // bảng màu tươi sáng
        static readonly Color Kem = new(1f, 0.97f, 0.9f, 0.94f), XanhDam = new(0.07f, 0.27f, 0.45f), Cam = new(1f, 0.58f, 0.16f),
            Vang = new(1f, 0.82f, 0.25f), XanhLa = new(0.3f, 0.8f, 0.36f), Do = new(0.95f, 0.3f, 0.26f), Xam = new(0.55f, 0.6f, 0.65f),
            Trong = new(0, 0, 0, 0), NenToi = new(0.04f, 0.12f, 0.2f, 0.62f);

        Font font;
        Sprite tron, vong;
        Canvas canvas;
        RectTransform menu, hud, ketQua, bangDiem;
        Text tTrangThai, tThongSo, tXp, tPhong, tThongBao, tNgam, tTau, tMay, tLua, tDan, tDongHo, tSoTau, tGiua, tBang, tKetQua, tKetQuaChiTiet, tHuongDan;
        InputField oTen, oIp;
        readonly Button[] nutLop = new Button[3];
        readonly Text[] chuLop = new Text[3];
        readonly Text[] chuCap = new Text[5];
        readonly Button[] nutCap = new Button[5];
        Image thanhMau, thanhChiemXanh, thanhChiemDo, nenMap;
        readonly List<Image> chamPhao = new();
        readonly List<Image> chamMap = new();
        readonly List<(Text t, float het)> tinChim = new();
        RectTransform khungTin;
        Text tBang2; float hetBang, hetThongBao;
        GameObject tauXem; int lopXem = -1;
        Button nutVeCang;

        // I chỉ gán khi giao diện đã dựng (máy chủ không giao diện thì I = null)

        public void Dung()
        {
            I = this;
            font = Font.CreateDynamicFontFromOSFont(new[] { "Segoe UI", "Arial", "Tahoma" }, 26);
            tron = TaoHinhTron(64, false); vong = TaoHinhTron(64, true);
            var cg = new GameObject("Canvas");
            canvas = cg.AddComponent<Canvas>(); canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            var sc = cg.AddComponent<CanvasScaler>(); sc.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            sc.referenceResolution = new Vector2(1920, 1080); sc.matchWidthOrHeight = 0.618f;
            cg.AddComponent<GraphicRaycaster>();
            if (FindFirstObjectByType<EventSystem>() == null)
            {
                var es = new GameObject("EventSystem"); es.AddComponent<EventSystem>();
                es.AddComponent<UnityEngine.InputSystem.UI.InputSystemUIInputModule>();
            }
            DungMenu(); DungHud(); DungKetQua();
            if (DieuKhien.CamUng) DungCamUng();
            HienMenu();
        }

        // ───────────────────────── tiện ích dựng UI
        static Sprite TaoHinhTron(int n, bool rong)
        {
            var t = new Texture2D(n, n, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
            for (int y = 0; y < n; y++) for (int x = 0; x < n; x++)
                {
                    float d = Vector2.Distance(new Vector2(x + 0.5f, y + 0.5f), new Vector2(n / 2f, n / 2f)) / (n / 2f);
                    float a = Mathf.Clamp01((1 - d) * n / 3f);
                    if (rong) a *= Mathf.Clamp01((d - 0.72f) * n / 3f);
                    t.SetPixel(x, y, new Color(1, 1, 1, a));
                }
            t.Apply();
            return Sprite.Create(t, new Rect(0, 0, n, n), new Vector2(0.5f, 0.5f));
        }

        static RectTransform Hop(Transform cha, string ten, Vector2 aMin, Vector2 aMax, Vector2 oMin, Vector2 oMax)
        {
            var g = new GameObject(ten, typeof(RectTransform));
            var r = (RectTransform)g.transform; r.SetParent(cha, false);
            r.anchorMin = aMin; r.anchorMax = aMax; r.offsetMin = oMin; r.offsetMax = oMax;
            return r;
        }

        Image Nen(RectTransform r, Color c, Sprite s = null)
        {
            var i = r.gameObject.AddComponent<Image>(); i.color = c; i.sprite = s; return i;
        }

        Text Chu(Transform cha, string s, int co, Color mau, TextAnchor canh, Vector2 aMin, Vector2 aMax, Vector2 oMin, Vector2 oMax, FontStyle kieu = FontStyle.Normal)
        {
            var r = Hop(cha, "Chu", aMin, aMax, oMin, oMax);
            var t = r.gameObject.AddComponent<Text>();
            t.font = font; t.text = s; t.fontSize = co; t.color = mau; t.alignment = canh; t.fontStyle = kieu;
            t.horizontalOverflow = HorizontalWrapMode.Wrap; t.verticalOverflow = VerticalWrapMode.Overflow; t.lineSpacing = 1.1f;
            t.raycastTarget = false;
            return t;
        }

        Button Nut(Transform cha, string s, int co, Color nen, Color chu, Vector2 aMin, Vector2 aMax, Vector2 oMin, Vector2 oMax, System.Action bam)
        {
            var r = Hop(cha, "Nut_" + s, aMin, aMax, oMin, oMax);
            var img = Nen(r, nen);
            var b = r.gameObject.AddComponent<Button>(); b.targetGraphic = img;
            var cb = b.colors; cb.highlightedColor = new Color(1.1f, 1.1f, 1.1f); cb.pressedColor = new Color(0.8f, 0.8f, 0.8f); b.colors = cb;
            var t = Chu(r, s, co, chu, TextAnchor.MiddleCenter, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero, FontStyle.Bold);
            t.name = "Nhan";
            b.onClick.AddListener(() => { AmThanh.Phat("nay", Camera.main ? Camera.main.transform.position : Vector3.zero, 0.3f); bam(); });
            return b;
        }

        InputField O(Transform cha, string goiY, string giaTri, Vector2 aMin, Vector2 aMax, Vector2 oMin, Vector2 oMax)
        {
            var r = Hop(cha, "O_" + goiY, aMin, aMax, oMin, oMax);
            Nen(r, new Color(1, 1, 1, 0.95f));
            var f = r.gameObject.AddComponent<InputField>();
            var t = Chu(r, "", 26, XanhDam, TextAnchor.MiddleLeft, Vector2.zero, Vector2.one, new Vector2(16, 0), new Vector2(-16, 0));
            t.supportRichText = false;
            var g = Chu(r, goiY, 26, Xam, TextAnchor.MiddleLeft, Vector2.zero, Vector2.one, new Vector2(16, 0), new Vector2(-16, 0), FontStyle.Italic);
            f.textComponent = t; f.placeholder = g; f.text = giaTri;
            return f;
        }

        // ───────────────────────── menu cảng
        void DungMenu()
        {
            menu = Hop(canvas.transform, "Menu", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            // ảnh minh họa chính (Gemini) làm nền cảng, phủ kín màn hình giữ tỉ lệ
            var keyArt = Resources.Load<Texture2D>("UI/keyart");
            if (keyArt != null)
            {
                var nenAnh = Hop(menu, "KeyArt", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, Vector2.zero);
                var ri = nenAnh.gameObject.AddComponent<RawImage>(); ri.texture = keyArt; ri.raycastTarget = false;
                var fit = nenAnh.gameObject.AddComponent<AspectRatioFitter>();
                fit.aspectMode = AspectRatioFitter.AspectMode.EnvelopeParent; fit.aspectRatio = keyArt.width / (float)keyArt.height;
                coKeyArt = true;
            }
            var bang = Hop(menu, "Bang", new Vector2(0, 0), new Vector2(0.382f, 1), new Vector2(42, 42), new Vector2(0, -42));
            Nen(bang, Kem);
            var hs = Game.I.HoSo;
            Chu(bang, "PHÁO HẠM", 68, XanhDam, TextAnchor.UpperLeft, new Vector2(0, 1), new Vector2(1, 1), new Vector2(42, -110), new Vector2(-26, -26), FontStyle.Bold);
            Chu(bang, "Hải chiến tàu buồm 3 đấu 3 · kỹ năng quyết định, không bán sức mạnh", 16, Cam, TextAnchor.UpperLeft, new Vector2(0, 1), new Vector2(1, 1), new Vector2(42, -142), new Vector2(-26, -110), FontStyle.Bold);

            float y = -178;
            Chu(bang, "Tên thuyền trưởng", 16, XanhDam, TextAnchor.LowerLeft, new Vector2(0, 1), new Vector2(1, 1), new Vector2(42, y - 26), new Vector2(-42, y));
            y -= 26;
            oTen = O(bang, "Tên của bạn", hs.ten, new Vector2(0, 1), new Vector2(1, 1), new Vector2(42, y - 52), new Vector2(-42, y));
            oTen.onEndEdit.AddListener(s => { Game.I.HoSo.ten = string.IsNullOrWhiteSpace(s) ? "Thuyền trưởng" : s.Trim(); Game.I.HoSo.Luu(); });
            y -= 68;

            for (int i = 0; i < 3; i++)
            {
                int l = i;
                float x0 = i / 3f, x1 = (i + 1) / 3f;
                nutLop[i] = Nut(bang, BangTau.Lop[i].ten, 26, Color.white, XanhDam, new Vector2(x0, 1), new Vector2(x1, 1), new Vector2(i == 0 ? 42 : 6, y - 68), new Vector2(i == 2 ? -42 : -6, y), () => ChonLop(l));
                chuLop[i] = nutLop[i].GetComponentInChildren<Text>();
            }
            y -= 84;
            tThongSo = Chu(bang, "", 16, XanhDam, TextAnchor.UpperLeft, new Vector2(0, 1), new Vector2(1, 1), new Vector2(42, y - 110), new Vector2(-42, y));
            y -= 116;
            tXp = Chu(bang, "", 26, Cam, TextAnchor.MiddleLeft, new Vector2(0, 1), new Vector2(1, 1), new Vector2(42, y - 42), new Vector2(-42, y), FontStyle.Bold);
            y -= 46;
            for (int k = 0; k < 5; k++)
            {
                int nh = k;
                chuCap[k] = Chu(bang, "", 16, XanhDam, TextAnchor.MiddleLeft, new Vector2(0, 1), new Vector2(0.62f, 1), new Vector2(42, y - 42), new Vector2(0, y));
                nutCap[k] = Nut(bang, "Nâng", 16, Vang, XanhDam, new Vector2(0.62f, 1), new Vector2(1, 1), new Vector2(10, y - 38), new Vector2(-42, y - 4), () =>
                {
                    if (Game.I.HoSo.NangCap(Game.I.HoSo.lop, nh)) { CapNhatMenu(); TrangThai("Đã nâng cấp " + BangTau.TenNhanh[nh] + "!"); }
                });
                y -= 46;
            }
            y -= 10;
            Nut(bang, "CHƠI VỚI MÁY", 26, Cam, Color.white, new Vector2(0, 1), new Vector2(1, 1), new Vector2(42, y - 68), new Vector2(-42, y), () => Game.I.ChoiVoiMay());
            y -= 84;
            Nut(bang, "Tạo phòng (bạn bè vào)", 16, new Color(0.2f, 0.6f, 0.92f), Color.white, new Vector2(0, 1), new Vector2(1, 1), new Vector2(42, y - 52), new Vector2(-42, y), () => Game.I.TaoPhong());
            y -= 62;
            oIp = O(bang, "IP phòng, vd 192.168.1.7", PlayerPrefs.GetString("PhaoHam.Ip", "127.0.0.1"), new Vector2(0, 1), new Vector2(0.618f, 1), new Vector2(42, y - 52), new Vector2(-6, y));
            Nut(bang, "Vào phòng", 16, new Color(0.2f, 0.6f, 0.92f), Color.white, new Vector2(0.618f, 1), new Vector2(1, 1), new Vector2(6, y - 52), new Vector2(-42, y), () =>
            {
                PlayerPrefs.SetString("PhaoHam.Ip", oIp.text); Game.I.VaoPhong(oIp.text);
            });
            y -= 68;
            tTrangThai = Chu(bang, "", 16, Do, TextAnchor.UpperLeft, new Vector2(0, 1), new Vector2(1, 1), new Vector2(42, y - 52), new Vector2(-42, y));
            Chu(bang, "W/S số máy · A/D bẻ lái · chuột ngắm, trái bắn, phải ống nhòm · Q đổi mạn · 1/2 loại đạn · E dập lửa · Tab bảng điểm · Esc chuột",
                10, Xam, TextAnchor.LowerLeft, new Vector2(0, 0), new Vector2(1, 0), new Vector2(42, 16), new Vector2(-42, 68));
            ChonLop(hs.lop);
        }

        void ChonLop(int l)
        {
            var hs = Game.I.HoSo;
            if (!hs.DaMo(l)) { TrangThai($"{BangTau.Lop[l].ten} mở khóa khi đạt {BangTau.XpMoKhoa[l]} kinh nghiệm tổng (bạn có {hs.xpTong})."); return; }
            hs.lop = l; hs.Luu();
            CapNhatMenu();
        }

        void TrangThai(string s) { if (tTrangThai) tTrangThai.text = s; }

        public void CapNhatMenu()
        {
            var hs = Game.I.HoSo;
            for (int i = 0; i < 3; i++)
            {
                bool mo = hs.DaMo(i);
                nutLop[i].targetGraphic.color = i == hs.lop ? Vang : mo ? Color.white : new Color(0.85f, 0.85f, 0.85f);
                chuLop[i].text = mo ? BangTau.Lop[i].ten : BangTau.Lop[i].ten + "\n<size=12>khóa · " + BangTau.XpMoKhoa[i] + " KN</size>";
            }
            var s = BangTau.ApDung(hs.lop, BangTau.GoiCap(hs.Cap(hs.lop)));
            tThongSo.text = $"{s.vaiTro}\nMáu {s.hp:N0} · Tốc độ {s.tocDo * 1.94f:F0} hải lý · Tầm bắn {s.tamBan:N0} m\n" +
                            $"Nạp {s.napDan:F1} s · Xuyên giáp {s.xuyenAP:F0} mm · Sát thương {s.satThuongAP:N0} / {s.satThuongHE:N0}\n" +
                            $"Giáp mạn {s.giapMan:F0} mm · Bẻ lái {s.quay:F1}°/s";
            tXp.text = $"Kinh nghiệm: {hs.xp:N0}   <size=16>(tổng {hs.xpTong:N0})</size>";
            var cap = hs.Cap(hs.lop);
            for (int k = 0; k < 5; k++)
            {
                string cham = new string('●', cap[k]) + new string('○', BangTau.CapToiDa - cap[k]);
                chuCap[k].text = $"<b>{BangTau.TenNhanh[k]}</b>  {cham}\n<size=12>{BangTau.MoTaNhanh[k]}</size>";
                bool het = cap[k] >= BangTau.CapToiDa;
                int gia = het ? 0 : BangTau.GiaCap(cap[k]);
                nutCap[k].GetComponentInChildren<Text>().text = het ? "Tối đa" : $"Nâng · {gia} KN";
                nutCap[k].interactable = !het && hs.xp >= gia;
            }
            DatTauXem(hs.lop);
        }

        void DatTauXem(int l)
        {
            if (coKeyArt || (lopXem == l && tauXem != null)) return;
            if (tauXem != null) Destroy(tauXem);
            lopXem = l;
            tauXem = Instantiate(Resources.Load<GameObject>("Tau/" + BangTau.Lop[l].model));
            tauXem.name = "TauTrungBay";
            ShipNet.ToMauDoi(tauXem.transform, 0);
            LTauXem = BangTau.Lop[l].L;
        }

        public void HienMenu()
        {
            menu.gameObject.SetActive(true); hud.gameObject.SetActive(false); ketQua.gameObject.SetActive(false);
            oTen.text = Game.I.HoSo.ten;
            CapNhatMenu();
            var loi = Mang.I != null ? Mang.I.loiCuoi : "";
            TrangThai(loi);
            DieuKhien.KhoaChuot(false);
        }

        public void HienTran(string diaChi)
        {
            menu.gameObject.SetActive(false); hud.gameObject.SetActive(true); ketQua.gameObject.SetActive(false);
            if (tauXem != null) { Destroy(tauXem); tauXem = null; lopXem = -1; }
            diaChiPhong = diaChi; tPhong.text = diaChi;
        }

        // ───────────────────────── HUD trận
        void DungHud()
        {
            hud = Hop(canvas.transform, "Hud", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            var giua = new Vector2(0.5f, 0.5f);
            // tâm ngắm
            var tam = Hop(hud, "Tam", giua, giua, new Vector2(-4, -4), new Vector2(4, 4)); Nen(tam, Color.white, tron);
            foreach (var (a, b) in new[] { (new Vector2(-68, -1), new Vector2(-16, 1)), (new Vector2(16, -1), new Vector2(68, 1)), (new Vector2(-1, -42), new Vector2(1, -16)) })
                Nen(Hop(hud, "Vach", giua, giua, a, b), new Color(1, 1, 1, 0.85f));
            for (int k = 1; k <= 4; k++)  // vạch đón đầu
                foreach (int s in new[] { -1, 1 })
                    Nen(Hop(hud, "VachDon", giua, giua, new Vector2(s * k * 16 * Phi.V - 1, -6), new Vector2(s * k * 16 * Phi.V + 1, 6)), new Color(1, 1, 1, 0.5f));
            tNgam = Chu(hud, "", 16, Color.white, TextAnchor.UpperCenter, giua, giua, new Vector2(-178, -110), new Vector2(178, -48), FontStyle.Bold);
            tNgam.gameObject.AddComponent<Shadow>().effectColor = new Color(0, 0, 0, 0.6f);

            // trạng thái pháo + loại đạn (giữa dưới)
            var phao = Hop(hud, "Phao", new Vector2(0.5f, 0), new Vector2(0.5f, 0), new Vector2(-288, 68), new Vector2(288, 110));
            phao.name = "HangPhao";
            tDan = Chu(hud, "", 16, Color.white, TextAnchor.MiddleCenter, new Vector2(0.5f, 0), new Vector2(0.5f, 0), new Vector2(-288, 16), new Vector2(288, 62), FontStyle.Bold);
            tDan.gameObject.AddComponent<Shadow>().effectColor = new Color(0, 0, 0, 0.6f);

            // tàu của tôi (dưới trái)
            var toi = Hop(hud, "Toi", Vector2.zero, Vector2.zero, new Vector2(26, 26), new Vector2(26 + 466, 26 + 168));
            Nen(toi, NenToi);
            tTau = Chu(toi, "", 26, Color.white, TextAnchor.UpperLeft, Vector2.zero, Vector2.one, new Vector2(16, 0), new Vector2(-16, -10), FontStyle.Bold);
            var khungMau = Hop(toi, "KhungMau", new Vector2(0, 1), new Vector2(1, 1), new Vector2(16, -84), new Vector2(-16, -58));
            Nen(khungMau, new Color(0, 0, 0, 0.5f));
            thanhMau = Nen(Hop(khungMau, "Mau", Vector2.zero, Vector2.one, new Vector2(2, 2), new Vector2(-2, -2)), XanhLa);
            thanhMau.type = Image.Type.Filled; thanhMau.fillMethod = Image.FillMethod.Horizontal; thanhMau.sprite = Sprite.Create(Texture2D.whiteTexture, new Rect(0, 0, 4, 4), Vector2.one * 0.5f);
            tMay = Chu(toi, "", 16, Color.white, TextAnchor.UpperLeft, Vector2.zero, Vector2.one, new Vector2(16, 0), new Vector2(-16, -94));
            tLua = Chu(toi, "", 16, Vang, TextAnchor.LowerLeft, Vector2.zero, Vector2.one, new Vector2(16, 10), new Vector2(-16, 0), FontStyle.Bold);

            // trên giữa: đồng hồ, số tàu, chiếm vùng
            var tren = Hop(hud, "Tren", new Vector2(0.5f, 1), new Vector2(0.5f, 1), new Vector2(-288, -110), new Vector2(288, -16));
            Nen(tren, NenToi);
            tSoTau = Chu(tren, "", 26, Color.white, TextAnchor.UpperCenter, Vector2.zero, Vector2.one, new Vector2(10, 0), new Vector2(-10, -6), FontStyle.Bold);
            tDongHo = Chu(tren, "", 16, Vang, TextAnchor.MiddleCenter, Vector2.zero, Vector2.one, new Vector2(0, -8), new Vector2(0, -8), FontStyle.Bold);
            var chiem = Hop(tren, "Chiem", new Vector2(0, 0), new Vector2(1, 0), new Vector2(26, 10), new Vector2(-26, 22));
            Nen(chiem, new Color(1, 1, 1, 0.25f));
            thanhChiemXanh = Nen(Hop(chiem, "X", new Vector2(0, 0), new Vector2(0.5f, 1), Vector2.zero, Vector2.zero), ShipNet.MauDoi[0]);
            thanhChiemXanh.type = Image.Type.Filled; thanhChiemXanh.fillMethod = Image.FillMethod.Horizontal; thanhChiemXanh.fillOrigin = 1;
            thanhChiemXanh.sprite = thanhMau.sprite;
            thanhChiemDo = Nen(Hop(chiem, "D", new Vector2(0.5f, 0), new Vector2(1, 1), Vector2.zero, Vector2.zero), ShipNet.MauDoi[1]);
            thanhChiemDo.type = Image.Type.Filled; thanhChiemDo.fillMethod = Image.FillMethod.Horizontal; thanhChiemDo.fillOrigin = 0;
            thanhChiemDo.sprite = thanhMau.sprite;

            tGiua = Chu(hud, "", 42, Color.white, TextAnchor.MiddleCenter, new Vector2(0.5f, 0.618f), new Vector2(0.5f, 0.618f), new Vector2(-466, -42), new Vector2(466, 68), FontStyle.Bold);
            tGiua.gameObject.AddComponent<Outline>().effectColor = new Color(0.05f, 0.15f, 0.25f, 0.8f);
            tBang = Chu(hud, "", 26, Vang, TextAnchor.MiddleCenter, new Vector2(0.5f, 0.382f), new Vector2(0.5f, 0.382f), new Vector2(-288, -26), new Vector2(288, 26), FontStyle.Bold);
            tBang.gameObject.AddComponent<Outline>().effectColor = new Color(0, 0, 0, 0.7f);
            tBang2 = tBang;
            tThongBao = Chu(hud, "", 26, Color.white, TextAnchor.MiddleCenter, new Vector2(0.5f, 0.85f), new Vector2(0.5f, 0.85f), new Vector2(-466, -26), new Vector2(466, 26), FontStyle.Bold);
            tThongBao.gameObject.AddComponent<Outline>().effectColor = new Color(0, 0, 0, 0.7f);
            khungTin = Hop(hud, "TinChim", new Vector2(1, 1), new Vector2(1, 1), new Vector2(-466, -288), new Vector2(-26, -26));
            tPhong = Chu(hud, "", 10, new Color(1, 1, 1, 0.8f), TextAnchor.LowerRight, new Vector2(1, 0), new Vector2(1, 0), new Vector2(-466, 214), new Vector2(-26, 240));

            // bản đồ nhỏ
            var map = Hop(hud, "BanDo", new Vector2(1, 0), new Vector2(1, 0), new Vector2(-26 - 178, 26), new Vector2(-26, 26 + 178));
            nenMap = Nen(map, new Color(0.12f, 0.5f, 0.62f, 0.75f));
            var vongMap = Hop(map, "Vong", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.one * (-TranDau.BanKinhChiem / BangTau.NuaBanDo * 89), Vector2.one * (TranDau.BanKinhChiem / BangTau.NuaBanDo * 89));
            Nen(vongMap, new Color(1, 1, 1, 0.6f), vong);
            if (TheGioi.I != null)
                foreach (var d in TheGioi.I.daos)
                {
                    var c = new Vector2(d.tam.x, d.tam.z) / BangTau.NuaBanDo * 89; float r = d.r / BangTau.NuaBanDo * 89 * 1.1f;
                    Nen(Hop(map, "Dao", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), c - Vector2.one * r, c + Vector2.one * r), new Color(0.98f, 0.9f, 0.6f, 0.9f), tron);
                }

            tHuongDan = Chu(hud, "", 16, Color.white, TextAnchor.LowerCenter, new Vector2(0.5f, 0), new Vector2(0.5f, 0), new Vector2(-466, 120), new Vector2(466, 160));
            nutVeCang = Nut(hud, "Về cảng", 16, Do, Color.white, new Vector2(0, 1), new Vector2(0, 1), new Vector2(26, -68), new Vector2(26 + 162, -26), () => Game.I.VeCang());

            // bảng điểm (Tab)
            bangDiem = Hop(hud, "BangDiem", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-466, -288), new Vector2(466, 288));
            Nen(bangDiem, NenToi);
            Chu(bangDiem, "", 16, Color.white, TextAnchor.UpperLeft, Vector2.zero, Vector2.one, new Vector2(26, 26), new Vector2(-26, -26)).name = "ND";
        }

        /// <summary>Điện thoại: cần lái trái dưới, cụm nút phải dưới; dời bảng tàu + bản đồ lên trên cho khỏi bị ngón tay che.</summary>
        void DungCamUng()
        {
            var toi = (RectTransform)hud.Find("Toi");
            toi.anchorMin = toi.anchorMax = new Vector2(0, 1);
            toi.offsetMin = new Vector2(26, -84 - 168); toi.offsetMax = new Vector2(26 + 466, -84);
            var map = (RectTransform)hud.Find("BanDo");
            map.anchorMin = map.anchorMax = new Vector2(1, 1);
            map.offsetMin = new Vector2(-26 - 178, -26 - 178 - 300); map.offsetMax = new Vector2(-26, -26 - 300);

            var nen = Hop(hud, "CanLai", Vector2.zero, Vector2.zero, new Vector2(68, 68), new Vector2(68 + 288, 68 + 288));
            Nen(nen, new Color(1, 1, 1, 0.16f), tron);
            var num = Hop(nen, "Num", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.one * -55, Vector2.one * 55);
            Nen(num, new Color(1, 1, 1, 0.62f), tron).raycastTarget = false;
            Chu(nen, "↑ máy\n← lái →\n↓ máy", 16, new Color(1, 1, 1, 0.7f), TextAnchor.MiddleCenter, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero, FontStyle.Bold);
            canLai = nen.gameObject.AddComponent<CanDieuKhien>(); canLai.num = num;

            NutGiu NutTron(string ten, Vector2 tam, float co, Color mau, int coChu)
            {
                var r = Hop(hud, "Nut_" + ten, new Vector2(1, 0), new Vector2(1, 0), tam - Vector2.one * co / 2, tam + Vector2.one * co / 2);
                Nen(r, mau, tron);
                Chu(r, ten, coChu, Color.white, TextAnchor.MiddleCenter, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero, FontStyle.Bold)
                    .gameObject.AddComponent<Outline>().effectColor = new Color(0, 0, 0, 0.5f);
                return r.gameObject.AddComponent<NutGiu>();
            }
            nutBan = NutTron("BẮN", new Vector2(-178, 178), 220, new Color(0.95f, 0.36f, 0.24f, 0.86f), 42);
            nutNhom = NutTron("NHÒM", new Vector2(-420, 110), 130, new Color(0.15f, 0.45f, 0.75f, 0.8f), 16);
            nutMan = NutTron("ĐỔI MẠN", new Vector2(-420, 300), 130, new Color(0.15f, 0.45f, 0.75f, 0.8f), 16);
            nutDan = NutTron("ĐẠN", new Vector2(-178, 420), 130, new Color(0.85f, 0.6f, 0.15f, 0.85f), 16);
            nutLua = NutTron("DẬP LỬA", new Vector2(-620, 110), 110, new Color(0.3f, 0.6f, 0.9f, 0.8f), 10);
        }

        void DungKetQua()
        {
            ketQua = Hop(canvas.transform, "KetQua", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(-288, -178), new Vector2(288, 178));
            Nen(ketQua, Kem);
            tKetQua = Chu(ketQua, "", 68, XanhDam, TextAnchor.UpperCenter, Vector2.zero, Vector2.one, new Vector2(26, 0), new Vector2(-26, -26), FontStyle.Bold);
            tKetQuaChiTiet = Chu(ketQua, "", 26, XanhDam, TextAnchor.UpperCenter, Vector2.zero, Vector2.one, new Vector2(26, 68), new Vector2(-26, -120));
            Nut(ketQua, "Về cảng nâng cấp", 16, Cam, Color.white, new Vector2(0, 0), new Vector2(0.5f, 0), new Vector2(26, 26), new Vector2(-8, 78), () => Game.I.VeCang());
            Nut(ketQua, "Ở lại trận sau", 16, new Color(0.2f, 0.6f, 0.92f), Color.white, new Vector2(0.5f, 0), new Vector2(1, 0), new Vector2(8, 26), new Vector2(-26, 78), () => ketQua.gameObject.SetActive(false));
        }

        // ───────────────────────── sự kiện từ mạng
        public void TinChim(string ai, string nanNhan, byte doiAi)
        {
            if (khungTin == null) return;
            string mau = doiAi < 2 ? ColorUtility.ToHtmlStringRGB(ShipNet.MauDoi[doiAi]) : "FFD040";
            var t = Chu(khungTin, $"<color=#{mau}>{ai}</color> → {nanNhan}", 16, Color.white, TextAnchor.UpperRight, new Vector2(0, 1), new Vector2(1, 1), Vector2.zero, new Vector2(0, 26), FontStyle.Bold);
            t.gameObject.AddComponent<Shadow>();
            tinChim.Insert(0, (t, Time.time + 10));
        }

        public void Bang(KieuTrung k, float dmg)
        {
            string s = k switch
            {
                KieuTrung.Xuyen => $"XUYÊN GIÁP  +{dmg:N0}",
                KieuTrung.XuyenQua => $"XUYÊN QUA  +{dmg:N0}",
                KieuTrung.NoManh => $"NỔ TRÚNG  +{dmg:N0}",
                KieuTrung.NoManhNho => $"NỔ NGOÀI GIÁP  +{dmg:N0}",
                KieuTrung.NayDan => "NẢY ĐẠN",
                KieuTrung.KhongXuyen => "KHÔNG XUYÊN",
                _ => ""
            };
            tBang2.text = s;
            tBang2.color = dmg > 0 ? Vang : new Color(0.8f, 0.85f, 0.9f);
            hetBang = Time.time + 1.6f;
        }

        public void ThongBao(string s) { tThongBao.text = s; hetThongBao = Time.time + 4.2f; }

        public void KetQua(bool thang, string lyDo, int satThuong, int ha, int xp)
        {
            ketQua.gameObject.SetActive(true);
            tKetQua.text = thang ? "CHIẾN THẮNG!" : "THUA RỒI";
            tKetQua.color = thang ? Cam : XanhDam;
            tKetQuaChiTiet.text = $"{lyDo}\n\nSát thương {satThuong:N0} · Hạ {ha} tàu\n<color=#FF9428><b>+{xp} kinh nghiệm</b></color>";
            DieuKhien.KhoaChuot(false);
        }

        public static bool ChuotTrenUI() => EventSystem.current != null && EventSystem.current.IsPointerOverGameObject();

        // ───────────────────────── cập nhật HUD mỗi khung hình
        void Update()
        {
            if (tauXem != null) tauXem.transform.rotation = Quaternion.Euler(0, Time.time * 6.8f, 0);
            if (hud == null || !hud.gameObject.activeSelf) return;
            var dk = DieuKhien.I; var toi = ShipNet.CuaToi; var td = TranDau.I;
            nutVeCang.gameObject.SetActive(Cursor.lockState != CursorLockMode.Locked);
            tBang2.enabled = Time.time < hetBang;
            tThongBao.enabled = Time.time < hetThongBao;
            for (int i = tinChim.Count - 1; i >= 0; i--)
            {
                if (tinChim[i].t == null || Time.time > tinChim[i].het || i > 7) { if (tinChim[i].t) Destroy(tinChim[i].t.gameObject); tinChim.RemoveAt(i); continue; }
                ((RectTransform)tinChim[i].t.transform).anchoredPosition = new Vector2(0, -i * 30);
            }

            // chữ HUD chỉ cập nhật 10 lần/giây (đỡ tạo chuỗi mỗi khung hình); bản đồ nhỏ vẫn mượt
            if (Time.unscaledTime < nhipHud) { CapNhatBanDo(toi); return; }
            nhipHud = Time.unscaledTime + 0.1f;
            tPhong.text = $"{diaChiPhong}   ·   {Game.FPS:F0} FPS";

            // trên
            int[] song = new int[2], tong = new int[2];
            foreach (var s in ShipNet.TatCa) { tong[s.doi.Value]++; if (!s.chim.Value) song[s.doi.Value]++; }
            tSoTau.text = $"<color=#{ColorUtility.ToHtmlStringRGB(ShipNet.MauDoi[0])}>XANH {song[0]}</color>      <color=#{ColorUtility.ToHtmlStringRGB(ShipNet.MauDoi[1])}>{song[1]} ĐỎ</color>";
            if (td != null)
            {
                float t = td.dongHo.Value;
                tDongHo.text = $"{(int)t / 60}:{(int)t % 60:00}";
                float c = td.chiem.Value / 100f;
                thanhChiemXanh.fillAmount = Mathf.Max(0, c); thanhChiemDo.fillAmount = Mathf.Max(0, -c);
                if (td.trangThai.Value == 0) tGiua.text = $"Trận bắt đầu sau {Mathf.CeilToInt(t)}\n<size=26>Chiếm vòng tròn giữa biển hoặc đánh chìm cả hạm đội địch</size>";
                else if (td.trangThai.Value == 2) tGiua.text = (toi != null && td.doiThang.Value == toi.doi.Value) ? "CHIẾN THẮNG!" : td.doiThang.Value >= 0 && toi != null ? "THUA RỒI" : "HẾT TRẬN";
                else tGiua.text = toi != null && toi.chim.Value ? "Tàu bạn đã chìm\n<size=26>Đang xem đồng đội · bấm chuột để đổi</size>" : "";
            }
            else tGiua.text = NetworkManager.Singleton != null && NetworkManager.Singleton.IsConnectedClient ? "" : "Đang kết nối...";

            CapNhatBanDo(toi);
            BangDiem(dk != null && dk.xemBang);

            if (toi == null || dk == null)
            {
                tNgam.text = ""; tTau.text = ""; tMay.text = ""; tLua.text = ""; tDan.text = ""; thanhMau.fillAmount = 0;
                foreach (var c in chamPhao) c.gameObject.SetActive(false);
                return;
            }
            var S = toi.S;
            bool ngoaiTam = dk.khoangCachNgam > S.tamBan;
            tNgam.text = ngoaiTam ? $"<color=#FF8070>{dk.khoangCachNgam:N0} m · ngoài tầm {S.tamBan:N0}</color>" : $"{dk.khoangCachNgam:N0} m · bay {dk.thoiGianBay:F1} s";
            tTau.text = $"{toi.ten.Value}  <size=16>· {S.ten}</size>";
            thanhMau.fillAmount = toi.TiLeMau;
            thanhMau.color = Color.Lerp(Do, XanhLa, toi.TiLeMau * 1.3f - 0.15f);
            string[] tenGa = { "Lùi", "Dừng", "1/4", "1/2", "3/4", "Hết máy" };
            tMay.text = $"Máu {toi.hp.Value:N0} / {S.hp:N0}\nMáy: {tenGa[Mathf.Clamp(toi.gaNV.Value, -1, 4) + 1]} · {Mathf.Abs(toi.tocDoNV.Value) * 1.94f:F0} hải lý";
            double conLai = toi.mocSuaChua.Value - (NetworkManager.Singleton != null ? NetworkManager.Singleton.ServerTime.Time : 0);
            tLua.text = toi.chay.Value ? (conLai > 0 ? $"ĐANG CHÁY · dập lửa sau {conLai:F0} s" : "ĐANG CHÁY · bấm E dập lửa") : conLai > 0 ? $"Đội sửa chữa nghỉ {conLai:F0} s" : "";
            tDan.text = dk.dan == 0 ? "<color=#FFD040>[1] XUYÊN GIÁP</color>   [2] nổ mảnh" : "[1] xuyên giáp   <color=#FFD040>[2] NỔ MẢNH</color>";

            while (chamPhao.Count < toi.thaps.Count)
            {
                var cha = hud.Find("HangPhao");
                var img = Nen(Hop(cha, "Phao", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.one * -16, Vector2.one * 16), Color.white, tron);
                img.type = Image.Type.Filled; img.fillMethod = Image.FillMethod.Radial360;
                chamPhao.Add(img);
            }
            for (int i = 0; i < chamPhao.Count; i++)
            {
                var c = chamPhao[i];
                bool co = i < toi.thaps.Count;
                c.gameObject.SetActive(co);
                if (!co) continue;
                var th = toi.thaps[i];
                ((RectTransform)c.transform).anchoredPosition = new Vector2((i - (toi.thaps.Count - 1) * 0.5f) * 42, 0);
                c.fillAmount = 1 - th.nap / S.napDan;
                c.color = !th.trongCung ? Xam : th.nap > 0 ? Cam : th.lech < 2 ? XanhLa : Color.white;
            }
            tHuongDan.text = Cursor.lockState != CursorLockMode.Locked && !DieuKhien.CamUng ? "Bấm vào màn hình để điều khiển tàu" : "";
        }

        void CapNhatBanDo(ShipNet toi)
        {
            var ds = ShipNet.TatCa;
            while (chamMap.Count < ds.Count)
            {
                var img = Nen(Hop(nenMap.transform, "Cham", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.one * -5, Vector2.one * 5), Color.white, tron);
                chamMap.Add(img);
            }
            for (int i = 0; i < chamMap.Count; i++)
            {
                var c = chamMap[i];
                if (i >= ds.Count) { c.gameObject.SetActive(false); continue; }
                var s = ds[i];
                c.gameObject.SetActive(true);
                var p = s.transform.position;
                var r = (RectTransform)c.transform;
                r.anchoredPosition = new Vector2(p.x, p.z) / BangTau.NuaBanDo * 89;
                float co = s == toi ? 7 : 5;
                r.sizeDelta = Vector2.one * co * 2;
                c.color = s.chim.Value ? new Color(0.3f, 0.3f, 0.3f, 0.6f) : s == toi ? Color.white : ShipNet.MauDoi[s.doi.Value];
            }
        }

        void BangDiem(bool hien)
        {
            bangDiem.gameObject.SetActive(hien);
            if (!hien) return;
            var sb = new System.Text.StringBuilder();
            for (int d = 0; d < 2; d++)
            {
                sb.Append($"<size=26><b><color=#{ColorUtility.ToHtmlStringRGB(ShipNet.MauDoi[d])}>ĐỘI {(d == 0 ? "XANH" : "ĐỎ")}</color></b></size>\n");
                foreach (var s in ShipNet.TatCa)
                    if (s.doi.Value == d)
                        sb.Append(s.chim.Value ? $"<color=#808890> × {s.ten.Value} · {s.S.ten}</color>\n" : $"  {s.ten.Value} · {s.S.ten} · {s.TiLeMau * 100:F0}% máu\n");
                sb.Append("\n");
            }
            bangDiem.Find("ND").GetComponent<Text>().text = sb.ToString();
        }
    }
}
