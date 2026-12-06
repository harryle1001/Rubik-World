using System.Collections.Generic;
using Unity.Netcode;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.UI;

namespace PhaoHam
{
    /// <summary>Toàn bộ giao diện dựng bằng mã (uGUI): menu cảng, HUD trận, cài đặt, bảng kết quả, chuyển cảnh.
    /// Bố cục φ: menu 38,2% | 23,6% (ảnh nền) | 38,2%; cỡ chữ 10/16/26/42/68; khoảng cách 6/10/16/26/42/68/110;
    /// chuyển động 262 ms (bảng) / 424 ms (cảnh). Phần nội dung cột tự co cho vừa màn hình (tỉ lệ khác 16:9, điện thoại).
    /// Kỹ năng (phiên lối chơi) và cảnh báo sinh vật (phiên sinh vật) vẽ qua CongHud — không gọi thẳng vào đây.</summary>
    public class GiaoDien : MonoBehaviour
    {
        public static GiaoDien I;
        public float LTauXem = 42;
        public CanDieuKhien canLai;
        public NutGiu nutBan, nutNhom, nutDan, nutMan, nutLua;

        // ── bảng màu: kính xanh đêm + vàng đồng, chữ kem
        internal static readonly Color Kem = new(1f, 0.97f, 0.9f), NenKinh = new(0.035f, 0.09f, 0.15f, 0.86f), NenNhat = new(0.035f, 0.09f, 0.15f, 0.62f),
            Cam = new(1f, 0.58f, 0.16f), Vang = new(1f, 0.82f, 0.25f), XanhLa = new(0.3f, 0.8f, 0.36f), Do = new(0.95f, 0.3f, 0.26f),
            Xam = new(0.55f, 0.6f, 0.65f), Phu = new(0.66f, 0.74f, 0.82f), XanhNut = new(0.2f, 0.52f, 0.86f), TrangMo = new(1, 1, 1, 0.1f), Trong = new(0, 0, 0, 0);

        internal Font font;
        internal Sprite tron, vong, bo, tamGiac, cung, trang;
        Canvas canvas;
        RectTransform vungAnToan; Rect vungCu; Vector2Int coManCu;
        RectTransform hud, bangDiem;
        CanvasGroup cgMenu, cgHud, cgKetQua, cgCaiDat, cgMan;
        bool daDung, trongTran;
        HuongDan huongDan;

        // ───────────────────────── dựng
        public void Dung()
        {
            I = this;
            font = Font.CreateDynamicFontFromOSFont(new[] { "Segoe UI", "Roboto", "Noto Sans", "Helvetica Neue", "Arial", "Tahoma" }, 26);
            tron = TaoHinhTron(64, false); vong = TaoHinhTron(64, true);
            bo = TaoBoGoc(64, 16); tamGiac = TaoTamGiac(32); cung = TaoCung(); trang = Sprite.Create(Texture2D.whiteTexture, new Rect(0, 0, 4, 4), Vector2.one * 0.5f);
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
            vungAnToan = Hop(canvas.transform, "VungAnToan", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            DungMenu(); DungHud(); DungKetQua(); DungCaiDat();
            if (DieuKhien.CamUng) DungCamUng();
            huongDan = new HuongDan(this, hud);
            // màn chuyển cảnh trên cùng
            var man = Hop(canvas.transform, "ManChuyen", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            Nen(man, new Color(0.02f, 0.05f, 0.09f, 1)).raycastTarget = true;
            cgMan = Nhom(man); cgMan.alpha = 1; cgMan.blocksRaycasts = false;
            CongHud.KhiCoCanhBao += _ => AmThanh.PhatGiaoDien("canhbao", 0.7f);
            CongHud.KhiBiBan += ThemChiBao;
            TranDau.KhiCoChiTietThuong += CoChiTietThuong;
            HienMenu();
            Mo(cgMan, false, 0.686f);   // mở màn lần đầu
            // intro 25,7 s lúc mở game (chạm/bấm phím để bỏ qua); chạy tự động/thử nghiệm thì bỏ
            if (Game.Arg("-autohost") == null && Game.Arg("-autojoin") == null && (Game.Arg("-chup") == null || Game.Arg("-xemintro") != null) && Game.Arg("-bointro") == null)
                IntroVideo.Chay(canvas.transform);
            daDung = true;
        }

        // ───────────────────────── hình vẽ bằng mã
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

        /// <summary>Hình chữ nhật bo góc (9 mảnh) — mọi bảng/nút dùng chung, 1 texture → ít draw call.</summary>
        static Sprite TaoBoGoc(int n, int r)
        {
            var t = new Texture2D(n, n, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
            for (int y = 0; y < n; y++) for (int x = 0; x < n; x++)
                {
                    float cx = Mathf.Clamp(x + 0.5f, r, n - r), cy = Mathf.Clamp(y + 0.5f, r, n - r);
                    float d = Vector2.Distance(new Vector2(x + 0.5f, y + 0.5f), new Vector2(cx, cy));
                    t.SetPixel(x, y, new Color(1, 1, 1, Mathf.Clamp01(r - d + 0.5f)));
                }
            t.Apply();
            return Sprite.Create(t, new Rect(0, 0, n, n), new Vector2(0.5f, 0.5f), 100, 0, SpriteMeshType.FullRect, new Vector4(r + 2, r + 2, r + 2, r + 2));
        }

        static Sprite TaoTamGiac(int n)
        {
            var t = new Texture2D(n, n, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
            for (int y = 0; y < n; y++) for (int x = 0; x < n; x++)
                {
                    float v = (y + 0.5f) / n, u = Mathf.Abs((x + 0.5f) / n - 0.5f) * 2;   // mũi nhọn hướng lên
                    float a = Mathf.Clamp01((1 - v - u * 0.9f) * n * 0.5f) * Mathf.Clamp01(v * n * 0.5f);
                    t.SetPixel(x, y, new Color(1, 1, 1, a));
                }
            t.Apply();
            return Sprite.Create(t, new Rect(0, 0, n, n), new Vector2(0.5f, 0.5f));
        }

        /// <summary>Cung cong (chỉ báo hướng bị bắn).</summary>
        static Sprite TaoCung()
        {
            int w = 128, h = 42;
            var t = new Texture2D(w, h, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
            var tam = new Vector2(w / 2f, -110);
            for (int y = 0; y < h; y++) for (int x = 0; x < w; x++)
                {
                    var p = new Vector2(x + 0.5f, y + 0.5f);
                    float d = Vector2.Distance(p, tam), goc = Mathf.Abs(Mathf.Atan2(p.x - tam.x, p.y - tam.y)) * Mathf.Rad2Deg;
                    float a = Mathf.Clamp01(1 - Mathf.Abs(d - 134) / 10f) * Mathf.Clamp01((26 - goc) / 6f);
                    t.SetPixel(x, y, new Color(1, 1, 1, a));
                }
            t.Apply();
            return Sprite.Create(t, new Rect(0, 0, w, h), new Vector2(0.5f, 0.5f));
        }

        // ───────────────────────── tiện ích dựng UI (internal: HuongDan dùng chung)
        internal static RectTransform Hop(Transform cha, string ten, Vector2 aMin, Vector2 aMax, Vector2 oMin, Vector2 oMax)
        {
            var g = new GameObject(ten, typeof(RectTransform));
            var r = (RectTransform)g.transform; r.SetParent(cha, false);
            r.anchorMin = aMin; r.anchorMax = aMax; r.offsetMin = oMin; r.offsetMax = oMax;
            return r;
        }

        /// <summary>Hộp neo góc trên-trái, y tính xuống (dùng trong khung nội dung có cỡ thiết kế cố định).</summary>
        internal static RectTransform TL(Transform cha, string ten, float x, float y, float w, float h) =>
            Hop(cha, ten, new Vector2(0, 1), new Vector2(0, 1), new Vector2(x, -y - h), new Vector2(x + w, -y));

        internal Image Nen(RectTransform r, Color c, Sprite s = null)
        {
            var i = r.gameObject.AddComponent<Image>(); i.color = c; i.sprite = s;
            if (s == bo && s != null) i.type = Image.Type.Sliced;
            return i;
        }

        internal static CanvasGroup Nhom(RectTransform r) => r.gameObject.AddComponent<CanvasGroup>();

        /// <summary>Điện thoại: chữ nhỏ (≤16) phóng √φ; PC: chữ 10 lên 13 — HUD đọc được ở khoảng cách màn hình.</summary>
        internal static int CoChu(int co) => Game.LaDienThoai ? (co <= 16 ? Mathf.RoundToInt(co * 1.272f) : co) : (co <= 10 ? 13 : co);   // PC: 10 → 13 cho dễ đọc

        internal Text Chu(Transform cha, string s, int co, Color mau, TextAnchor canh, Vector2 aMin, Vector2 aMax, Vector2 oMin, Vector2 oMax, FontStyle kieu = FontStyle.Normal)
        {
            var r = Hop(cha, "Chu", aMin, aMax, oMin, oMax);
            var t = r.gameObject.AddComponent<Text>();
            t.font = font; t.text = s; t.fontSize = CoChu(co); t.color = mau; t.alignment = canh; t.fontStyle = kieu;
            t.horizontalOverflow = HorizontalWrapMode.Wrap; t.verticalOverflow = VerticalWrapMode.Overflow; t.lineSpacing = 1.1f;
            t.raycastTarget = false;
            return t;
        }

        internal Text ChuTL(Transform cha, string s, int co, Color mau, TextAnchor canh, float x, float y, float w, float h, FontStyle kieu = FontStyle.Normal) =>
            Chu(cha, s, co, mau, canh, new Vector2(0, 1), new Vector2(0, 1), new Vector2(x, -y - h), new Vector2(x + w, -y), kieu);

        internal Text ChuDay(Transform cha, string s, int co, Color mau, TextAnchor canh = TextAnchor.MiddleCenter, FontStyle kieu = FontStyle.Normal) =>
            Chu(cha, s, co, mau, canh, Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero, kieu);

        internal Button Nut(Transform cha, string s, int co, Color nen, Color chu, Vector2 aMin, Vector2 aMax, Vector2 oMin, Vector2 oMax, System.Action bam)
        {
            var r = Hop(cha, "Nut_" + s, aMin, aMax, oMin, oMax);
            var img = Nen(r, nen, bo);
            var b = r.gameObject.AddComponent<Button>(); b.targetGraphic = img;
            var cb = b.colors; cb.normalColor = new Color(0.92f, 0.92f, 0.92f); cb.highlightedColor = Color.white; cb.selectedColor = cb.normalColor;
            cb.pressedColor = new Color(0.72f, 0.72f, 0.72f); cb.disabledColor = new Color(0.5f, 0.5f, 0.5f, 0.6f); cb.fadeDuration = 0.162f; b.colors = cb;
            var t = ChuDay(r, s, co, chu, TextAnchor.MiddleCenter, FontStyle.Bold);
            t.name = "Nhan";
            b.onClick.AddListener(() => { AmThanh.PhatGiaoDien("bam"); bam(); });
            r.gameObject.AddComponent<NutNhan>();   // nhún 0,94 khi nhấn
            return b;
        }

        internal Button NutTL(Transform cha, string s, int co, Color nen, Color chu, float x, float y, float w, float h, System.Action bam) =>
            Nut(cha, s, co, nen, chu, new Vector2(0, 1), new Vector2(0, 1), new Vector2(x, -y - h), new Vector2(x + w, -y), bam);

        InputField O(Transform cha, string goiY, string giaTri, float x, float y, float w, float h)
        {
            var r = TL(cha, "O_" + goiY, x, y, w, h);
            Nen(r, new Color(1, 1, 1, 0.94f), bo);
            var f = r.gameObject.AddComponent<InputField>();
            var t = Chu(r, "", 26, new Color(0.07f, 0.2f, 0.33f), TextAnchor.MiddleLeft, Vector2.zero, Vector2.one, new Vector2(16, 0), new Vector2(-16, 0));
            t.supportRichText = false;
            var g = Chu(r, goiY, 16, Xam, TextAnchor.MiddleLeft, Vector2.zero, Vector2.one, new Vector2(16, 0), new Vector2(-16, 0), FontStyle.Italic);
            f.textComponent = t; f.placeholder = g; f.text = giaTri;
            return f;
        }

        // khung nội dung cỡ thiết kế cố định, tự co cho vừa ô chứa
        readonly List<(RectTransform khung, RectTransform nd, Vector2 co)> vuaKhung = new();
        RectTransform KhungVua(RectTransform khung, Vector2 co, float neoX = 0.5f)
        {
            var nd = Hop(khung, "NoiDung", new Vector2(neoX, 1), new Vector2(neoX, 1), Vector2.zero, Vector2.zero);
            nd.pivot = new Vector2(neoX, 1); nd.sizeDelta = co; nd.anchoredPosition = Vector2.zero;
            vuaKhung.Add((khung, nd, co));
            return nd;
        }

        void CoKhung()
        {
            foreach (var (khung, nd, co) in vuaKhung)
            {
                if (!khung.gameObject.activeInHierarchy) continue;
                var r = khung.rect;
                float s = Mathf.Min(1, r.width / co.x, r.height / co.y);
                if (Mathf.Abs(nd.localScale.x - s) > 0.001f) nd.localScale = new Vector3(s, s, 1);
            }
        }

        // ───────────────────────── chuyển động (262 / 424 ms, giảm tốc bậc ba)
        class Hieu { public CanvasGroup g; public RectTransform r; public float tu, den, t0, dai, coTu = 1, coDen = 1; public System.Action xong; }
        readonly List<Hieu> hieus = new();

        internal void Mo(CanvasGroup g, bool hien, float giay, System.Action xong = null, bool phong = false)
        {
            for (int i = hieus.Count - 1; i >= 0; i--) if (hieus[i].g == g) hieus.RemoveAt(i);
            if (hien) g.gameObject.SetActive(true);
            g.blocksRaycasts = hien; g.interactable = hien;
            var h = new Hieu { g = g, tu = g.alpha, den = hien ? 1 : 0, t0 = Time.unscaledTime, dai = Mathf.Max(giay, 0.01f) };
            if (phong) { h.r = (RectTransform)g.transform; h.coTu = hien ? 0.94f : 1; h.coDen = hien ? 1 : 0.94f; }
            h.xong = () => { if (!hien && g != cgMan) g.gameObject.SetActive(false); xong?.Invoke(); };
            hieus.Add(h);
        }

        void ChayHieu()
        {
            float now = Time.unscaledTime;
            for (int i = hieus.Count - 1; i >= 0; i--)
            {
                var h = hieus[i];
                if (h.g == null) { hieus.RemoveAt(i); continue; }
                float k = Mathf.Clamp01((now - h.t0) / h.dai), e = 1 - (1 - k) * (1 - k) * (1 - k);
                h.g.alpha = Mathf.Lerp(h.tu, h.den, e);
                if (h.r != null) h.r.localScale = Vector3.one * Mathf.Lerp(h.coTu, h.coDen, e);
                if (k >= 1) { hieus.RemoveAt(i); h.xong?.Invoke(); }
            }
        }

        /// <summary>Mờ dần ra 424 ms → đổi cảnh → hiện dần 424 ms.</summary>
        void ChuyenCanh(System.Action giua)
        {
            if (!daDung) { giua(); return; }
            AmThanh.PhatGiaoDien("luot", 0.6f);
            Mo(cgMan, true, 0.424f, () => { giua(); Mo(cgMan, false, 0.424f); });
            cgMan.blocksRaycasts = true;
        }

        // ═════════════════════════ MENU CẢNG
        readonly Button[] nutLop = new Button[3];
        readonly Text[] chuLop = new Text[3];
        readonly Image[] nenLop = new Image[3];
        readonly Text[] chuCap = new Text[5], giaCap = new Text[5];
        readonly Button[] nutCap = new Button[5];
        readonly Image[,] chamCap = new Image[5, 5];
        readonly Image[] thanhGoc = new Image[7], thanhThem = new Image[7];
        readonly Text[] chuThanh = new Text[7];
        Text tTrangThai, tXp, tTenTau, tVaiTro, tNangCapTieuDe;
        InputField oTen, oIp;
        RectTransform menu;
        bool coKeyArt;
        GameObject tauXem; int lopXem = -1;

        void DungMenu()
        {
            menu = Hop(vungAnToan, "Menu", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            cgMenu = Nhom(menu);
            var keyArt = Resources.Load<Texture2D>("UI/keyart");
            var clipNen = NenDong.ChonClip();   // nền động Veo (ngày / hoàng hôn / đêm theo giờ máy)
            if (keyArt != null || clipNen != null)
            {
                var nenAnh = Hop(menu, "KeyArt", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.zero, Vector2.zero);
                var ri = nenAnh.gameObject.AddComponent<RawImage>(); ri.texture = keyArt; ri.raycastTarget = false;
                if (keyArt == null) ri.color = Color.black;   // chưa có khung video đầu → đen (NenDong bật lại trắng)
                var fit = nenAnh.gameObject.AddComponent<AspectRatioFitter>();
                fit.aspectMode = AspectRatioFitter.AspectMode.EnvelopeParent;
                fit.aspectRatio = clipNen != null ? clipNen.width / (float)clipNen.height : keyArt.width / (float)keyArt.height;
                if (clipNen != null)
                {
                    var nd = nenAnh.gameObject.AddComponent<NenDong>(); nd.Gan(ri, clipNen);
                }
                coKeyArt = true;
            }
            // dải tối hai bên cho chữ nổi trên ảnh
            NenDai(menu, 0, 0.5f, true); NenDai(menu, 0.5f, 1, false);
            var hs = Game.I.HoSo;

            // ── cột trái 38,2%: xưởng tàu
            var trai = Hop(menu, "CotTrai", Vector2.zero, new Vector2(0.382f, 1), new Vector2(42, 42), new Vector2(-16, -42));
            var L = KhungVua(trai, new Vector2(640, 996), 0);
            ChuTL(L, "PHÁO HẠM", 68, Vang, TextAnchor.UpperLeft, 0, 0, 640, 84, FontStyle.Bold).gameObject.AddComponent<Shadow>().effectColor = new Color(0, 0, 0, 0.5f);
            ChuTL(L, "Hải chiến tàu buồm 3 đấu 3 · kỹ năng quyết định, không bán sức mạnh", 16, Kem, TextAnchor.UpperLeft, 0, 84, 640, 26);
            Nen(TL(L, "Gach", 0, 120, 110, 3), Vang);
            ChuTL(L, "CHỌN TÀU", 16, Phu, TextAnchor.LowerLeft, 0, 136, 640, 26, FontStyle.Bold);
            float wTab = (640 - 2 * 10) / 3f;
            for (int i = 0; i < 3; i++)
            {
                int l = i;
                nutLop[i] = NutTL(L, "", 26, Color.white, Kem, i * (wTab + 10), 168, wTab, 68, () => ChonLop(l));
                nenLop[i] = (Image)nutLop[i].targetGraphic;
                chuLop[i] = nutLop[i].GetComponentInChildren<Text>();
            }
            // ảnh xem trước tàu (RenderTexture) trong khung kính
            var khungXem = TL(L, "KhungXem", 0, 252, 640, 396);
            Nen(khungXem, NenNhat, bo);
            DungXemTau(khungXem);
            tTenTau = Chu(khungXem, "", 42, Kem, TextAnchor.LowerLeft, Vector2.zero, new Vector2(1, 0), new Vector2(26, 10), new Vector2(-26, 68), FontStyle.Bold);
            tTenTau.gameObject.AddComponent<Shadow>().effectColor = new Color(0, 0, 0, 0.6f);
            tVaiTro = ChuTL(L, "", 16, Kem, TextAnchor.UpperLeft, 0, 658, 640, 52);
            // thông số dạng thanh: phần kem = gốc, phần vàng = nhờ nâng cấp
            string[] tenThanh = { "Máu", "Tốc độ", "Tầm bắn", "Tốc độ nạp", "Xuyên giáp", "Sát thương/phút", "Bẻ lái" };
            for (int k = 0; k < 7; k++)
            {
                float y = 716 + k * 40;
                ChuTL(L, tenThanh[k], 16, Phu, TextAnchor.MiddleLeft, 0, y, 178, 26);
                var nenThanh = TL(L, "Thanh", 178, y + 9, 336, 8);
                Nen(nenThanh, TrangMo, bo);
                thanhGoc[k] = Nen(Hop(nenThanh, "Goc", Vector2.zero, new Vector2(0.5f, 1), Vector2.zero, Vector2.zero), Kem, bo);
                thanhThem[k] = Nen(Hop(nenThanh, "Them", new Vector2(0.5f, 0), new Vector2(0.5f, 1), Vector2.zero, Vector2.zero), Vang, bo);
                chuThanh[k] = ChuTL(L, "", 16, Kem, TextAnchor.MiddleRight, 520, y, 120, 26, FontStyle.Bold);
            }

            // ── cột phải 38,2%: nâng cấp + ra khơi
            var phai = Hop(menu, "CotPhai", new Vector2(0.618f, 0), Vector2.one, new Vector2(16, 42), new Vector2(-42, -42));
            var R = KhungVua(phai, new Vector2(640, 996), 1);
            var the = TL(R, "TheXp", 0, 0, 452, 52); Nen(the, NenKinh, bo);
            tXp = Chu(the, "", 26, Vang, TextAnchor.MiddleLeft, Vector2.zero, Vector2.one, new Vector2(16, 0), new Vector2(-10, 0), FontStyle.Bold);
            NutTL(R, "Cài đặt", 16, NenKinh, Kem, 462, 0, 178, 52, () => MoCaiDat(true));
            oTen = O(R, "Tên thuyền trưởng", hs.ten, 0, 68, 640, 52);
            oTen.characterLimit = 18;
            oTen.onEndEdit.AddListener(s => { Game.I.HoSo.ten = string.IsNullOrWhiteSpace(s) ? "Thuyền trưởng" : s.Trim(); Game.I.HoSo.Luu(); });

            var khungCap = TL(R, "KhungNangCap", 0, 136, 640, 440); Nen(khungCap, NenKinh, bo);
            tNangCapTieuDe = ChuTL(khungCap, "", 16, Phu, TextAnchor.MiddleLeft, 26, 10, 588, 26, FontStyle.Bold);
            for (int k = 0; k < 5; k++)
            {
                int nh = k; float y = 42 + k * 78;
                chuCap[k] = ChuTL(khungCap, "", 26, Kem, TextAnchor.UpperLeft, 26, y + 4, 300, 68, FontStyle.Bold);
                for (int c = 0; c < 5; c++) chamCap[k, c] = Nen(TL(khungCap, "Cham", 26 + c * 26, y + 42, 16, 16), TrangMo, bo);
                giaCap[k] = ChuTL(khungCap, "", 16, Phu, TextAnchor.MiddleLeft, 168, y + 38, 300, 26);
                nutCap[k] = NutTL(khungCap, "", 16, Vang, new Color(0.1f, 0.15f, 0.2f), 640 - 26 - 110, y + 2, 110, 68, () =>
                {
                    if (Game.I.HoSo.NangCap(Game.I.HoSo.lop, nh)) { AmThanh.PhatGiaoDien("ha", 0.5f); CapNhatMenu(); TrangThai("Đã nâng cấp " + BangTau.TenNhanh[nh] + "!"); }
                });
            }

            NutTL(R, "RA KHƠI · CHƠI VỚI MÁY", 42, Cam, Color.white, 0, 592, 640, 110, () => Game.I.ChoiVoiMay())
                .gameObject.AddComponent<Shadow>().effectColor = new Color(0, 0, 0, 0.35f);
            NutTL(R, "Tạo phòng (bạn bè vào)", 26, XanhNut, Color.white, 0, 718, 640, 68, () => Game.I.TaoPhong());
            oIp = O(R, "IP phòng, vd 192.168.1.7", PlayerPrefs.GetString("PhaoHam.Ip", "127.0.0.1"), 0, 802, 396, 68);
            NutTL(R, "Vào phòng", 26, XanhNut, Color.white, 406, 802, 234, 68, () =>
            {
                PlayerPrefs.SetString("PhaoHam.Ip", oIp.text); Game.I.VaoPhong(oIp.text);
            });
            tTrangThai = ChuTL(R, "", 16, new Color(1f, 0.72f, 0.62f), TextAnchor.UpperLeft, 0, 880, 640, 52, FontStyle.Bold);
            ChuTL(R, DieuKhien.CamUng ? "Cần lái trái: máy & lái · vuốt màn hình: ngắm · nút phải: bắn, ống nhòm, đổi mạn, đạn, dập lửa"
                                       : "W/S số máy · A/D lái · chuột ngắm, trái bắn, phải ống nhòm · Q đổi mạn · 1/2 đạn · E dập lửa · Tab bảng điểm · Esc chuột",
                10, Phu, TextAnchor.LowerLeft, 0, 936, 640, 60);
            ChonLop(hs.lop);
        }

        void NenDai(RectTransform cha, float x0, float x1, bool trai)
        {
            var t = new Texture2D(64, 1, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
            for (int x = 0; x < 64; x++) { float u = x / 63f; float a = trai ? 1 - u : u; t.SetPixel(x, 0, new Color(0.02f, 0.06f, 0.1f, a * a * 0.72f)); }
            t.Apply();
            var r = Hop(cha, "Dai", new Vector2(x0, 0), new Vector2(x1, 1), Vector2.zero, Vector2.zero);
            var ri = r.gameObject.AddComponent<RawImage>(); ri.texture = t; ri.raycastTarget = false;
        }

        void ChonLop(int l)
        {
            var hs = Game.I.HoSo;
            if (!hs.DaMo(l)) { TrangThai($"{BangTau.Lop[l].ten} mở khóa khi đạt {BangTau.XpMoKhoa[l]:N0} kinh nghiệm tổng (bạn có {hs.xpTong:N0})."); return; }
            if (hs.lop != l) AmThanh.PhatGiaoDien("luot", 0.4f);
            hs.lop = l; hs.Luu();
            CapNhatMenu();
        }

        void TrangThai(string s) { if (tTrangThai) tTrangThai.text = s; }

        // giá trị lớn nhất (lớp mạnh nhất, nâng tối đa) để chuẩn hóa thanh
        const float MaxHp = 42000 * 1.21f, MaxTocDo = 16 * 1.13f * 1.94f, MaxTam = 2200, MaxNap = 1 / (4.2f * 0.79f), MaxXuyen = 466, MaxDpm = 5200 * 1.21f * 60 / (11 * 0.79f), MaxLai = 10 * 1.34f;

        public void CapNhatMenu()
        {
            var hs = Game.I.HoSo;
            for (int i = 0; i < 3; i++)
            {
                bool mo = hs.DaMo(i), chon = i == hs.lop;
                nenLop[i].color = chon ? Vang : mo ? NenKinh : new Color(0.1f, 0.13f, 0.17f, 0.8f);
                chuLop[i].color = chon ? new Color(0.1f, 0.15f, 0.2f) : mo ? Kem : Xam;
                chuLop[i].text = mo ? BangTau.Lop[i].ten : $"{BangTau.Lop[i].ten}\n<size={CoChu(10)}>khóa · {BangTau.XpMoKhoa[i]:N0} KN</size>";
            }
            var cap = hs.Cap(hs.lop);
            var s0 = BangTau.ApDung(hs.lop, 0);
            var s = BangTau.ApDung(hs.lop, BangTau.GoiCap(cap));
            tTenTau.text = s.ten;
            tVaiTro.text = s.vaiTro;
            Thanh(0, s0.hp / MaxHp, s.hp / MaxHp, $"{s.hp:N0}");
            Thanh(1, s0.tocDo * 1.94f / MaxTocDo, s.tocDo * 1.94f / MaxTocDo, $"{s.tocDo * 1.94f:F0} hl");
            Thanh(2, s0.tamBan / MaxTam, s.tamBan / MaxTam, $"{s.tamBan:N0} m");
            Thanh(3, 1 / s0.napDan / MaxNap, 1 / s.napDan / MaxNap, $"{s.napDan:F1} s");
            Thanh(4, s0.xuyenAP / MaxXuyen, s.xuyenAP / MaxXuyen, $"{s.xuyenAP:F0} mm");
            Thanh(5, s0.satThuongAP * 60 / s0.napDan / MaxDpm, s.satThuongAP * 60 / s.napDan / MaxDpm, $"{s.satThuongAP * 60 / s.napDan:N0}");
            Thanh(6, s0.quay / MaxLai, s.quay / MaxLai, $"{s.quay:F1}°/s");

            tXp.text = $"{hs.xp:N0} KN   <size={CoChu(16)}><color=#A8BCD0>tổng {hs.xpTong:N0}</color></size>";
            tNangCapTieuDe.text = $"NÂNG CẤP · {s.ten.ToUpper()}";
            for (int k = 0; k < 5; k++)
            {
                chuCap[k].text = BangTau.TenNhanh[k];
                for (int c = 0; c < 5; c++) chamCap[k, c].color = c < cap[k] ? Vang : TrangMo;
                bool het = cap[k] >= BangTau.CapToiDa;
                int gia = het ? 0 : BangTau.GiaCap(cap[k]);
                giaCap[k].text = BangTau.MoTaNhanh[k];
                nutCap[k].GetComponentInChildren<Text>().text = het ? "Tối đa" : $"Nâng\n{gia} KN";
                nutCap[k].interactable = !het && hs.xp >= gia;
            }
            DatTauXem(hs.lop);
        }

        void Thanh(int k, float goc, float moi, string giaTri)
        {
            goc = Mathf.Clamp01(goc); moi = Mathf.Clamp(moi, goc, 1);
            var a = thanhGoc[k].rectTransform; a.anchorMax = new Vector2(goc, 1);
            var b = thanhThem[k].rectTransform; b.anchorMin = new Vector2(goc, 0); b.anchorMax = new Vector2(moi, 1);
            thanhThem[k].enabled = moi - goc > 0.002f;
            chuThanh[k].text = giaTri;
        }

        // ── xem trước tàu: camera riêng vẽ vào RenderTexture, lớp 31 (camera chính không thấy)
        const int LopXem = 31;
        Camera camXem; RenderTexture rtXem; Transform tauMau; int lopMau = -1;
        static readonly Vector3 GocXem = new(0, 4236, 0);

        void DungXemTau(RectTransform khung)
        {
            bool dt = Game.LaDienThoai;
            rtXem = new RenderTexture(dt ? 640 : 960, dt ? 396 : 594, 16, RenderTextureFormat.ARGB32) { name = "XemTau", antiAliasing = dt ? 1 : 4 };
            var go = new GameObject("CamXemTau");
            camXem = go.AddComponent<Camera>();
            camXem.clearFlags = CameraClearFlags.SolidColor; camXem.backgroundColor = Trong;
            camXem.cullingMask = 1 << LopXem; camXem.targetTexture = rtXem;
            camXem.fieldOfView = 26; camXem.nearClipPlane = 1; camXem.farClipPlane = 1000;
            camXem.allowHDR = false; camXem.depth = -10;
            var ucd = go.GetComponent<UniversalAdditionalCameraData>();
            if (ucd == null) ucd = go.AddComponent<UniversalAdditionalCameraData>();
            ucd.renderPostProcessing = false; ucd.renderShadows = false;
            if (Camera.main != null) Camera.main.cullingMask &= ~(1 << LopXem);
            var anh = Hop(khung, "AnhTau", Vector2.zero, Vector2.one, new Vector2(10, 10), new Vector2(-10, -10));
            var ri = anh.gameObject.AddComponent<RawImage>(); ri.texture = rtXem; ri.raycastTarget = false;
        }

        void DatTauMau(int l)
        {
            if (lopMau == l && tauMau != null) return;
            if (tauMau != null) Destroy(tauMau.gameObject);
            lopMau = l;
            var mau = Resources.Load<GameObject>("Tau/" + BangTau.Lop[l].model);
            if (mau == null) return;
            var g = Instantiate(mau, GocXem, Quaternion.identity);
            g.name = "TauXemTruoc";
            ShipNet.ToMauDoi(g.transform, 0);
            foreach (var t in g.GetComponentsInChildren<Transform>(true)) t.gameObject.layer = LopXem;
            foreach (var r in g.GetComponentsInChildren<Renderer>(true)) r.shadowCastingMode = ShadowCastingMode.Off;
            foreach (var c in g.GetComponentsInChildren<Collider>(true)) c.enabled = false;
            tauMau = g.transform;
            // khung máy quay theo hộp bao của tàu
            var rs = g.GetComponentsInChildren<Renderer>();
            var b = new Bounds(GocXem, Vector3.one);
            if (rs.Length > 0) { b = rs[0].bounds; foreach (var r in rs) b.Encapsulate(r.bounds); }
            float bk = Mathf.Max(b.extents.magnitude, 1);
            float kc = bk / Mathf.Sin(13 * Mathf.Deg2Rad) * 0.9f;
            var tam = b.center;
            camXem.transform.position = tam + new Vector3(0, bk * 0.36f, -kc);
            camXem.transform.LookAt(tam);
            camXem.farClipPlane = kc + bk * 3;
        }

        void DatTauXem(int l)
        {
            DatTauMau(l);
            // không có ảnh nền: dựng tàu trưng bày giữa biển như cũ (DieuKhien.MenuCamera bay vòng quanh)
            if (coKeyArt || (lopXem == l && tauXem != null)) return;
            if (tauXem != null) Destroy(tauXem);
            var mau = Resources.Load<GameObject>("Tau/" + BangTau.Lop[l].model);
            if (mau == null) return;
            lopXem = l;
            tauXem = Instantiate(mau);
            tauXem.name = "TauTrungBay";
            ShipNet.ToMauDoi(tauXem.transform, 0);
            LTauXem = BangTau.Lop[l].L;
        }

        public void HienMenu()
        {
            ChuyenCanh(() =>
            {
                trongTran = false;
                cgMenu.gameObject.SetActive(true); cgMenu.alpha = 1; cgMenu.blocksRaycasts = true; cgMenu.interactable = true;
                cgHud.gameObject.SetActive(false); cgKetQua.gameObject.SetActive(false);
                if (cgCaiDat.gameObject.activeSelf) MoCaiDat(false);
                oTen.text = Game.I.HoSo.ten;
                CapNhatMenu();
                TrangThai(Mang.I != null ? Mang.I.loiCuoi : "");
                DieuKhien.KhoaChuot(false);
                CongHud.Don();
                huongDan?.Tat();
                if (camXem) camXem.enabled = true;
                NhacNen.I?.ChuyenSang(false);
            });
        }

        public void HienTran(string diaChi)
        {
            ChuyenCanh(() =>
            {
                trongTran = true;
                cgMenu.gameObject.SetActive(false);
                cgHud.gameObject.SetActive(true); cgHud.alpha = 1;
                cgKetQua.gameObject.SetActive(false);
                if (tauXem != null) { Destroy(tauXem); tauXem = null; lopXem = -1; }
                if (camXem) camXem.enabled = false;
                diaChiPhong = diaChi;
                kSoTau = kDongHo = kTau = kMau = kTocDo = kLua = kDan = kFps = kGiua = -1; kGa = -9; kNgam = int.MinValue;
                hpTruoc = -1; toiTruoc = null;
                for (int i = 0; i < 4; i++) chiBaoT[i] = -99;
                huongDan?.BatDau();
                foreach (var (t, _) in tinChim) if (t != null) Destroy(t.gameObject);
                tinChim.Clear(); chuoiHa = 0; kVung = -9; kCho = -9; kChoDoi = -1;
                daChieuChiem = false; for (int i = 0; i < 3; i++) chuVungTruoc[i] = -9;
                nenCho.DoiClip(NenDong.Clip(ClipCho[Random.Range(0, ClipCho.Length)]));
                NhacNen.I?.ChuyenSang(true);
                // cảnh Veo vào trận (8 s, chạm/phím để bỏ qua); chụp ảnh tự động thì bỏ
                if (Game.Arg("-chup") == null || Game.Arg("-xemvaotran") != null) IntroVideo.Chay(canvas.transform, "vao-tran");
            });
        }

        // ═════════════════════════ CÀI ĐẶT
        readonly List<(Button b, int giaTri, int nhom)> doan = new();
        Slider sNhac, sHieuUng, sChuot, sCamUng;
        Text tNhac, tHieuUng, tChuot, tCamUng;

        void DungCaiDat()
        {
            var phu = Hop(canvas.transform, "CaiDat", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            Nen(phu, new Color(0.01f, 0.03f, 0.06f, 0.62f)).raycastTarget = true;
            cgCaiDat = Nhom(phu);
            var vua = Hop(phu, "Vua", Vector2.zero, Vector2.one, new Vector2(26, 26), new Vector2(-26, -26));
            var C = KhungVua(vua, new Vector2(754, 760));
            C.anchorMin = C.anchorMax = new Vector2(0.5f, 0.5f); C.pivot = new Vector2(0.5f, 0.5f); C.anchoredPosition = Vector2.zero;
            Nen(C, NenKinh, bo);
            ChuTL(C, "CÀI ĐẶT", 42, Vang, TextAnchor.MiddleLeft, 42, 16, 400, 68, FontStyle.Bold);
            float y = 100, nhan = 42, dk = 42 + 246, rong = 754 - 42 - dk;

            void Hang(string ten) => ChuTL(C, ten, 16, Kem, TextAnchor.MiddleLeft, nhan, y, 236, 52, FontStyle.Bold);
            void Doan(string[] nhanNut, int[] giaTri, int nhom, System.Action<int> chon)
            {
                float w = (rong - (nhanNut.Length - 1) * 6) / nhanNut.Length;
                for (int i = 0; i < nhanNut.Length; i++)
                {
                    int v = giaTri[i];
                    var b = NutTL(C, nhanNut[i], 16, NenNhat, Kem, dk + i * (w + 6), y + 4, w, 44, () => { chon(v); CaiDat.ApDung(); CapNhatCaiDat(); });
                    doan.Add((b, v, nhom));
                }
            }

            Hang("Chất lượng đồ họa"); Doan(CaiDat.TenChatLuong, new[] { 0, 1, 2, 3 }, 0, v => CaiDat.ChatLuong = (MucChatLuong)v); y += 62;
            Hang("Giới hạn khung hình"); Doan(new[] { "30", "60", "120", "Không giới hạn" }, CaiDat.MucFps, 1, v => CaiDat.GioiHanFps = v); y += 62;
            if (!Game.LaDienThoai) { Hang("Đồng bộ dọc (VSync)"); Doan(new[] { "Tắt", "Bật" }, new[] { 0, 1 }, 2, v => CaiDat.VSync = v == 1); y += 62; }
            Hang("Âm nhạc"); sNhac = ThanhTruot(C, dk, y, rong - 84, 0, 1, v => { CaiDat.AmNhac = v; CapNhatCaiDat(); }); tNhac = ChuSo(C, dk + rong - 74, y); y += 62;
            Hang("Âm hiệu ứng"); sHieuUng = ThanhTruot(C, dk, y, rong - 84, 0, 1, v => { CaiDat.AmHieuUng = v; AmThanh.AmLuong = v; CapNhatCaiDat(); }); tHieuUng = ChuSo(C, dk + rong - 74, y); y += 62;
            Hang("Độ nhạy chuột"); sChuot = ThanhTruot(C, dk, y, rong - 84, 0.382f, 2.618f, v => { CaiDat.DoNhayChuot = v; CapNhatCaiDat(); }); tChuot = ChuSo(C, dk + rong - 74, y); y += 62;
            Hang("Độ nhạy cảm ứng"); sCamUng = ThanhTruot(C, dk, y, rong - 84, 0.382f, 2.618f, v => { CaiDat.DoNhayCamUng = v; CapNhatCaiDat(); }); tCamUng = ChuSo(C, dk + rong - 74, y); y += 62;
            Hang("Đảo trục dọc"); Doan(new[] { "Tắt", "Bật" }, new[] { 0, 1 }, 3, v => CaiDat.DaoTrucY = v == 1); y += 62;

            float yd = 760 - 42 - 68;
            NutTL(C, "Xem lại hướng dẫn", 16, NenNhat, Kem, 42, yd, 220, 68, () => { HuongDan.DatLai(); TrangThai("Hướng dẫn sẽ hiện ở trận tới."); huongDan?.BatDauNeuDangTran(); MoCaiDat(false); });
            NutTL(C, "Mặc định", 16, NenNhat, Kem, 42 + 230, yd, 178, 68, () => { CaiDat.MacDinh(); CaiDat.ApDung(); CapNhatCaiDat(); });
            NutTL(C, "Xong", 26, Cam, Color.white, 754 - 42 - 220, yd, 220, 68, () => MoCaiDat(false));
            phu.gameObject.SetActive(false); cgCaiDat.alpha = 0;
        }

        Text ChuSo(Transform cha, float x, float y) => ChuTL(cha, "", 16, Vang, TextAnchor.MiddleRight, x, y, 74, 52, FontStyle.Bold);

        Slider ThanhTruot(Transform cha, float x, float y, float w, float min, float max, System.Action<float> doi)
        {
            var r = TL(cha, "ThanhTruot", x, y + 13, w, 26);
            Nen(Hop(r, "Nen", new Vector2(0, 0.5f), new Vector2(1, 0.5f), new Vector2(0, -4), new Vector2(0, 4)), new Color(1, 1, 1, 0.16f), bo);
            var vungTo = Hop(r, "VungTo", new Vector2(0, 0.5f), new Vector2(1, 0.5f), new Vector2(0, -4), new Vector2(0, 4));
            var to = Hop(vungTo, "To", Vector2.zero, new Vector2(0, 1), Vector2.zero, Vector2.zero);
            Nen(to, Vang, bo).raycastTarget = false;
            var vungNum = Hop(r, "VungNum", Vector2.zero, Vector2.one, new Vector2(13, 0), new Vector2(-13, 0));
            var num = Hop(vungNum, "Num", new Vector2(0, 0.5f), new Vector2(0, 0.5f), new Vector2(-13, -13), new Vector2(13, 13));
            var imgNum = Nen(num, Kem, tron);
            var s = r.gameObject.AddComponent<Slider>();
            s.fillRect = to; s.handleRect = num; s.targetGraphic = imgNum; s.direction = Slider.Direction.LeftToRight;
            s.minValue = min; s.maxValue = max;
            s.onValueChanged.AddListener(v => doi(v));
            return s;
        }

        public void MoCaiDat(bool mo)
        {
            if (mo)
            {
                CapNhatCaiDat();
                Mo(cgCaiDat, true, 0.262f, null, true);
                cgCaiDat.transform.SetAsLastSibling(); cgMan.transform.SetAsLastSibling();
                NhacNen.I?.Giam(true);
                DieuKhien.KhoaChuot(false);
            }
            else
            {
                CaiDat.Luu();
                Mo(cgCaiDat, false, 0.262f, null, true);
                NhacNen.I?.Giam(false);
            }
        }

        void CapNhatCaiDat()
        {
            foreach (var (b, v, nhom) in doan)
            {
                int cur = nhom == 0 ? (int)CaiDat.ChatLuong : nhom == 1 ? CaiDat.GioiHanFps : nhom == 2 ? (CaiDat.VSync ? 1 : 0) : (CaiDat.DaoTrucY ? 1 : 0);
                bool chon = cur == v;
                b.targetGraphic.color = chon ? Vang : NenNhat;
                b.GetComponentInChildren<Text>().color = chon ? new Color(0.1f, 0.15f, 0.2f) : Kem;
                // khóa FPS vô nghĩa khi đang bật VSync trên PC
                if (nhom == 1) b.interactable = Game.LaDienThoai || !CaiDat.VSync;
            }
            sNhac.SetValueWithoutNotify(CaiDat.AmNhac); tNhac.text = $"{CaiDat.AmNhac * 100:F0}%";
            sHieuUng.SetValueWithoutNotify(CaiDat.AmHieuUng); tHieuUng.text = $"{CaiDat.AmHieuUng * 100:F0}%";
            sChuot.SetValueWithoutNotify(CaiDat.DoNhayChuot); tChuot.text = $"{CaiDat.DoNhayChuot:F2}";
            sCamUng.SetValueWithoutNotify(CaiDat.DoNhayCamUng); tCamUng.text = $"{CaiDat.DoNhayCamUng:F2}";
        }

        // ═════════════════════════ HUD TRẬN
        Text tNgam, tTau, tLop, tMauSo, tTocDo, tLua, tDongHo, tXanh, tDo, tGiua, tBang, tThongBao, tPhong, tHuongDan, tHa, tCanhBao;
        Image thanhMau, thanhChiemXanh, thanhChiemDo, nenMap, tauToiMap, nenCanhBao;
        readonly Image[] oGa = new Image[6]; readonly Text[] chuGa = new Text[6];
        readonly Image[] chipDan = new Image[2]; readonly Text[] chuDan = new Text[2];
        readonly List<Image> chamPhao = new();
        readonly List<Image> chamMap = new();
        readonly List<(Text t, float het)> tinChim = new();
        RectTransform khungTin, laBan, hangPhao, hitMarker, khungHa, chiBaoGoc, vungKyNang, nonMap1, nonMap2;
        readonly List<(RectTransform r, float goc)> vachLaBan = new();
        RectTransform dauVong, dauMui;
        readonly RectTransform[] dauDich = new RectTransform[6];
        CanvasGroup cgHa;
        Button nutVeCang, nutCaiDatHud;
        float nhipHud, hetBang, hetThongBao, hetHa, tHit = -9, xacNhanVe;
        string diaChiPhong = "";
        Color mauHit; Image[] vachHit;
        // chỉ báo hướng bị bắn
        readonly Image[] chiBao = new Image[4]; readonly float[] chiBaoT = { -99, -99, -99, -99 }; readonly Vector3[] chiBaoTu = new Vector3[4];
        float hpTruoc = -1, lanBaoCuoi; ShipNet toiTruoc;
        // cảnh báo sinh vật: mũi tên mép màn hình
        readonly RectTransform[] muiTen = new RectTransform[3]; readonly Text[] chuMuiTen = new Text[3];
        // kỹ năng
        int phienKyNang = -1;
        readonly List<(CongHud.KyNang k, Image nen, Image hoi, Image vien)> oKyNang = new();
        // bảng điểm
        readonly List<(RectTransform r, Text ten, Image mau, Image nen)> hangDiem = new();
        Text tTieuDeXanh, tTieuDeDo;
        // khóa bộ nhớ đệm chữ (chỉ dựng chuỗi khi giá trị đổi → đỡ rác GC)
        int kSoTau = -1, kDongHo = -1, kNgam = int.MinValue, kTau = -1, kMau = -1, kTocDo = -1, kLua = -1, kDan = -1, kFps = -1, kGa = -9, kGiua = -1;

        const float BanKinhMap = 144;   // nửa cạnh bản đồ nhỏ (px) — 288 px
        Image vongChinhMap; readonly Image[] vungMap = new Image[3];

        void DungHud()
        {
            hud = Hop(vungAnToan, "Hud", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            cgHud = Nhom(hud);
            var giua = new Vector2(0.5f, 0.5f);
            Color bong = new(0, 0, 0, 0.6f);

            // ── tâm ngắm + vạch đón đầu + dấu trúng
            Nen(Hop(hud, "Tam", giua, giua, new Vector2(-4, -4), new Vector2(4, 4)), Color.white, tron).raycastTarget = false;
            foreach (var (a, b) in new[] { (new Vector2(-68, -1), new Vector2(-16, 1)), (new Vector2(16, -1), new Vector2(68, 1)), (new Vector2(-1, -42), new Vector2(1, -16)) })
                Nen(Hop(hud, "Vach", giua, giua, a, b), new Color(1, 1, 1, 0.85f)).raycastTarget = false;
            for (int k = 1; k <= 4; k++)
                foreach (int s in new[] { -1, 1 })
                    Nen(Hop(hud, "VachDon", giua, giua, new Vector2(s * k * 16 * Phi.V - 1, -6), new Vector2(s * k * 16 * Phi.V + 1, 6)), new Color(1, 1, 1, 0.5f)).raycastTarget = false;
            hitMarker = Hop(hud, "DauTrung", giua, giua, new Vector2(-26, -26), new Vector2(26, 26));
            for (int i = 0; i < 4; i++)
            {
                var v = Hop(hitMarker, "Vach", giua, giua, new Vector2(-1.5f, 10), new Vector2(1.5f, 22));
                v.pivot = new Vector2(0.5f, 0.5f);
                var rr = Hop(hitMarker, "Xoay", giua, giua, Vector2.zero, Vector2.zero);
                rr.localRotation = Quaternion.Euler(0, 0, 45 + i * 90);
                v.SetParent(rr, false);
                Nen(v, Color.white).raycastTarget = false;
            }
            vachHit = hitMarker.GetComponentsInChildren<Image>(true);
            hitMarker.gameObject.SetActive(false);
            tNgam = Chu(hud, "", 16, Color.white, TextAnchor.UpperCenter, giua, giua, new Vector2(-178, -110), new Vector2(178, -48), FontStyle.Bold);
            tNgam.gameObject.AddComponent<Shadow>().effectColor = bong;

            // ── chỉ báo hướng bị bắn (cung đỏ quanh tâm, bán kính 178)
            chiBaoGoc = Hop(hud, "ChiBao", giua, giua, Vector2.zero, Vector2.zero);
            for (int i = 0; i < 4; i++)
            {
                var xoay = Hop(chiBaoGoc, "Xoay", giua, giua, Vector2.zero, Vector2.zero);
                var c = Hop(xoay, "Cung", giua, giua, new Vector2(-64, 178 - 21), new Vector2(64, 178 + 21));
                chiBao[i] = Nen(c, new Color(1, 0.25f, 0.2f, 0), cung); chiBao[i].raycastTarget = false;
            }

            // ── la bàn (trên cùng) — canvas con: chạy mỗi khung hình mà không dựng lại cả HUD
            laBan = Hop(hud, "LaBan", new Vector2(0.5f, 1), new Vector2(0.5f, 1), new Vector2(-343, -68), new Vector2(343, -16));
            laBan.gameObject.AddComponent<Canvas>();
            Nen(laBan, NenNhat, bo).raycastTarget = false;
            laBan.gameObject.AddComponent<RectMask2D>();
            string[] huong = { "B", "ĐB", "Đ", "ĐN", "N", "TN", "T", "TB" };
            for (int g = 0; g < 360; g += 15)
            {
                bool chinh = g % 45 == 0;
                RectTransform r;
                if (chinh)
                {
                    var t = Chu(laBan, huong[g / 45], g % 90 == 0 ? 26 : 16, g == 0 ? Vang : Kem, TextAnchor.MiddleCenter, giua, giua, new Vector2(-26, -21), new Vector2(26, 21), FontStyle.Bold);
                    r = t.rectTransform;
                }
                else { r = Hop(laBan, "Vach", giua, giua, new Vector2(-1, -8), new Vector2(1, 8)); Nen(r, new Color(1, 1, 1, 0.5f)).raycastTarget = false; }
                vachLaBan.Add((r, g));
            }
            for (int i = 0; i < dauDich.Length; i++)   // dấu tàu địch trong tầm 2.618 m (tam giác đỏ chỉ xuống)
            {
                dauDich[i] = Hop(laBan, "Dich", giua, giua, new Vector2(-6, 10), new Vector2(6, 22));
                dauDich[i].localRotation = Quaternion.Euler(0, 0, 180);
                Nen(dauDich[i], ShipNet.MauDoi[1], tamGiac).raycastTarget = false;
                dauDich[i].gameObject.SetActive(false);
            }
            dauMui = Hop(laBan, "MuiTau", giua, giua, new Vector2(-6, 10), new Vector2(6, 22));
            dauMui.localRotation = Quaternion.Euler(0, 0, 180);
            Nen(dauMui, Color.white, tamGiac).raycastTarget = false;
            dauVong = Hop(laBan, "VongGiua", giua, giua, new Vector2(-6, -24), new Vector2(6, -12));
            Nen(dauVong, Vang, tamGiac).raycastTarget = false;
            Nen(Hop(laBan, "Kim", new Vector2(0.5f, 0), new Vector2(0.5f, 0), new Vector2(-1, 0), new Vector2(1, 10)), Vang).raycastTarget = false;

            // ── bảng tỉ số: XANH n · đồng hồ · n ĐỎ + thanh chiếm vùng
            var tren = Hop(hud, "Tren", new Vector2(0.5f, 1), new Vector2(0.5f, 1), new Vector2(-233, -162), new Vector2(233, -78));
            Nen(tren, NenKinh, bo);
            tXanh = Chu(tren, "", 26, ShipNet.MauDoi[0], TextAnchor.MiddleLeft, Vector2.zero, Vector2.one, new Vector2(26, 16), new Vector2(0, 0), FontStyle.Bold);
            tDo = Chu(tren, "", 26, ShipNet.MauDoi[1], TextAnchor.MiddleRight, Vector2.zero, Vector2.one, new Vector2(0, 16), new Vector2(-26, 0), FontStyle.Bold);
            tDongHo = Chu(tren, "", 26, Vang, TextAnchor.MiddleCenter, Vector2.zero, Vector2.one, new Vector2(0, 16), new Vector2(0, 0), FontStyle.Bold);
            var chiem = Hop(tren, "Chiem", new Vector2(0, 0), new Vector2(1, 0), new Vector2(26, 10), new Vector2(-26, 20));
            Nen(chiem, new Color(1, 1, 1, 0.16f), bo);
            thanhChiemXanh = Nen(Hop(chiem, "X", new Vector2(0, 0), new Vector2(0.5f, 1), Vector2.zero, Vector2.zero), ShipNet.MauDoi[0]);
            thanhChiemXanh.sprite = trang; thanhChiemXanh.type = Image.Type.Filled; thanhChiemXanh.fillMethod = Image.FillMethod.Horizontal; thanhChiemXanh.fillOrigin = 1;
            thanhChiemDo = Nen(Hop(chiem, "D", new Vector2(0.5f, 0), new Vector2(1, 1), Vector2.zero, Vector2.zero), ShipNet.MauDoi[1]);
            thanhChiemDo.sprite = trang; thanhChiemDo.type = Image.Type.Filled; thanhChiemDo.fillMethod = Image.FillMethod.Horizontal; thanhChiemDo.fillOrigin = 0;

            // ── cảnh báo sinh vật (dưới bảng tỉ số) + mũi tên mép màn hình
            var cb = Hop(hud, "CanhBao", new Vector2(0.5f, 1), new Vector2(0.5f, 1), new Vector2(-309, -224), new Vector2(309, -172));
            nenCanhBao = Nen(cb, new Color(0.6f, 0.25f, 0.05f, 0.86f), bo); nenCanhBao.raycastTarget = false;
            tCanhBao = ChuDay(cb, "", 26, Color.white, TextAnchor.MiddleCenter, FontStyle.Bold);
            cb.gameObject.SetActive(false);
            for (int i = 0; i < 3; i++)
            {
                muiTen[i] = Hop(hud, "MuiTen", giua, giua, new Vector2(-21, -21), new Vector2(21, 21));
                var tg = Hop(muiTen[i], "Tg", giua, giua, new Vector2(-16, -16), new Vector2(16, 16));
                Nen(tg, Cam, tamGiac).raycastTarget = false;
                chuMuiTen[i] = Chu(hud, "", 16, Color.white, TextAnchor.MiddleCenter, giua, giua, new Vector2(-68, -13), new Vector2(68, 13), FontStyle.Bold);
                chuMuiTen[i].gameObject.AddComponent<Shadow>().effectColor = bong;
                muiTen[i].gameObject.SetActive(false); chuMuiTen[i].gameObject.SetActive(false);
            }

            // ── tàu của tôi (dưới trái)
            var toi = Hop(hud, "Toi", Vector2.zero, Vector2.zero, new Vector2(26, 26), new Vector2(26 + 466, 26 + 178));
            Nen(toi, NenKinh, bo);
            tTau = ChuTL(toi, "", 26, Kem, TextAnchor.MiddleLeft, 16, 10, 300, 36, FontStyle.Bold);
            tLop = ChuTL(toi, "", 16, Phu, TextAnchor.MiddleRight, 300, 10, 150, 36);
            var khungMau = TL(toi, "KhungMau", 16, 52, 434, 26);
            Nen(khungMau, new Color(0, 0, 0, 0.42f), bo);
            thanhMau = Nen(Hop(khungMau, "Mau", Vector2.zero, Vector2.one, new Vector2(3, 3), new Vector2(-3, -3)), XanhLa);
            thanhMau.sprite = trang; thanhMau.type = Image.Type.Filled; thanhMau.fillMethod = Image.FillMethod.Horizontal;
            tMauSo = ChuDay(khungMau, "", 16, Color.white, TextAnchor.MiddleCenter, FontStyle.Bold);
            tMauSo.gameObject.AddComponent<Shadow>().effectColor = bong;
            string[] tenGa = { "Lùi", "Dừng", "¼", "½", "¾", "Hết" };
            for (int i = 0; i < 6; i++)
            {
                var o = TL(toi, "Ga", 16 + i * 46, 90, 42, 32);
                oGa[i] = Nen(o, TrangMo, bo);
                chuGa[i] = ChuDay(o, tenGa[i], i == 0 || i == 5 || i == 1 ? 10 : 16, Kem, TextAnchor.MiddleCenter, FontStyle.Bold);
            }
            tTocDo = ChuTL(toi, "", 26, Kem, TextAnchor.MiddleRight, 300, 84, 150, 42, FontStyle.Bold);
            tLua = ChuTL(toi, "", 16, Vang, TextAnchor.MiddleLeft, 16, 132, 434, 36, FontStyle.Bold);

            // ── hàng pháo + chọn đạn (giữa dưới) + ô kỹ năng phía trên
            hangPhao = Hop(hud, "HangPhao", new Vector2(0.5f, 0), new Vector2(0.5f, 0), new Vector2(-288, 84), new Vector2(288, 126));
            string[] tenDan = { "XUYÊN GIÁP", "NỔ MẢNH" };
            for (int i = 0; i < 2; i++)
            {
                var c = Hop(hud, "Dan", new Vector2(0.5f, 0), new Vector2(0.5f, 0), new Vector2(i == 0 ? -204 : 6, 26), new Vector2(i == 0 ? -6 : 204, 68));
                chipDan[i] = Nen(c, NenNhat, bo); chipDan[i].raycastTarget = false;
                chuDan[i] = ChuDay(c, DieuKhien.CamUng ? tenDan[i] : $"[{i + 1}] {tenDan[i]}", 16, Kem, TextAnchor.MiddleCenter, FontStyle.Bold);
            }
            vungKyNang = Hop(hud, "KyNang", new Vector2(0.5f, 0), new Vector2(0.5f, 0), new Vector2(-178, 142), new Vector2(178, 210));

            // ── giữa màn hình: đếm ngược / kết thúc, kiểu trúng, thông báo, hạ tàu
            tGiua = Chu(hud, "", 42, Color.white, TextAnchor.MiddleCenter, new Vector2(0.5f, 0.618f), new Vector2(0.5f, 0.618f), new Vector2(-466, -42), new Vector2(466, 68), FontStyle.Bold);
            tGiua.gameObject.AddComponent<Outline>().effectColor = new Color(0.05f, 0.15f, 0.25f, 0.8f);
            tBang = Chu(hud, "", 26, Vang, TextAnchor.MiddleCenter, new Vector2(0.5f, 0.382f), new Vector2(0.5f, 0.382f), new Vector2(-288, -26), new Vector2(288, 26), FontStyle.Bold);
            tBang.gameObject.AddComponent<Outline>().effectColor = new Color(0, 0, 0, 0.7f);
            tThongBao = Chu(hud, "", 26, Color.white, TextAnchor.MiddleCenter, new Vector2(0.5f, 0.78f), new Vector2(0.5f, 0.78f), new Vector2(-466, -26), new Vector2(466, 26), FontStyle.Bold);
            tThongBao.gameObject.AddComponent<Outline>().effectColor = new Color(0, 0, 0, 0.7f);
            khungHa = Hop(hud, "HaTau", new Vector2(0.5f, 0.69f), new Vector2(0.5f, 0.69f), new Vector2(-288, -34), new Vector2(288, 34));
            Nen(khungHa, new Color(0.45f, 0.08f, 0.06f, 0.86f), bo).raycastTarget = false;
            tHa = ChuDay(khungHa, "", 26, Color.white, TextAnchor.MiddleCenter, FontStyle.Bold);
            cgHa = Nhom(khungHa); cgHa.blocksRaycasts = false; cgHa.alpha = 0; khungHa.gameObject.SetActive(false);

            // ── tin hạ tàu (trên phải), địa chỉ phòng + FPS
            khungTin = Hop(hud, "TinChim", new Vector2(1, 1), new Vector2(1, 1), new Vector2(-466 - 26, -26 - 168), new Vector2(-26, -26));
            tPhong = Chu(hud, "", 10, new Color(1, 1, 1, 0.7f), TextAnchor.LowerRight, new Vector2(1, 0), new Vector2(1, 0), new Vector2(-466, 26 + 2 * BanKinhMap + 6), new Vector2(-26, 26 + 2 * BanKinhMap + 32));

            // ── bản đồ nhỏ (dưới phải) — canvas con
            var map = Hop(hud, "BanDo", new Vector2(1, 0), new Vector2(1, 0), new Vector2(-26 - 2 * BanKinhMap, 26), new Vector2(-26, 26 + 2 * BanKinhMap));
            map.gameObject.AddComponent<Canvas>();
            nenMap = Nen(map, new Color(0.08f, 0.36f, 0.48f, 0.82f), bo); nenMap.raycastTarget = false;
            map.gameObject.AddComponent<RectMask2D>();
            float rv = TranDau.BanKinhChiem / BangTau.NuaBanDo * BanKinhMap;
            vongChinhMap = Nen(Hop(map, "Vong", giua, giua, Vector2.one * -rv, Vector2.one * rv), new Color(1, 0.86f, 0.4f, 0.7f), vong); vongChinhMap.raycastTarget = false;
            float rz = TranDau.BanKinhVung / BangTau.NuaBanDo * BanKinhMap;
            for (int i = 0; i < 3; i++)
            {
                var c = TranDau.ViTriVung(i); var pz = new Vector2(c.x, c.z) / BangTau.NuaBanDo * BanKinhMap;
                vungMap[i] = Nen(Hop(map, "Vung", giua, giua, pz - Vector2.one * rz, pz + Vector2.one * rz), new Color(1, 1, 1, 0.62f), vong);
                vungMap[i].raycastTarget = false; vungMap[i].gameObject.SetActive(false);
            }
            for (int i = -1; i <= 1; i++)   // lưới
            {
                Nen(Hop(map, "Luoi", new Vector2(0.5f + i * 0.25f, 0), new Vector2(0.5f + i * 0.25f, 1), new Vector2(-0.5f, 0), new Vector2(0.5f, 0)), new Color(1, 1, 1, 0.08f)).raycastTarget = false;
                Nen(Hop(map, "Luoi", new Vector2(0, 0.5f + i * 0.25f), new Vector2(1, 0.5f + i * 0.25f), new Vector2(0, -0.5f), new Vector2(0, 0.5f)), new Color(1, 1, 1, 0.08f)).raycastTarget = false;
            }
            if (TheGioi.I != null)
                foreach (var d in TheGioi.I.daos)
                {
                    var c = new Vector2(d.tam.x, d.tam.z) / BangTau.NuaBanDo * BanKinhMap; float r = d.r / BangTau.NuaBanDo * BanKinhMap * 1.1f;
                    Nen(Hop(map, "Dao", giua, giua, c - Vector2.one * r, c + Vector2.one * r), new Color(0.98f, 0.9f, 0.6f, 0.92f), tron).raycastTarget = false;
                }
            nonMap1 = Hop(map, "Non", giua, giua, new Vector2(-0.75f, 0), new Vector2(0.75f, 42)); nonMap1.pivot = new Vector2(0.5f, 0);
            nonMap2 = Hop(map, "Non", giua, giua, new Vector2(-0.75f, 0), new Vector2(0.75f, 42)); nonMap2.pivot = new Vector2(0.5f, 0);
            Nen(nonMap1, new Color(1, 1, 1, 0.42f)).raycastTarget = false; Nen(nonMap2, new Color(1, 1, 1, 0.42f)).raycastTarget = false;
            tauToiMap = Nen(Hop(map, "Toi", giua, giua, new Vector2(-10, -10), new Vector2(10, 10)), Color.white, tamGiac); tauToiMap.raycastTarget = false;

            tHuongDan = Chu(hud, "", 16, Color.white, TextAnchor.MiddleCenter, new Vector2(0.5f, 0.3f), new Vector2(0.5f, 0.3f), new Vector2(-466, -21), new Vector2(466, 21), FontStyle.Bold);
            tHuongDan.gameObject.AddComponent<Shadow>().effectColor = bong;

            // ── nút trên trái: về cảng (bấm 2 lần) · cài đặt
            nutVeCang = Nut(hud, "Về cảng", 16, Do, Color.white, new Vector2(0, 1), new Vector2(0, 1), new Vector2(26, -26 - 52), new Vector2(26 + 162, -26), () =>
            {
                if (Time.unscaledTime < xacNhanVe) { xacNhanVe = 0; Game.I.VeCang(); }
                else { xacNhanVe = Time.unscaledTime + 2.618f; nutVeCang.GetComponentInChildren<Text>().text = "Bấm lần nữa"; }
            });
            nutCaiDatHud = Nut(hud, "Cài đặt", 16, NenKinh, Kem, new Vector2(0, 1), new Vector2(0, 1), new Vector2(26 + 162 + 10, -26 - 52), new Vector2(26 + 162 + 10 + 162, -26), () => MoCaiDat(true));

            // ── bảng điểm (Tab): hai cột Xanh | Đỏ
            bangDiem = Hop(hud, "BangDiem", giua, giua, new Vector2(-466, -288), new Vector2(466, 288));
            Nen(bangDiem, NenKinh, bo);
            ChuTL(bangDiem, "BẢNG ĐIỂM", 26, Vang, TextAnchor.MiddleCenter, 0, 16, 932, 42, FontStyle.Bold);
            tTieuDeXanh = ChuTL(bangDiem, "ĐỘI XANH", 26, ShipNet.MauDoi[0], TextAnchor.MiddleLeft, 42, 68, 404, 42, FontStyle.Bold);
            tTieuDeDo = ChuTL(bangDiem, "ĐỘI ĐỎ", 26, ShipNet.MauDoi[1], TextAnchor.MiddleLeft, 486, 68, 404, 42, FontStyle.Bold);
            for (int i = 0; i < 12; i++)
            {
                int doi = i / 6, j = i % 6;
                var r = TL(bangDiem, "Hang", 42 + doi * 444, 120 + j * 68, 404, 58);
                var nen = Nen(r, TrangMo, bo); nen.raycastTarget = false;
                var ten = ChuTL(r, "", 16, Kem, TextAnchor.UpperLeft, 16, 6, 372, 26, FontStyle.Bold);
                var k = TL(r, "Mau", 16, 38, 372, 8); Nen(k, new Color(0, 0, 0, 0.4f), bo).raycastTarget = false;
                var m = Nen(Hop(k, "To", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero), XanhLa);
                m.sprite = trang; m.type = Image.Type.Filled; m.fillMethod = Image.FillMethod.Horizontal; m.raycastTarget = false;
                hangDiem.Add((r, ten, m, nen));
            }
            bangDiem.gameObject.SetActive(false);
            DungManCho();
        }

        // ═════════════════════════ MÀN CHỜ (đếm ngược / đang kết nối)
        RectTransform manCho; CanvasGroup cgCho;
        // clip Veo: nền màn chờ (một trong 4 cảnh đảo, đổi mỗi trận), nền bảng kết quả (thắng/thua), ô nhỏ khi đội mình chiếm vùng
        NenDong nenCho, nenKQ;
        static readonly string[] ClipCho = { "cho-cat-dua", "cho-vach-da", "cho-san-ho", "cho-da-voi" };
        bool daChieuChiem; readonly int[] chuVungTruoc = { -9, -9, -9 };
        Text tChoTieuDe, tChoSo, tChoCheDo, tChoMucTieu, tChoXanh, tChoDo, tChoMeo;
        int kCho = -9, kChoDoi = -1, meoSo; float hetMeo, nhunSo;
        static readonly string[] MeoChoi =
        {
            "Đạn bay vòng cung 3–6 giây: ngắm ĐÓN ĐẦU theo hướng tàu địch đang chạy.",
            "Đặt tàu CHÉO GÓC với địch: đạn xuyên giáp chạm mạn chéo quá 60° sẽ NẢY.",
            "Pháo mỗi mạn chỉ bắn được ±62° — quay mạn về phía địch trước khi bắn.",
            "Đạn NỔ MẢNH gây cháy, hợp đốt tàu lớn; XUYÊN GIÁP mạnh khi đánh trúng mạn.",
            "Đổi số máy liên tục để đạn địch rơi trượt — đừng chạy thẳng đều.",
            "Đang cháy? Dập lửa đúng lúc: đội sửa chữa nghỉ 68 giây sau mỗi lần.",
            "Đảo che đạn rất tốt: nấp sau đảo rồi trồi ra bắn một loạt mạn.",
        };

        void DungManCho()
        {
            var giua = new Vector2(0.5f, 0.5f);
            manCho = Hop(hud, "ManCho", giua, giua, new Vector2(-377, -233), new Vector2(377, 233));
            Nen(manCho, NenKinh, bo).raycastTarget = false;
            manCho.gameObject.AddComponent<RectMask2D>();
            nenCho = NenDong.PhuKin(manCho, 0.9f);   // trộn tuyến tính làm lớp tối nhạt đi → cần alpha cao để chữ đếm ngược đọc rõ
            cgCho = Nhom(manCho); cgCho.blocksRaycasts = false; cgCho.alpha = 0;
            tChoTieuDe = ChuTL(manCho, "", 16, Phu, TextAnchor.MiddleCenter, 26, 16, 702, 26, FontStyle.Bold);
            tChoSo = ChuTL(manCho, "", 110, Vang, TextAnchor.MiddleCenter, 26, 42, 702, 136, FontStyle.Bold);
            tChoSo.gameObject.AddComponent<Shadow>().effectColor = new Color(0, 0, 0, 0.5f);
            tChoCheDo = ChuTL(manCho, "", 26, Kem, TextAnchor.MiddleCenter, 26, 178, 702, 42, FontStyle.Bold);
            tChoMucTieu = ChuTL(manCho, "", 16, Phu, TextAnchor.MiddleCenter, 26, 220, 702, 26);
            Nen(TL(manCho, "Gach", 377 - 55, 256, 110, 3), Vang).raycastTarget = false;
            tChoXanh = ChuTL(manCho, "", 16, Kem, TextAnchor.UpperRight, 26, 272, 326, 136);
            tChoDo = ChuTL(manCho, "", 16, Kem, TextAnchor.UpperLeft, 754 - 26 - 326, 272, 326, 136);
            ChuTL(manCho, "VS", 26, Vang, TextAnchor.UpperCenter, 377 - 26, 290, 52, 42, FontStyle.Bold);
            tChoMeo = ChuTL(manCho, "", 16, Kem, TextAnchor.MiddleCenter, 26, 466 - 68, 702, 52, FontStyle.Italic);
            manCho.gameObject.SetActive(false);
        }

        /// <summary>10 lần/giây. Hiện khi đang kết nối hoặc đếm ngược; số đếm nhún 1,272 → 1 và kêu tích 3 giây cuối.</summary>
        void CapNhatManCho(TranDau td)
        {
            bool hien = trongTran && (td == null || td.trangThai.Value == 0) && !cgKetQua.gameObject.activeSelf;
            if (hien != (manCho.gameObject.activeSelf && cgCho.interactable))
            {
                if (hien) { Mo(cgCho, true, 0.262f); cgCho.blocksRaycasts = false; } else if (manCho.gameObject.activeSelf) Mo(cgCho, false, 0.424f);
            }
            if (!hien) { kCho = -9; return; }
            int t = td == null ? -1 : Mathf.CeilToInt(td.dongHo.Value);
            if (t != kCho)
            {
                kCho = t;
                bool noi = NetworkManager.Singleton != null && NetworkManager.Singleton.IsConnectedClient;
                tChoTieuDe.text = td == null ? (noi ? "ĐANG VÀO TRẬN" : "ĐANG KẾT NỐI") : "TRẬN BẮT ĐẦU SAU";
                tChoSo.text = td == null ? "···" : t.ToString();
                if (td != null)
                {
                    int cd = td.cheDo.Value;
                    tChoCheDo.text = "Chế độ: " + (cd < TranDau.TenCheDo.Length ? TranDau.TenCheDo[cd] : "?");
                    tChoMucTieu.text = cd == 1 ? "Giữ 3 vùng trên biển để ghi điểm — đội nào đủ điểm trước thắng"
                                               : "Chiếm vòng tròn giữa biển hoặc đánh chìm cả hạm đội địch";
                    nhunSo = Time.unscaledTime;
                    if (t <= 3 && t > 0) AmThanh.PhatGiaoDien("bam", 0.8f);
                }
                else { tChoCheDo.text = ""; tChoMucTieu.text = ""; }
            }
            // danh sách hai đội (chỉ dựng lại khi số tàu đổi)
            int so = ShipNet.TatCa.Count;
            if (so != kChoDoi)
            {
                kChoDoi = so;
                var sx = new System.Text.StringBuilder(); var sd = new System.Text.StringBuilder();
                foreach (var s in ShipNet.TatCa)
                {
                    var sb = s.doi.Value == 0 ? sx : sd;
                    string ten = s.ten.Value.ToString();
                    sb.Append(s == ShipNet.CuaToi ? $"<b><color=#FFD040>{ten}</color></b>" : ten).Append("  <color=#A8BCD0>").Append(s.S != null ? s.S.ten : "").Append("</color>\n");
                }
                tChoXanh.text = $"<b><color=#{ColorUtility.ToHtmlStringRGB(ShipNet.MauDoi[0])}>ĐỘI XANH</color></b>\n{sx}";
                tChoDo.text = $"<b><color=#{ColorUtility.ToHtmlStringRGB(ShipNet.MauDoi[1])}>ĐỘI ĐỎ</color></b>\n{sd}";
            }
            if (Time.unscaledTime > hetMeo) { hetMeo = Time.unscaledTime + 6.854f; tChoMeo.text = "Mẹo: " + MeoChoi[meoSo++ % MeoChoi.Length]; }
        }

        /// <summary>Điện thoại: cần lái trái dưới, cụm nút phải dưới; bảng tàu lên trên trái, bản đồ lên trên phải.</summary>
        void DungCamUng()
        {
            var toi = (RectTransform)hud.Find("Toi");
            toi.anchorMin = toi.anchorMax = new Vector2(0, 1);
            toi.offsetMin = new Vector2(26, -94 - 178); toi.offsetMax = new Vector2(26 + 466, -94);
            var map = (RectTransform)hud.Find("BanDo");
            map.anchorMin = map.anchorMax = new Vector2(1, 1);
            map.offsetMin = new Vector2(-26 - 2 * BanKinhMap, -26 - 168 - 10 - 2 * BanKinhMap); map.offsetMax = new Vector2(-26, -26 - 168 - 10);
            tPhong.rectTransform.anchorMin = tPhong.rectTransform.anchorMax = new Vector2(1, 1);
            tPhong.rectTransform.offsetMin = new Vector2(-466, -26 - 168 - 10 - 2 * BanKinhMap - 32); tPhong.rectTransform.offsetMax = new Vector2(-26, -26 - 168 - 10 - 2 * BanKinhMap - 6);
            // hàng đạn/pháo lên giữa trái cho khỏi đè cần lái
            vungKyNang.gameObject.SetActive(false);

            var nen = Hop(hud, "CanLai", Vector2.zero, Vector2.zero, new Vector2(68, 68), new Vector2(68 + 288, 68 + 288));
            Nen(nen, new Color(1, 1, 1, 0.16f), tron);
            var num = Hop(nen, "Num", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.one * -55, Vector2.one * 55);
            Nen(num, new Color(1, 1, 1, 0.62f), tron).raycastTarget = false;
            ChuDay(nen, "↑ máy\n← lái →\n↓ máy", 16, new Color(1, 1, 1, 0.7f), TextAnchor.MiddleCenter, FontStyle.Bold);
            canLai = nen.gameObject.AddComponent<CanDieuKhien>(); canLai.num = num;

            nutBan = NutTron("BẮN", new Vector2(-178, 178), 220, new Color(0.95f, 0.36f, 0.24f, 0.86f), 42);
            nutNhom = NutTron("NHÒM", new Vector2(-420, 110), 130, new Color(0.15f, 0.45f, 0.75f, 0.8f), 16);
            nutMan = NutTron("ĐỔI MẠN", new Vector2(-420, 300), 130, new Color(0.15f, 0.45f, 0.75f, 0.8f), 16);
            nutDan = NutTron("ĐẠN", new Vector2(-178, 420), 130, new Color(0.85f, 0.6f, 0.15f, 0.85f), 16);
            nutLua = NutTron("DẬP LỬA", new Vector2(-620, 110), 110, new Color(0.3f, 0.6f, 0.9f, 0.8f), 10);
        }

        NutGiu NutTron(string ten, Vector2 tam, float co, Color mau, int coChu)
        {
            var r = Hop(hud, "Nut_" + ten, new Vector2(1, 0), new Vector2(1, 0), tam - Vector2.one * co / 2, tam + Vector2.one * co / 2);
            Nen(r, mau, tron);
            ChuDay(r, ten, coChu, Color.white, TextAnchor.MiddleCenter, FontStyle.Bold).gameObject.AddComponent<Outline>().effectColor = new Color(0, 0, 0, 0.5f);
            return r.gameObject.AddComponent<NutGiu>();
        }

        // ═════════════════════════ KẾT QUẢ
        Text tKetQua, tKetQuaChiTiet, tKetQuaXp, tMvp;
        readonly Text[] theNhan = new Text[6], theSo = new Text[6];
        readonly RectTransform[] theKQ = new RectTransform[6];
        int xpDich; float xpBatDau;

        /// <summary>Màn kết thúc: tiêu đề + lý do, 6 thẻ thông số (lấy từ chuỗi chi tiết thưởng của phiên lối chơi:
        /// "Sát thương 12.345 · Hạ 2 · Hỗ trợ 1 · …"), KN đếm dần, 3 thuyền trưởng điểm cao nhất.</summary>
        void DungKetQua()
        {
            var phu = Hop(canvas.transform, "KetQua", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero);
            Nen(phu, new Color(0.01f, 0.03f, 0.06f, 0.5f)).raycastTarget = true;
            nenKQ = NenDong.PhuKin(phu, 0.618f);
            cgKetQua = Nhom(phu);
            var vua = Hop(phu, "Vua", Vector2.zero, Vector2.one, new Vector2(26, 26), new Vector2(-26, -26));
            var k = KhungVua(vua, new Vector2(932, 618));
            k.anchorMin = k.anchorMax = new Vector2(0.5f, 0.5f); k.pivot = new Vector2(0.5f, 0.5f); k.anchoredPosition = Vector2.zero;
            Nen(k, NenKinh, bo);
            tKetQua = ChuTL(k, "", 68, Vang, TextAnchor.MiddleCenter, 26, 26, 880, 94, FontStyle.Bold);
            tKetQua.gameObject.AddComponent<Shadow>().effectColor = new Color(0, 0, 0, 0.5f);
            tKetQuaChiTiet = ChuTL(k, "", 26, Kem, TextAnchor.MiddleCenter, 26, 120, 880, 42);
            Nen(TL(k, "Gach", 466 - 55, 172, 110, 3), Vang);
            float w = (932 - 2 * 42 - 5 * 16) / 6f;
            for (int i = 0; i < 6; i++)
            {
                theKQ[i] = TL(k, "The", 42 + i * (w + 16), 194, w, 110);
                Nen(theKQ[i], NenNhat, bo);
                theSo[i] = ChuTL(theKQ[i], "", 42, Kem, TextAnchor.MiddleCenter, 6, 10, w - 12, 58, FontStyle.Bold);
                theNhan[i] = ChuTL(theKQ[i], "", 16, Phu, TextAnchor.UpperCenter, 6, 68, w - 12, 36);
            }
            tKetQuaXp = ChuTL(k, "", 42, Cam, TextAnchor.MiddleCenter, 26, 320, 880, 68, FontStyle.Bold);
            tMvp = ChuTL(k, "", 16, Kem, TextAnchor.MiddleCenter, 26, 396, 880, 68);
            NutTL(k, "Về cảng nâng cấp", 26, Cam, Color.white, 42, 618 - 42 - 68, 404, 68, () => Game.I.VeCang());
            NutTL(k, "Ở lại trận sau", 26, XanhNut, Color.white, 932 - 42 - 404, 618 - 42 - 68, 404, 68, () => Mo(cgKetQua, false, 0.262f, null, true));
            cgKetQua.alpha = 0;
            phu.gameObject.SetActive(false);
        }

        void DatThe(int i, string nhan, string so)
        {
            theKQ[i].gameObject.SetActive(true);
            theNhan[i].text = nhan; theSo[i].text = so;
        }

        /// <summary>TranDau.KhiCoChiTietThuong: "Nhãn giá trị · Nhãn giá trị · …" → thẻ (giá trị là từ cuối).</summary>
        void CoChiTietThuong(string ct)
        {
            if (string.IsNullOrEmpty(ct)) return;
            var phan = ct.Split(new[] { " · " }, System.StringSplitOptions.RemoveEmptyEntries);
            int n = 0;
            foreach (var x in phan)
            {
                if (n >= 6) break;
                var y = x.Trim(); int cach = y.LastIndexOf(' ');
                if (cach <= 0) continue;
                DatThe(n++, y.Substring(0, cach), y.Substring(cach + 1));
            }
            for (int i = n; i < 6; i++) theKQ[i].gameObject.SetActive(false);
        }

        // ═════════════════════════ sự kiện từ mạng
        public void TinChim(string ai, string nanNhan, byte doiAi)
        {
            if (khungTin == null) return;
            string mau = doiAi < 2 ? ColorUtility.ToHtmlStringRGB(ShipNet.MauDoi[doiAi]) : "FFD040";
            var t = Chu(khungTin, $"<color=#{mau}>{ai}</color>  →  {nanNhan}", 16, Color.white, TextAnchor.UpperRight, new Vector2(0, 1), new Vector2(1, 1), new Vector2(0, -26), Vector2.zero, FontStyle.Bold);
            t.gameObject.AddComponent<Shadow>().effectColor = new Color(0, 0, 0, 0.7f);
            tinChim.Insert(0, (t, Time.time + 10));
            var toi = ShipNet.CuaToi;
            if (toi != null)
            {
                string ten = toi.ten.Value.ToString();
                if (ai == ten && nanNhan != ten)
                {
                    chuoiHa = Time.time - lanHaCuoi < 16 ? chuoiHa + 1 : 1; lanHaCuoi = Time.time;
                    HienHa(chuoiHa > 1 ? $"HẠ LIÊN TIẾP ×{chuoiHa}  ·  {nanNhan}" : $"ĐÃ HẠ  ·  {nanNhan}", new Color(0.45f, 0.08f, 0.06f, 0.9f));
                    AmThanh.PhatGiaoDien("ha", 0.8f);
                    NhacNen.TangCuongDo(0.618f);
                }
                else if (nanNhan == ten) HienHa("TÀU BẠN ĐÃ CHÌM", new Color(0.12f, 0.16f, 0.22f, 0.92f));
            }
        }

        int chuoiHa; float lanHaCuoi = -99;

        void HienHa(string s, Color nen)
        {
            tHa.text = s; khungHa.GetComponent<Image>().color = nen;
            Mo(cgHa, true, 0.262f, null, true); hetHa = Time.time + 2.618f;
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
            tBang.text = s;
            tBang.color = dmg > 0 ? Vang : new Color(0.8f, 0.85f, 0.9f);
            hetBang = Time.time + 1.6f;
            // dấu trúng ở tâm ngắm
            tHit = Time.unscaledTime;
            mauHit = dmg <= 0 ? new Color(0.8f, 0.85f, 0.9f) : k == KieuTrung.Xuyen ? Vang : Color.white;
            if (dmg > 0) { AmThanh.PhatGiaoDien("trungdich", 0.6f); NhacNen.TangCuongDo(0.262f); }
        }

        public void ThongBao(string s) { tThongBao.text = s; hetThongBao = Time.time + 4.2f; if (!trongTran) TrangThai(s); }

        public void KetQua(bool thang, string lyDo, int satThuong, int ha, int xp)
        {
            tKetQua.text = thang ? "CHIẾN THẮNG!" : "THẤT BẠI";
            nenKQ.DoiClip(NenDong.Clip(thang ? "thang" : "thua"), false);
            tKetQua.color = thang ? Vang : Phu;
            tKetQuaChiTiet.text = lyDo;
            // thẻ tạm (chi tiết đầy đủ đến ngay sau qua TranDau.KhiCoChiTietThuong)
            DatThe(0, "Sát thương", satThuong.ToString("N0")); DatThe(1, "Hạ tàu", ha.ToString());
            for (int i = 2; i < 6; i++) theKQ[i].gameObject.SetActive(false);
            // 3 thuyền trưởng điểm cao nhất
            ShipNet a = null, b = null, c = null;
            foreach (var s in ShipNet.TatCa)
            {
                if (s == null) continue;
                int d = s.diemTran.Value;
                if (a == null || d > a.diemTran.Value) { c = b; b = a; a = s; }
                else if (b == null || d > b.diemTran.Value) { c = b; b = s; }
                else if (c == null || d > c.diemTran.Value) c = s;
            }
            var sb = new System.Text.StringBuilder("<color=#A8BCD0>XUẤT SẮC NHẤT</color>\n");
            int hang = 1;
            foreach (var s in new[] { a, b, c })
            {
                if (s == null) continue;
                string mau = ColorUtility.ToHtmlStringRGB(ShipNet.MauDoi[Mathf.Min(s.doi.Value, (byte)1)]);
                sb.Append(hang++).Append(". <b><color=#").Append(mau).Append('>').Append(s.ten.Value.ToString()).Append("</color></b> ").Append(s.diemTran.Value.ToString("N0")).Append(" điểm    ");
            }
            tMvp.text = sb.ToString();
            xpDich = xp; xpBatDau = Time.unscaledTime + 0.424f; tKetQuaXp.text = "+0 kinh nghiệm";
            Mo(cgKetQua, true, 0.424f, null, true);
            cgKetQua.transform.SetAsLastSibling(); cgMan.transform.SetAsLastSibling();
            AmThanh.PhatGiaoDien(thang ? "ha" : "luot", 0.8f);
            DieuKhien.KhoaChuot(false);
        }

        public static bool ChuotTrenUI() => EventSystem.current != null && EventSystem.current.IsPointerOverGameObject();
        /// <summary>(móc nối phiên 2) Bảng Cài đặt / Kết quả đang mở → DieuKhien ngừng đọc thao tác lái/bắn.</summary>
        public bool DangMoBangPhu => (cgCaiDat != null && cgCaiDat.gameObject.activeSelf) || (cgKetQua != null && cgKetQua.gameObject.activeSelf);

        /// <summary>Đang mở bảng phủ màn hình (cài đặt / kết quả) → điều khiển tàu nên bỏ qua vuốt/chạm (DieuKhien đọc).</summary>
        public static bool ChanNhapLieu => I != null && ((I.cgCaiDat != null && I.cgCaiDat.gameObject.activeSelf) || (I.cgKetQua != null && I.cgKetQua.gameObject.activeSelf));

        float xacNhanThoat;
        /// <summary>Esc (PC) / nút Back (Android — Input System báo là phím Escape):
        /// đóng cài đặt → đóng bảng kết quả → điện thoại trong trận: mở tạm dừng/cài đặt → ở cảng: bấm 2 lần để thoát.</summary>
        void XuLyQuayLai()
        {
            var kb = Keyboard.current;
            if (kb == null || !kb.escapeKey.wasPressedThisFrame) return;
            if (cgCaiDat != null && cgCaiDat.gameObject.activeSelf) { if (cgCaiDat.interactable) MoCaiDat(false); return; }
            if (cgKetQua != null && cgKetQua.gameObject.activeSelf) { if (cgKetQua.interactable) Mo(cgKetQua, false, 0.262f, null, true); return; }
            if (!Game.LaDienThoai) return;   // PC trong trận: Esc thả/khóa chuột (DieuKhien)
            if (trongTran) { MoCaiDat(true); return; }
            if (Time.unscaledTime < xacNhanThoat) { Application.Quit(); return; }
            xacNhanThoat = Time.unscaledTime + 2.618f;
            TrangThai("Bấm Quay lại lần nữa để thoát game");
        }

        /// <summary>Điện thoại bị chuyển ra ngoài / tắt màn: tắt tiếng, trong trận thì mở bảng tạm dừng (trận mạng vẫn chạy).</summary>
        void OnApplicationPause(bool dung)
        {
            if (!Game.LaDienThoai || !daDung) return;
            AudioListener.pause = dung;
            if (dung && trongTran && !cgCaiDat.gameObject.activeSelf) MoCaiDat(true);
        }

        void OnApplicationFocus(bool co) { if (Game.LaDienThoai && daDung) AudioListener.pause = !co; }

        /// <summary>Tai thỏ / viền cong: menu + HUD nằm trong Screen.safeArea (cập nhật khi xoay màn hoặc đổi độ phân giải).</summary>
        void CapNhatVungAnToan()
        {
            if (vungAnToan == null) return;
            var sa = Screen.safeArea; var co = new Vector2Int(Screen.width, Screen.height);
            if (sa == vungCu && co == coManCu) return;
            vungCu = sa; coManCu = co;
            if (co.x <= 0 || co.y <= 0) return;
            vungAnToan.anchorMin = new Vector2(sa.xMin / co.x, sa.yMin / co.y);
            vungAnToan.anchorMax = new Vector2(sa.xMax / co.x, sa.yMax / co.y);
            vungAnToan.offsetMin = vungAnToan.offsetMax = Vector2.zero;
        }

        void OnDestroy() { TranDau.KhiCoChiTietThuong -= CoChiTietThuong; CongHud.KhiBiBan -= ThemChiBao; }

        void ThemChiBao(Vector3 tu)
        {
            int cu = 0;
            for (int i = 1; i < 4; i++) if (chiBaoT[i] < chiBaoT[cu]) cu = i;
            chiBaoT[cu] = Time.time; chiBaoTu[cu] = tu;
        }

        // ═════════════════════════ cập nhật mỗi khung hình
        void Update()
        {
            ChayHieu();
            CoKhung();
            if (cgMenu != null && cgMenu.gameObject.activeSelf && tauMau != null) tauMau.rotation = Quaternion.Euler(0, Time.unscaledTime * 16, 0);
            if (tauXem != null) tauXem.transform.rotation = Quaternion.Euler(0, Time.time * 6.8f, 0);
            CapNhatVungAnToan();
            XuLyQuayLai();
            if (manCho != null && manCho.gameObject.activeSelf)
            {
                float kNhun = Mathf.Clamp01((Time.unscaledTime - nhunSo) / 0.262f);
                tChoSo.rectTransform.localScale = Vector3.one * (1 + 0.272f * (1 - kNhun) * (1 - kNhun));
            }
            if (cgKetQua != null && cgKetQua.gameObject.activeSelf && xpBatDau > 0)
            {
                float k = Mathf.Clamp01((Time.unscaledTime - xpBatDau) / 1.618f);
                tKetQuaXp.text = $"+{Mathf.RoundToInt(xpDich * (1 - (1 - k) * (1 - k))):N0} kinh nghiệm";
                if (k >= 1) xpBatDau = 0;
            }
            if (hud == null || !cgHud.gameObject.activeSelf) return;

            var dk = DieuKhien.I; var toi = ShipNet.CuaToi; var td = TranDau.I;
            var cam = dk != null ? dk.cam : Camera.main;
            float yawCam = cam != null ? cam.transform.eulerAngles.y : 0;
            bool moChuot = Cursor.lockState != CursorLockMode.Locked || DieuKhien.CamUng;
            nutVeCang.gameObject.SetActive(moChuot);
            nutCaiDatHud.gameObject.SetActive(moChuot);
            if (xacNhanVe > 0 && Time.unscaledTime > xacNhanVe) { xacNhanVe = 0; nutVeCang.GetComponentInChildren<Text>().text = "Về cảng"; }
            tBang.enabled = Time.time < hetBang;
            tThongBao.enabled = Time.time < hetThongBao;
            if (hetHa > 0 && Time.time > hetHa) { hetHa = 0; Mo(cgHa, false, 0.424f); }
            for (int i = tinChim.Count - 1; i >= 0; i--)
            {
                if (tinChim[i].t == null || Time.time > tinChim[i].het || i > 5) { if (tinChim[i].t) Destroy(tinChim[i].t.gameObject); tinChim.RemoveAt(i); continue; }
                ((RectTransform)tinChim[i].t.transform).anchoredPosition = new Vector2(0, -13 - i * 28);
            }

            // dấu trúng: phóng ra + mờ dần 262 ms
            float kh = (Time.unscaledTime - tHit) / 0.262f;
            if (kh < 1)
            {
                if (!hitMarker.gameObject.activeSelf) hitMarker.gameObject.SetActive(true);
                hitMarker.localScale = Vector3.one * (0.8f + 0.4f * kh);
                var m = mauHit; m.a = 1 - kh * kh;
                foreach (var g in vachHit) g.color = m;
            }
            else if (hitMarker.gameObject.activeSelf) hitMarker.gameObject.SetActive(false);

            CapNhatLaBan(yawCam, toi);
            CapNhatBanDo(toi, yawCam);
            CapNhatChiBao(toi, yawCam);
            CapNhatCanhBao(cam);
            CapNhatKyNang();
            huongDan?.CapNhat();
            bool xemBang = dk != null && dk.xemBang;
            if (bangDiem.gameObject.activeSelf != xemBang) bangDiem.gameObject.SetActive(xemBang);

            // chữ HUD chỉ cập nhật 10 lần/giây và chỉ dựng chuỗi khi giá trị đổi
            if (Time.unscaledTime < nhipHud) return;
            nhipHud = Time.unscaledTime + 0.1f;
            int fps = Mathf.RoundToInt(Game.FPS);
            if (fps != kFps) { kFps = fps; tPhong.text = $"{diaChiPhong}   ·   {fps} FPS"; }

            CapNhatManCho(td);
            CapNhatVungMap(td);
            int song0 = 0, song1 = 0;
            foreach (var s in ShipNet.TatCa) if (!s.chim.Value) { if (s.doi.Value == 0) song0++; else song1++; }
            if (song0 * 100 + song1 != kSoTau) { kSoTau = song0 * 100 + song1; tXanh.text = $"XANH  {song0}"; tDo.text = $"{song1}  ĐỎ"; }
            int giuaMoi = 0;
            if (td != null)
            {
                int t = Mathf.CeilToInt(td.dongHo.Value);
                if (t != kDongHo) { kDongHo = t; tDongHo.text = $"{t / 60}:{t % 60:00}"; }
                float c = td.chiem.Value / 100f;
                thanhChiemXanh.fillAmount = Mathf.Max(0, c); thanhChiemDo.fillAmount = Mathf.Max(0, -c);
                if (!daChieuChiem && toi != null && td.cheDo.Value != 1 && td.trangThai.Value == 1 && (toi.doi.Value == 0 ? c : -c) >= 0.618f)
                {   // vòng chiếm chính: đội mình giữ được 61,8 % → chiếu cảnh chiếm vùng một lần mỗi trận
                    daChieuChiem = true;
                    VideoNho.Chay(canvas.transform, "chiem-vung", "ĐỘI MÌNH ĐANG CHIẾM VÙNG!");
                }
                byte tt = td.trangThai.Value;
                giuaMoi = tt == 0 ? 1000 + t : tt == 2 ? 2000 + (toi != null && td.doiThang.Value == toi.doi.Value ? 1 : td.doiThang.Value >= 0 && toi != null ? 2 : 3) : toi != null && toi.chim.Value ? 3000 : 0;
                if (giuaMoi != kGiua)
                {
                    kGiua = giuaMoi;
                    tGiua.text = tt == 0 ? ""   // màn chờ lo phần đếm ngược
                        : tt == 2 ? (giuaMoi == 2001 ? "CHIẾN THẮNG!" : giuaMoi == 2002 ? "THUA RỒI" : "HẾT TRẬN")
                        : giuaMoi == 3000 ? $"Tàu bạn đã chìm\n<size=26>Đang xem đồng đội · {(DieuKhien.CamUng ? "chạm" : "bấm chuột")} để đổi</size>" : "";
                }
            }
            else if (kGiua != -2) { tGiua.text = ""; kGiua = -2; }

            if (xemBang) CapNhatBangDiem(toi);

            if (toi == null || dk == null || toi.S == null)
            {
                if (kTau != 0) { kTau = 0; tNgam.text = ""; tTau.text = ""; tLop.text = ""; tMauSo.text = ""; tTocDo.text = ""; tLua.text = ""; thanhMau.fillAmount = 0; kMau = kTocDo = kLua = kDan = kGa = -9; kNgam = int.MinValue; }
                foreach (var c in chamPhao) c.gameObject.SetActive(false);
                tHuongDan.text = "";
                return;
            }
            var S = toi.S;
            if (kTau != 1) { kTau = 1; tTau.text = toi.ten.Value.ToString(); tLop.text = S.ten; }

            int kc = Mathf.RoundToInt(dk.khoangCachNgam / 10) * 10;
            bool ngoaiTam = dk.khoangCachNgam > S.tamBan;
            int kn = ngoaiTam ? -kc - 1 : kc * 100 + Mathf.RoundToInt(dk.thoiGianBay * 10);
            if (kn != kNgam)
            {
                kNgam = kn;
                tNgam.text = ngoaiTam ? $"<color=#FF8070>{kc:N0} m · ngoài tầm {S.tamBan:N0}</color>" : $"{kc:N0} m · bay {dk.thoiGianBay:F1} s";
            }
            float tl = toi.TiLeMau;
            thanhMau.fillAmount = tl;
            thanhMau.color = Color.Lerp(Do, XanhLa, tl * 1.3f - 0.15f);
            int hp = Mathf.CeilToInt(toi.hp.Value);
            if (hp != kMau) { kMau = hp; tMauSo.text = $"{hp:N0} / {S.hp:N0}"; }
            int ga = Mathf.Clamp(toi.gaNV.Value, -1, 4) + 1;
            if (ga != kGa)
            {
                kGa = ga;
                for (int i = 0; i < 6; i++) { bool on = i == ga; oGa[i].color = on ? Vang : TrangMo; chuGa[i].color = on ? new Color(0.1f, 0.15f, 0.2f) : Kem; }
            }
            int tdo = Mathf.RoundToInt(Mathf.Abs(toi.tocDoNV.Value) * 1.94f);
            if (tdo != kTocDo) { kTocDo = tdo; tTocDo.text = $"{tdo} <size={CoChu(16)}>hải lý</size>"; }
            double conLai = toi.mocSuaChua.Value - (NetworkManager.Singleton != null ? NetworkManager.Singleton.ServerTime.Time : 0);
            int cl = conLai > 0 ? (int)System.Math.Ceiling(conLai) : 0;
            int kl = (toi.chay.Value ? 1000 : 0) + cl;
            if (kl != kLua)
            {
                kLua = kl;
                string dap = DieuKhien.CamUng ? "bấm DẬP LỬA" : "bấm E dập lửa";
                tLua.text = toi.chay.Value ? (cl > 0 ? $"<color=#FF7050>ĐANG CHÁY</color> · dập lửa sau {cl} s" : $"<color=#FF7050>ĐANG CHÁY</color> · {dap}") : cl > 0 ? $"Đội sửa chữa nghỉ {cl} s" : "";
            }
            if (dk.dan != kDan)
            {
                kDan = dk.dan;
                for (int i = 0; i < 2; i++) { bool on = i == dk.dan; chipDan[i].color = on ? Vang : NenNhat; chuDan[i].color = on ? new Color(0.1f, 0.15f, 0.2f) : Kem; }
            }

            while (chamPhao.Count < toi.thaps.Count)
            {
                var nen = Nen(Hop(hangPhao, "Phao", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.one * -16, Vector2.one * 16), new Color(0, 0, 0, 0.42f), tron);
                var img = Nen(Hop(nen.rectTransform, "To", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero), Color.white, tron);
                img.type = Image.Type.Filled; img.fillMethod = Image.FillMethod.Radial360; img.raycastTarget = false; nen.raycastTarget = false;
                chamPhao.Add(img);
            }
            for (int i = 0; i < chamPhao.Count; i++)
            {
                var c = chamPhao[i];
                var cha = c.transform.parent.gameObject;
                bool co = i < toi.thaps.Count;
                if (cha.activeSelf != co) cha.SetActive(co);
                if (!co) continue;
                var th = toi.thaps[i];
                ((RectTransform)cha.transform).anchoredPosition = new Vector2((i - (toi.thaps.Count - 1) * 0.5f) * 42, 0);
                c.fillAmount = 1 - th.nap / S.napDan;
                c.color = !th.trongCung ? Xam : th.nap > 0 ? Cam : th.lech < 2 ? XanhLa : Color.white;
            }
            tHuongDan.text = Cursor.lockState != CursorLockMode.Locked && !DieuKhien.CamUng && !cgCaiDat.gameObject.activeSelf && !cgKetQua.gameObject.activeSelf ? "Bấm vào màn hình để điều khiển tàu" : "";
        }

        void CapNhatLaBan(float yaw, ShipNet toi)
        {
            const float pxDo = 686f / 120f;   // ±60° trên 686 px
            foreach (var (r, g) in vachLaBan)
            {
                float x = Mathf.DeltaAngle(yaw, g) * pxDo;
                r.anchoredPosition = new Vector2(x, r.anchoredPosition.y);
            }
            int n = 0;
            if (toi != null)
            {
                var vt = toi.transform.position;
                dauMui.anchoredPosition = new Vector2(Mathf.Clamp(Mathf.DeltaAngle(yaw, toi.transform.eulerAngles.y) * pxDo, -330, 330), dauMui.anchoredPosition.y);
                foreach (var s in ShipNet.TatCa)
                {
                    if (n >= dauDich.Length) break;
                    if (s == null || s == toi || s.chim.Value || s.doi.Value == toi.doi.Value) continue;
                    var d = s.transform.position - vt;
                    if (d.sqrMagnitude > 2618f * 2618f) continue;
                    float x = Mathf.DeltaAngle(yaw, Mathf.Atan2(d.x, d.z) * Mathf.Rad2Deg) * pxDo;
                    if (Mathf.Abs(x) > 336) continue;
                    var r = dauDich[n++];
                    if (!r.gameObject.activeSelf) r.gameObject.SetActive(true);
                    r.anchoredPosition = new Vector2(x, r.anchoredPosition.y);
                }
            }
            if (dauMui.gameObject.activeSelf != (toi != null)) dauMui.gameObject.SetActive(toi != null);
            for (int i = n; i < dauDich.Length; i++) if (dauDich[i].gameObject.activeSelf) dauDich[i].gameObject.SetActive(false);
            // dấu vàng: hướng về vòng chiếm giữa biển
            if (toi != null)
            {
                var p = toi.transform.position;
                float hv = Mathf.Atan2(-p.x, -p.z) * Mathf.Rad2Deg;
                float x = Mathf.Clamp(Mathf.DeltaAngle(yaw, hv) * pxDo, -330, 330);
                dauVong.anchoredPosition = new Vector2(x, dauVong.anchoredPosition.y);
            }
        }

        int kVung = -9;
        void CapNhatVungMap(TranDau td)
        {
            int cd = td != null ? td.cheDo.Value : 0;
            int k = cd == 1 ? 100 + (td.ChuVung(0) + 1) * 9 + (td.ChuVung(1) + 1) * 3 + (td.ChuVung(2) + 1) : 0;
            if (k == kVung) return;
            kVung = k;
            vongChinhMap.gameObject.SetActive(cd != 1);
            for (int i = 0; i < 3; i++)
            {
                vungMap[i].gameObject.SetActive(cd == 1);
                if (cd != 1) continue;
                int chu = td.ChuVung(i);
                vungMap[i].color = chu >= 0 ? ShipNet.MauDoi[chu] : new Color(1, 1, 1, 0.62f);
                var cua = ShipNet.CuaToi;
                if (chu >= 0 && chuVungTruoc[i] != -9 && chu != chuVungTruoc[i] && cua != null && chu == cua.doi.Value)
                    VideoNho.Chay(canvas.transform, "chiem-vung", "ĐÃ CHIẾM VÙNG " + (char)('A' + i) + "!");
                chuVungTruoc[i] = chu;
            }
        }

        void CapNhatBanDo(ShipNet toi, float yawCam)
        {
            var ds = ShipNet.TatCa;
            while (chamMap.Count < ds.Count)
            {
                var img = Nen(Hop(nenMap.transform, "Cham", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), Vector2.one * -6, Vector2.one * 6), Color.white, tamGiac);
                img.raycastTarget = false;
                chamMap.Add(img);
            }
            for (int i = 0; i < chamMap.Count; i++)
            {
                var c = chamMap[i];
                bool co = i < ds.Count && ds[i] != toi;
                if (c.gameObject.activeSelf != co) c.gameObject.SetActive(co);
                if (!co) continue;
                var s = ds[i];
                var p = s.transform.position;
                c.rectTransform.anchoredPosition = new Vector2(p.x, p.z) / BangTau.NuaBanDo * BanKinhMap;
                bool chim = s.chim.Value;
                c.sprite = chim ? tron : tamGiac;
                c.rectTransform.localRotation = chim ? Quaternion.identity : Quaternion.Euler(0, 0, -s.transform.eulerAngles.y);
                c.color = chim ? new Color(0.3f, 0.3f, 0.3f, 0.6f) : ShipNet.MauDoi[s.doi.Value];
            }
            bool coToi = toi != null;
            if (tauToiMap.gameObject.activeSelf != coToi) { tauToiMap.gameObject.SetActive(coToi); nonMap1.gameObject.SetActive(coToi); nonMap2.gameObject.SetActive(coToi); }
            if (!coToi) return;
            var vt = toi.transform.position;
            var pm = new Vector2(vt.x, vt.z) / BangTau.NuaBanDo * BanKinhMap;
            tauToiMap.rectTransform.anchoredPosition = pm;
            tauToiMap.rectTransform.localRotation = Quaternion.Euler(0, 0, -toi.transform.eulerAngles.y);
            nonMap1.anchoredPosition = pm; nonMap2.anchoredPosition = pm;
            nonMap1.localRotation = Quaternion.Euler(0, 0, -(yawCam - 26)); nonMap2.localRotation = Quaternion.Euler(0, 0, -(yawCam + 26));
        }

        void CapNhatChiBao(ShipNet toi, float yawCam)
        {
            // tự ước lượng hướng bị bắn khi máu tụt (không cần sự kiện từ phiên lối chơi): tàu địch đang ngắm gần mình nhất
            if (toi != toiTruoc) { toiTruoc = toi; hpTruoc = toi != null ? toi.hp.Value : -1; }
            if (toi != null && toi.S != null)
            {
                float hp = toi.hp.Value;
                if (hpTruoc >= 0 && hpTruoc - hp > toi.S.hp * 0.004f && Time.time - lanBaoCuoi > 0.262f)
                {
                    ShipNet ai = null; float tot = float.MaxValue;
                    var p = toi.transform.position;
                    foreach (var s in ShipNet.TatCa)
                    {
                        if (s == toi || s.chim.Value || s.doi.Value == toi.doi.Value) continue;
                        float d = (s.ngam.Value - p).sqrMagnitude;
                        if (d < tot) { tot = d; ai = s; }
                    }
                    if (ai != null) { ThemChiBao(ai.transform.position); lanBaoCuoi = Time.time; }
                    NhacNen.TangCuongDo(0.382f);
                }
                hpTruoc = hp;
            }
            for (int i = 0; i < 4; i++)
            {
                float k = (Time.time - chiBaoT[i]) / 1.618f;
                var img = chiBao[i];
                if (k >= 1 || toi == null) { if (img.color.a > 0) img.color = new Color(1, 0.25f, 0.2f, 0); continue; }
                var d = chiBaoTu[i] - toi.transform.position;
                float huong = Mathf.Atan2(d.x, d.z) * Mathf.Rad2Deg;
                img.rectTransform.parent.localRotation = Quaternion.Euler(0, 0, -Mathf.DeltaAngle(yawCam, huong));
                img.color = new Color(1, 0.25f, 0.2f, 0.86f * (1 - k * k));
            }
        }

        void CapNhatCanhBao(Camera cam)
        {
            var ds = CongHud.CanhBaos;
            for (int i = ds.Count - 1; i >= 0; i--) if (Time.time > ds[i].het) ds.RemoveAt(i);
            var cb = nenCanhBao.gameObject;
            if (ds.Count == 0) { if (cb.activeSelf) cb.SetActive(false); }
            else
            {
                var moi = ds[ds.Count - 1];
                if (!cb.activeSelf) cb.SetActive(true);
                if (!ReferenceEquals(tCanhBao.text, moi.tin)) tCanhBao.text = moi.tin;
                nenCanhBao.color = moi.mucDo >= 3 ? new Color(0.7f, 0.1f, 0.08f, 0.9f) : moi.mucDo == 2 ? new Color(0.75f, 0.36f, 0.05f, 0.9f) : new Color(0.55f, 0.45f, 0.08f, 0.88f);
            }
            // mũi tên chỉ vị trí sinh vật ở mép màn hình
            int n = 0;
            var hr = hud.rect;
            for (int i = 0; i < ds.Count && n < 3 && cam != null; i++)
            {
                if (!ds[i].coViTri) continue;
                var sp = cam.WorldToScreenPoint(ds[i].viTri);
                bool sau = sp.z < 0;
                var lp = new Vector2((sp.x / Screen.width - 0.5f) * hr.width, (sp.y / Screen.height - 0.5f) * hr.height);
                if (sau) lp = -lp;
                float bx = hr.width * 0.5f - 68, by = hr.height * 0.5f - 110;
                bool trong = !sau && Mathf.Abs(lp.x) < bx && Mathf.Abs(lp.y) < by;
                if (!trong)
                {
                    float k = Mathf.Min(bx / Mathf.Max(Mathf.Abs(lp.x), 0.01f), by / Mathf.Max(Mathf.Abs(lp.y), 0.01f));
                    lp *= k;
                }
                var mt = muiTen[n];
                if (!mt.gameObject.activeSelf) { mt.gameObject.SetActive(true); chuMuiTen[n].gameObject.SetActive(true); }
                mt.anchoredPosition = lp;
                mt.localRotation = trong ? Quaternion.Euler(0, 0, 180) : Quaternion.Euler(0, 0, Mathf.Atan2(-lp.x, lp.y) * Mathf.Rad2Deg);
                int kc = cam != null ? Mathf.RoundToInt(Vector3.Distance(cam.transform.position, ds[i].viTri) / 10) * 10 : 0;
                chuMuiTen[n].rectTransform.anchoredPosition = lp - lp.normalized * 42;
                chuMuiTen[n].text = kc + " m";
                n++;
            }
            for (int i = n; i < 3; i++) if (muiTen[i].gameObject.activeSelf) { muiTen[i].gameObject.SetActive(false); chuMuiTen[i].gameObject.SetActive(false); }
        }

        void CapNhatKyNang()
        {
            if (phienKyNang != CongHud.PhienBanKyNang)
            {
                phienKyNang = CongHud.PhienBanKyNang;
                foreach (var o in oKyNang) if (o.nen != null) Destroy(o.nen.gameObject);
                oKyNang.Clear();
                var ds = CongHud.KyNangs;
                Vector2[] viTriDt = { new(-300, 470), new(-420, 470), new(-540, 470), new(-660, 470) };   // một hàng, cách 120 ≈ nút 100 + khe 16 (φ)
                for (int i = 0; i < ds.Count; i++)
                {
                    var k = ds[i];
                    RectTransform r;
                    if (DieuKhien.CamUng) r = Hop(hud, "KyNang", new Vector2(1, 0), new Vector2(1, 0), viTriDt[i] - Vector2.one * 50, viTriDt[i] + Vector2.one * 50);
                    else
                    {
                        float x = (i - (ds.Count - 1) * 0.5f) * 84;
                        r = Hop(vungKyNang, "KyNang", new Vector2(0.5f, 0.5f), new Vector2(0.5f, 0.5f), new Vector2(x - 34, -34), new Vector2(x + 34, 34));
                    }
                    var nen = Nen(r, new Color(k.mau.r, k.mau.g, k.mau.b, 0.86f), DieuKhien.CamUng ? tron : bo);
                    var vien = Nen(Hop(r, "Vien", Vector2.zero, Vector2.one, new Vector2(-4, -4), new Vector2(4, 4)), Vang, DieuKhien.CamUng ? vong : bo);
                    vien.raycastTarget = false; vien.transform.SetAsFirstSibling();
                    var hoi = Nen(Hop(r, "Hoi", Vector2.zero, Vector2.one, Vector2.zero, Vector2.zero), new Color(0, 0, 0, 0.62f), tron);
                    hoi.type = Image.Type.Filled; hoi.fillMethod = Image.FillMethod.Radial360; hoi.fillClockwise = false; hoi.raycastTarget = false;
                    ChuDay(r, k.ten, DieuKhien.CamUng ? 16 : 10, Color.white, TextAnchor.MiddleCenter, FontStyle.Bold).gameObject.AddComponent<Shadow>();
                    if (!DieuKhien.CamUng && !string.IsNullOrEmpty(k.phim))
                        Chu(r, k.phim, 10, Vang, TextAnchor.UpperLeft, Vector2.zero, Vector2.one, new Vector2(6, 0), new Vector2(0, -3), FontStyle.Bold);
                    if (DieuKhien.CamUng)
                    {
                        var b = r.gameObject.AddComponent<Button>(); b.targetGraphic = nen;
                        var kk = k; b.onClick.AddListener(() => kk.bam?.Invoke());
                    }
                    else nen.raycastTarget = false;
                    oKyNang.Add((k, nen, hoi, vien));
                }
            }
            foreach (var (k, nen, hoi, vien) in oKyNang)
            {
                float h = k.hoiChieu != null ? Mathf.Clamp01(k.hoiChieu()) : 0;
                hoi.fillAmount = h;
                bool dung = k.dangDung != null && k.dangDung();
                if (vien.enabled != dung) vien.enabled = dung;
            }
        }

        void CapNhatBangDiem(ShipNet toi)
        {
            int[] dem = { 0, 0 };
            foreach (var (r, _, _, _) in hangDiem) r.gameObject.SetActive(false);
            foreach (var s in ShipNet.TatCa)
            {
                int d = s.doi.Value; if (d > 1 || dem[d] >= 6) continue;
                var h = hangDiem[d * 6 + dem[d]++];
                h.r.gameObject.SetActive(true);
                string ten = s.ten.Value.ToString();
                h.ten.text = s.chim.Value ? $"<color=#808890>×  {ten} · {s.S?.ten}</color>" : $"{ten}  <color=#A8BCD0>· {s.S?.ten} · {s.TiLeMau * 100:F0}%</color>";
                h.mau.fillAmount = s.chim.Value ? 0 : s.TiLeMau;
                h.mau.color = ShipNet.MauDoi[d];
                h.nen.color = s == toi ? new Color(1, 0.82f, 0.25f, 0.2f) : TrangMo;
            }
        }
    }

    /// <summary>Phản hồi hình cho mọi nút: nhấn xuống thu 0,94, thả ra bật về 1 (162 ms).</summary>
    public class NutNhan : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IPointerExitHandler
    {
        float dich = 1, hienTai = 1;
        public void OnPointerDown(PointerEventData e) { var b = GetComponent<Selectable>(); if (b == null || b.interactable) dich = 0.94f; }
        public void OnPointerUp(PointerEventData e) => dich = 1;
        public void OnPointerExit(PointerEventData e) => dich = 1;
        void OnDisable() { dich = hienTai = 1; transform.localScale = Vector3.one; }
        void Update()
        {
            if (Mathf.Approximately(hienTai, dich)) return;
            hienTai = Mathf.MoveTowards(hienTai, dich, Time.unscaledDeltaTime * 0.06f / 0.162f);
            transform.localScale = new Vector3(hienTai, hienTai, 1);
        }
    }
}
