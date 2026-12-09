using System.Collections.Generic;
using Unity.Netcode;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace PhaoHam
{
    /// <summary>Camera ngang mạn + ống nhòm, và đọc nhập liệu (bàn phím/chuột, tay cầm, cảm ứng).
    /// Bàn phím: W/S số máy (theo nấc, máy chuyển dần) · giữ A/D bẻ lái tăng dần, nhả tự về giữa · chuột: xoay camera = ngắm ·
    /// chuột trái: bắn · chuột phải/Shift: ống nhòm · 1/2: đạn · Q: đổi mạn · E: dập lửa · Tab: bảng điểm · Esc: thả chuột.
    /// Tay cầm: cần trái lái + gạt lên/xuống đổi số máy · cần phải camera · RT bắn · LT nhòm · LB/RB/Y đạn · B đổi mạn · X dập lửa · View bảng điểm.
    /// Nhập liệu được gom vào <see cref="dauVao"/>; ShipNet đọc mỗi bước vật lý (gửi máy chủ 25 Hz + dự đoán).</summary>
    public class DieuKhien : MonoBehaviour
    {
        public static DieuKhien I;
        public Camera cam;
        public Vector3 diemNgam;
        public float khoangCachNgam, thoiGianBay;
        public bool ongNhom, xemBang;
        public sbyte ga; public byte dan;
        public float yaw, pitch = 2;
        public float lechMan = 90;        // góc camera so với mũi tàu: 90 = nhìn ngang mạn (thấy trọn tàu nằm ngang)
        public static bool CamUng;        // điện thoại / màn cảm ứng: điều khiển bằng nút ảo
        public bool tuDongXem;            // chế độ thử: camera tự nhìn theo hướng ngắm của bot
        /// <summary>Nhập liệu mới nhất (chưa đánh số thứ tự).</summary>
        public DauVao dauVao;
        /// <summary>Bánh lái analog −1..1 đang đặt (để giao diện vẽ nếu muốn).</summary>
        public float BanhLai => laiAnalog;
        /// <summary>Mức phóng ống nhòm hiện tại 0..1 (giao diện có thể vẽ khung ống nhòm theo).</summary>
        public float MucNhom => nhomE;

        // ── cài đặt người chơi: độ nhạy chuột/cảm ứng + đảo trục lấy từ CaiDat (menu Cài đặt của phiên 5)
        public static float DoNhayChuot { get => CaiDat.DoNhayChuot; set => CaiDat.DoNhayChuot = value; }
        public static float DoNhayCamUng { get => CaiDat.DoNhayCamUng; set => CaiDat.DoNhayCamUng = value; }
        public static bool DaoTrucDoc { get => CaiDat.DaoTrucY; set => CaiDat.DaoTrucY = value; }
        public static float DoNhayTayCam { get => PlayerPrefs.GetFloat("ph_nhay_taycam", 1f); set => PlayerPrefs.SetFloat("ph_nhay_taycam", Mathf.Clamp(value, 0.1f, 4.236f)); }
        /// <summary>Rung camera khi bắn / trúng / nổ (tắt được cho người dễ say).</summary>
        public static bool RungCamera { get => PlayerPrefs.GetInt("ph_rung_cam", 1) == 1; set => PlayerPrefs.SetInt("ph_rung_cam", value ? 1 : 0); }
        float nhayTay = 1, hetHanCaiDat; bool rungCamBat = true;

        // ── hằng số (φ)
        const float FovThuong = 42, FovNhom = 10;
        const float TgLaiLen = 0.618f;     // giữ A/D: từ giữa → hết lái trong 0,618 s
        const float TgLaiVe = 0.382f;      // nhả: tự về giữa trong 0,382 s
        const float VungChet = 0.13f;      // vùng chết cần analog
        const float NguongGat = 0.618f, NguongNha = 0.382f, TgLapGat = 0.424f;
        const float TgDoiMan = 0.162f;     // đổi mạn: camera lượn vòng qua đuôi tàu (~0,6 s)

        float laiAnalog;
        float kc = 68, kcMuc = 68, vKc;
        Vector3 trucMuot, vTruc; float yawTauMuot, vYawTau; float nhomT, vNhom, nhomE; bool coCamera;
        float rungCam;                     // độ rung camera (0..1), tắt dần
        float doiManCon;                   // số độ còn phải lượn khi đổi mạn
        Vector2 vuotMuot;
        bool ongNhomCam;
        int gatTruoc; float lapGat;        // trạng thái gạt cần (cảm ứng / tay cầm) để đổi số máy
        int boQuaChuot;                    // số khung bỏ qua chuột sau khi lấy lại focus (tránh giật vọt)
        ShipNet theoDoi; float tXem;
        readonly Dictionary<int, bool> ngonTrenUI = new();
        static readonly List<RaycastResult> kqUI = new();

        // hậu kỳ ống nhòm (viền tối + quang sai màu + méo ống kính nhẹ) — chỉ bật khi đang nhòm
        Volume volNhom; VolumeProfile hkNhom;

        void Awake()
        {
            I = this; cam = GetComponent<Camera>();
            // điện thoại: khử răng cưa nhẹ (FXAA) thay SMAA
            if (Application.isMobilePlatform)
            {
                var ucd = GetComponent<UniversalAdditionalCameraData>();
                if (ucd) ucd.antialiasing = AntialiasingMode.FastApproximateAntialiasing;
                cam.farClipPlane = 4236;
            }
            if (!Application.isBatchMode) DungHauKyNhom();
        }

        void OnDestroy()
        {
            if (I == this) I = null;
            if (hkNhom != null) Destroy(hkNhom);
            RungTay.Dung();
        }

        void DungHauKyNhom()
        {
            var g = new GameObject("HauKyOngNhom");
            g.transform.SetParent(transform, false);
            volNhom = g.AddComponent<Volume>();
            volNhom.isGlobal = true; volNhom.priority = 10; volNhom.weight = 0; volNhom.enabled = false;
            hkNhom = ScriptableObject.CreateInstance<VolumeProfile>();
            var vg = hkNhom.Add<Vignette>(true);
            vg.intensity.Override(0.5f); vg.smoothness.Override(0.382f); vg.rounded.Override(true);
            vg.color.Override(new Color(0.02f, 0.03f, 0.05f));
            var ca = hkNhom.Add<ChromaticAberration>(true); ca.intensity.Override(0.382f);
            var ld = hkNhom.Add<LensDistortion>(true); ld.intensity.Override(-0.162f); ld.scale.Override(1.0f);
            volNhom.sharedProfile = hkNhom;
        }

        public void KhiCoTau(ShipNet s)
        {
            ga = 0; dan = 0; laiAnalog = 0; doiManCon = 0;
            lechMan = 90; pitch = 2;
            kc = kcMuc = Mathf.Max(68, s.S.L * 2.2f);   // thấy trọn tàu nằm ngang (~45% bề ngang màn hình)
            coCamera = false; nhomT = 0; rungCam = 0; ongNhomCam = false;
            dauVao = new DauVao { ngam = s.transform.position + s.transform.forward * s.S.tamBan * 0.618f };
            if (!tuDongXem && !CamUng) KhoaChuot(true);
        }

        public static void KhoaChuot(bool khoa)
        {
            Cursor.lockState = khoa ? CursorLockMode.Locked : CursorLockMode.None;
            Cursor.visible = !khoa;
        }

        /// <summary>Rung camera (trúng đạn, bắn loạt, nổ). 0..1, cộng dồn.</summary>
        public void Rung(float m) { if (rungCamBat) rungCam = Mathf.Clamp01(rungCam + m); }

        /// <summary>Mất focus (Alt-Tab, cuộc gọi đến, kéo thanh thông báo): thả mọi phím đang giữ, ngừng rung.</summary>
        void OnApplicationFocus(bool co)
        {
            if (co) { boQuaChuot = 3; return; }
            XoaNhapLieuGiu();
            if (!CamUng) KhoaChuot(false);
        }

        void OnApplicationPause(bool dung) { if (dung) XoaNhapLieuGiu(); }

        void XoaNhapLieuGiu()
        {
            laiAnalog = 0; ongNhomCam = false; vuotMuot = Vector2.zero; gatTruoc = 0;
            ngonTrenUI.Clear();
            dauVao.ban = false; dauVao.suaChua = false; dauVao.laiTho = 0; dauVao.lai = 0;
            RungTay.Dung();
        }

        static bool epCam; static Vector3 epP; static Quaternion epQ;
        /// <summary>Thử nghiệm (-xemdao): khoá máy quay ở vị trí/hướng cho trước để chụp cảnh.</summary>
        public static void EpCam(Vector3 p, Quaternion q) { epCam = true; epP = p; epQ = q; }

        void Update()
        {
            if (epCam) { transform.SetPositionAndRotation(epP, epQ); return; }
            RungTay.CapNhat();
            if (Time.unscaledTime >= hetHanCaiDat)
            {
                hetHanCaiDat = Time.unscaledTime + 1;
                nhayTay = DoNhayTayCam; rungCamBat = RungCamera;
            }
            var kb = Keyboard.current; var ms = Mouse.current; var gp = Gamepad.current;
            var toi = ShipNet.CuaToi;
            float dt = Time.deltaTime;

            if (toi == null || !toi.IsSpawned || toi.S == null || toi.chim.Value)
            {
                CapNhatNhom(false, dt);
                if (NetworkManager.Singleton != null && NetworkManager.Singleton.IsListening) XemKhan(kb, ms, gp, dt);
                else { RungTay.Dung(); MenuCamera(); }
                if (toi != null) dauVao = new DauVao { ga = 0, ngam = dauVao.ngam, dan = dan };
                return;
            }
            var gd = GiaoDien.I;
            bool bangMo = gd != null && gd.DangMoBangPhu;          // đang mở Cài đặt / Kết quả: không lái, không bắn
            bool khoa = Cursor.lockState == CursorLockMode.Locked && Application.isFocused;
            if (!bangMo && kb != null && kb.escapeKey.wasPressedThisFrame) KhoaChuot(!khoa);
            if (!bangMo && !khoa && !CamUng && ms != null && ms.leftButton.wasPressedThisFrame && !GiaoDien.ChuotTrenUI()) KhoaChuot(true);
            if (bangMo && khoa) KhoaChuot(false);

            float tiLeFov = cam.fieldOfView / FovThuong;     // nhòm: xoay chậm theo độ phóng
            float nhayChuot = CaiDat.DoNhayChuot, nhayCam = CaiDat.DoNhayCamUng, dao = CaiDat.DaoTrucY ? -1 : 1;
            bool ban = false, suaChua = false; ongNhom = false; xemBang = false;
            int phimLai = 0, gat = 0;
            float laiNgoai = float.NaN;                       // lái analog từ cần (tay cầm / cảm ứng)

            if (!bangMo)
            {
                // ── bàn phím
                if (kb != null)
                {
                    if (kb.wKey.wasPressedThisFrame || kb.upArrowKey.wasPressedThisFrame) DoiSo(+1, false);
                    if (kb.sKey.wasPressedThisFrame || kb.downArrowKey.wasPressedThisFrame) DoiSo(-1, false);
                    if (kb.aKey.isPressed || kb.leftArrowKey.isPressed) phimLai -= 1;
                    if (kb.dKey.isPressed || kb.rightArrowKey.isPressed) phimLai += 1;
                    if (kb.digit1Key.wasPressedThisFrame) DoiDan(toi, 0);
                    if (kb.digit2Key.wasPressedThisFrame) DoiDan(toi, 1);
                    if (kb.qKey.wasPressedThisFrame) DoiMan();
                    suaChua |= kb.eKey.isPressed;
                    ongNhom |= khoa && kb.leftShiftKey.isPressed;
                    xemBang = kb.tabKey.isPressed;
                }
                // ── chuột
                if (ms != null)
                {
                    ban |= khoa && ms.leftButton.isPressed;
                    ongNhom |= khoa && ms.rightButton.isPressed;
                    if (khoa)
                    {
                        Vector2 d = ms.delta.ReadValue() * (0.1f * nhayChuot * tiLeFov);   // chuột: thô, không làm mượt (ngắm phải tức thì)
                        if (boQuaChuot > 0) { boQuaChuot--; d = Vector2.zero; }
                        lechMan += d.x; pitch -= d.y * dao;
                    }
                    float cuon = ms.scroll.ReadValue().y;
                    if (khoa && Mathf.Abs(cuon) > 0.01f) kcMuc = Mathf.Clamp(kcMuc * (cuon > 0 ? 0.882f : 1.134f), toi.S.L * 0.9f, toi.S.L * 4.236f);
                }
                // ── tay cầm
                if (gp != null)
                {
                    Vector2 tr = gp.leftStick.ReadValue(), ph = gp.rightStick.ReadValue();
                    if (Mathf.Abs(tr.x) > VungChet) laiNgoai = DuongCong(tr.x);
                    gat = DocGat(tr);
                    if (gp.dpad.up.wasPressedThisFrame) DoiSo(+1, true);
                    if (gp.dpad.down.wasPressedThisFrame) DoiSo(-1, true);
                    if (ph.sqrMagnitude > VungChet * VungChet)
                    {
                        // cần phải: 110°/s ngang, 68°/s dọc, đường cong bậc 2 cho tinh ở giữa
                        float x = DuongCong(ph.x), y = DuongCong(ph.y);
                        lechMan += x * Mathf.Abs(x) * 110 * nhayTay * tiLeFov * dt;
                        pitch -= y * Mathf.Abs(y) * 68 * nhayTay * tiLeFov * dt * dao;
                    }
                    ban |= gp.rightTrigger.ReadValue() > 0.5f;
                    ongNhom |= gp.leftTrigger.ReadValue() > 0.5f;
                    if (gp.leftShoulder.wasPressedThisFrame) DoiDan(toi, 0);
                    if (gp.rightShoulder.wasPressedThisFrame) DoiDan(toi, 1);
                    if (gp.buttonNorth.wasPressedThisFrame) DoiDan(toi, (byte)(1 - dan));
                    if (gp.buttonEast.wasPressedThisFrame) DoiMan();
                    suaChua |= gp.buttonWest.isPressed;
                    xemBang |= gp.selectButton.isPressed;
                }
                // ── cảm ứng
                if (CamUng) DocCamUng(toi, ref laiNgoai, ref gat, ref ban, ref suaChua, dt, tiLeFov, nhayCam, dao);
            }
            else { ngonTrenUI.Clear(); vuotMuot = Vector2.zero; }

            // gạt cần lên/xuống = đổi 1 nấc máy (giữ thì lặp lại mỗi 0,424 s) + rung nhẹ
            if (gat != 0)
            {
                if (gat != gatTruoc) { DoiSo(gat, true); lapGat = TgLapGat; }
                else if ((lapGat -= dt) <= 0) { DoiSo(gat, true); lapGat = TgLapGat; }
            }
            gatTruoc = gat;

            // bánh lái: cần analog = đặt thẳng theo độ nghiêng; phím = tăng dần; nhả = tự về giữa
            if (!float.IsNaN(laiNgoai)) laiAnalog = laiNgoai;
            else if (phimLai != 0)
            {
                float tocDo = (phimLai * laiAnalog < 0 ? 2.618f : 1f) / TgLaiLen;    // đổi chiều thì bẻ nhanh hơn
                laiAnalog = Mathf.MoveTowards(laiAnalog, phimLai, tocDo * dt);
            }
            else laiAnalog = Mathf.MoveTowards(laiAnalog, 0, dt / TgLaiVe);

            // đổi mạn: lượn vòng qua đuôi tàu, nhanh lúc đầu, êm lúc cuối
            if (Mathf.Abs(doiManCon) > 0.01f)
            {
                float b = doiManCon * (1 - Mathf.Exp(-dt / TgDoiMan));
                b = Mathf.Sign(doiManCon) * Mathf.Min(Mathf.Abs(doiManCon), Mathf.Max(Mathf.Abs(b), 26 * dt));
                lechMan += b; doiManCon -= b;
            }

            if (tuDongXem) { var hn = toi.ngam.Value - toi.transform.position; lechMan = Mathf.Sign(Mathf.DeltaAngle(toi.transform.eulerAngles.y, Mathf.Atan2(hn.x, hn.z) * Mathf.Rad2Deg)) * 90; pitch = 2; }
            lechMan = Mathf.Repeat(lechMan + 180, 360) - 180;
            pitch = Mathf.Clamp(pitch, -6, 30);

            CapNhatNhom(ongNhom, dt);
            DatCamera(toi, dt);
            TinhDiemNgam(toi);

            dauVao = new DauVao
            {
                ga = ga, lai = 0, laiTho = (sbyte)Mathf.RoundToInt(Mathf.Clamp(laiAnalog, -1, 1) * 100),
                ngam = diemNgam, ban = ban, suaChua = suaChua, dan = dan,
            };
        }

        /// <summary>Đổi sang mạn bên kia: camera lượn 180° qua đuôi tàu thay vì nhảy cóc.</summary>
        void DoiMan()
        {
            float huong = Mathf.Abs(doiManCon) > 0.01f ? Mathf.Sign(doiManCon) : (lechMan >= 0 ? 1 : -1);
            doiManCon += 180 * huong;
            RungTay.Phat(0);
        }

        static float DuongCong(float x)
        {
            float a = Mathf.Clamp01((Mathf.Abs(x) - VungChet) / (1 - VungChet));
            return Mathf.Sign(x) * Mathf.Pow(a, 1.382f);      // tinh ở giữa, đủ lực ở rìa
        }

        /// <summary>Cần gạt hẳn lên (+1) / xuống (−1) — trễ từ 0,618 về 0,382 để không rung nấc; phải gạt dọc là chính.</summary>
        int DocGat(Vector2 j)
        {
            bool doc = Mathf.Abs(j.y) > Mathf.Abs(j.x) * 1.1f;
            if (gatTruoc == 0) return doc && j.y > NguongGat ? 1 : doc && j.y < -NguongGat ? -1 : 0;
            return gatTruoc * j.y > NguongNha ? gatTruoc : 0;
        }

        void DoiSo(int d, bool rung)
        {
            sbyte moi = (sbyte)Mathf.Clamp(ga + d, -1, 4);
            if (moi == ga) return;
            ga = moi;
            if (rung) RungTay.Phat(0);
        }

        void DoiDan(ShipNet toi, byte d)
        {
            if (dan == d) return;
            dan = d;
            toi.BoQuaGiat();
            foreach (var th in toi.thaps) th.nap = toi.S.napDan;
        }

        /// <summary>Ngón chạm xuống có trúng nút / cần / ô giao diện bấm được không (khi đó không xoay camera).</summary>
        bool BatDauTrenUI(Vector2 p)
        {
            var es = EventSystem.current;
            if (es == null) return false;
            var pe = new PointerEventData(es) { position = p };
            kqUI.Clear();
            es.RaycastAll(pe, kqUI);
            foreach (var r in kqUI)
                if (r.gameObject != null && r.gameObject.GetComponentInParent<IPointerDownHandler>() != null) return true;
            return false;
        }

        /// <summary>Điện thoại: cần lái analog (trái) + vuốt màn (xoay camera/ngắm) + nút BẮN/NHÒM/ĐẠN/MẠN/LỬA.</summary>
        void DocCamUng(ShipNet toi, ref float laiNgoai, ref int gat, ref bool ban, ref bool suaChua, float dt, float tiLeFov, float nhayCam, float dao)
        {
            var g = GiaoDien.I;
            if (g == null || g.canLai == null) return;
            if (GiaoDien.ChanNhapLieu) return;   // móc phiên 5: đang mở Cài đặt/Kết quả → không xoay camera khi kéo thanh trượt
            if (g.canLai.DangGiu)
            {
                Vector2 j = g.canLai.GiaTri;
                laiNgoai = Mathf.Abs(j.x) > VungChet ? DuongCong(j.x) : 0;   // lái tỉ lệ độ nghiêng cần
                int gc = DocGat(j);
                if (gc != 0) gat = gc;
            }
            if (g.nutBan != null) ban |= g.nutBan.DangGiu;
            if (g.nutNhom != null && g.nutNhom.LayBam()) ongNhomCam = !ongNhomCam;
            ongNhom |= ongNhomCam;
            if (g.nutDan != null && g.nutDan.LayBam()) DoiDan(toi, (byte)(1 - dan));
            if (g.nutMan != null && g.nutMan.LayBam()) DoiMan();
            if (g.nutLua != null) suaChua |= g.nutLua.DangGiu;
            Vector2 tong = DocVuot();
            // độ nhạy theo inch (đồng đều mọi máy), lọc nhẹ 38 ms cho hết rung tay mà vẫn không trễ
            float dpi = Screen.dpi > 1 ? Screen.dpi : 160 * Screen.height / 720f;
            Vector2 d = tong * (42f / dpi) * nhayCam * tiLeFov;          // vuốt 1 inch = xoay 42°
            if (tong == Vector2.zero) vuotMuot = Vector2.zero;            // nhả tay / đứng yên: dừng ngay, không trôi, không giật
            else vuotMuot = Vector2.Lerp(vuotMuot, d, 1 - Mathf.Exp(-dt / 0.0382f));
            lechMan += vuotMuot.x; pitch -= vuotMuot.y * dao;
        }

        /// <summary>Tổng độ dời các ngón đang vuốt camera trong khung này. Bỏ ngón chạm xuống trên nút/cần,
        /// bỏ khung chạm xuống và khung nhấc lên (delta hai khung đó hay vọt → giật).</summary>
        Vector2 DocVuot()
        {
            Vector2 tong = Vector2.zero;
            var ts = Touchscreen.current;
            if (ts == null) { ngonTrenUI.Clear(); return tong; }
            foreach (var t in ts.touches)
            {
                var pha = t.phase.ReadValue();
                int id = t.touchId.ReadValue();
                if (pha == UnityEngine.InputSystem.TouchPhase.None) continue;
                if (pha == UnityEngine.InputSystem.TouchPhase.Ended || pha == UnityEngine.InputSystem.TouchPhase.Canceled) { ngonTrenUI.Remove(id); continue; }
                if (!ngonTrenUI.TryGetValue(id, out bool trenUI))
                {
                    Vector2 bd = t.startPosition.ReadValue();
                    bool vungCan = bd.x < Screen.width * 0.382f && bd.y < Screen.height * 0.5f;
                    trenUI = vungCan || BatDauTrenUI(bd);
                    ngonTrenUI[id] = trenUI;
                }
                if (trenUI || pha != UnityEngine.InputSystem.TouchPhase.Moved) continue;
                tong += t.delta.ReadValue();
            }
            return tong;
        }

        void CapNhatNhom(bool nhom, float dt)
        {
            nhomT = Mathf.SmoothDamp(nhomT, nhom ? 1 : 0, ref vNhom, 0.1f, Mathf.Infinity, dt);
            nhomE = nhomT * nhomT * (3 - 2 * nhomT);
            if (volNhom != null)
            {
                volNhom.weight = nhomE;
                bool bat = nhomE > 0.002f;
                if (volNhom.enabled != bat) volNhom.enabled = bat;
            }
        }

        void DatCamera(ShipNet toi, float dt)
        {
            Vector3 trucMuc = toi.transform.position + Vector3.up * toi.S.L * 0.15f;
            float yawTau = toi.transform.eulerAngles.y;
            if (!coCamera || (trucMuot - trucMuc).sqrMagnitude > toi.S.L * toi.S.L * 4)
            {
                trucMuot = trucMuc; vTruc = Vector3.zero; yawTauMuot = yawTau; vYawTau = 0; coCamera = true;
            }
            // giảm chấn: trục camera trễ nhẹ 0,1 s theo tàu, hướng tàu trễ 0,162 s → bẻ lái thấy mượt, không rung
            trucMuot = Vector3.SmoothDamp(trucMuot, trucMuc, ref vTruc, 0.1f, Mathf.Infinity, dt);
            yawTauMuot = Mathf.SmoothDampAngle(yawTauMuot, yawTau, ref vYawTau, 0.162f, Mathf.Infinity, dt);
            yaw = yawTauMuot + lechMan;
            kc = Mathf.SmoothDamp(kc, kcMuc, ref vKc, 0.162f, Mathf.Infinity, dt);
            float e = nhomE;

            Quaternion q = Quaternion.Euler(pitch, yaw, 0);
            Vector3 vtNgoai = trucMuot - q * Vector3.forward * kc + Vector3.up * kc * 0.18f;   // thân tàu ở ~0,2 dưới màn hình
            if (vtNgoai.y < 2) vtNgoai.y = 2;
            Vector3 vtNhom = trucMuot + Vector3.up * toi.S.L * 0.4f;
            cam.fieldOfView = Mathf.Lerp(FovThuong, FovNhom, e);
            transform.SetPositionAndRotation(Vector3.Lerp(vtNgoai, vtNhom, e), q * LacCamera(dt, e));
        }

        /// <summary>Rung camera: nhiễu Perlin, mạnh theo bình phương độ rung, tắt dần 1,618/s; nhòm thì nhẹ hơn.</summary>
        Quaternion LacCamera(float dt, float e)
        {
            if (rungCam <= 0) return Quaternion.identity;
            float t = Time.time * 26f, m = rungCam * rungCam * Mathf.Lerp(1.618f, 0.382f, e);
            rungCam = Mathf.Max(0, rungCam - dt * 1.618f);
            return Quaternion.Euler((Mathf.PerlinNoise(t, 0.1f) - 0.5f) * 2 * m, (Mathf.PerlinNoise(0.3f, t) - 0.5f) * 2 * m, (Mathf.PerlinNoise(t, 0.7f) - 0.5f) * m);
        }

        void TinhDiemNgam(ShipNet toi)
        {
            // tia ngắm không tính rung camera
            var tia = new Ray(transform.position, Quaternion.Euler(pitch, yaw, 0) * Vector3.forward);
            Vector3 diem;
            var hits = Physics.RaycastAll(tia, 4236, ~0, QueryTriggerInteraction.Ignore);
            float tot = float.MaxValue; diem = Vector3.zero; bool co = false;
            foreach (var h in hits)
            {
                if (h.collider.GetComponentInParent<ShipNet>() == toi) continue;
                if (h.distance < tot) { tot = h.distance; diem = h.point; co = true; }
            }
            if (!co)
            {
                if (tia.direction.y < -0.001f)
                {
                    float t = -tia.origin.y / tia.direction.y;
                    diem = tia.origin + tia.direction * Mathf.Min(t, 4236);
                }
                else diem = tia.origin + new Vector3(tia.direction.x, 0, tia.direction.z).normalized * 4236;
                diem.y = 0;
            }
            diemNgam = diem;
            Vector3 d = diem - toi.transform.position; d.y = 0;
            khoangCachNgam = d.magnitude;
            Vector3 dich = toi.KepTam(toi.transform.position, diem);
            DanDao.Goc(toi.transform.position + Vector3.up * toi.S.fb, dich, toi.S.vDan, out float g);
            Vector3 dd = dich - toi.transform.position; dd.y = 0;
            thoiGianBay = DanDao.ThoiGianBay(dd.magnitude, g, toi.S.vDan);
        }

        /// <summary>Chưa có tàu / tàu đã chìm: 4,2 s đầu nhìn tàu mình chìm (camera lùi xa, hạ thấp),
        /// sau đó xem đồng đội (bấm chuột / chạm / A tay cầm để đổi). Hết đồng đội thì xem bất kỳ tàu nào còn nổi.</summary>
        void XemKhan(Keyboard kb, Mouse ms, Gamepad gp, float dt)
        {
            bool bangMo = GiaoDien.I != null && GiaoDien.I.DangMoBangPhu;
            bool cham = false;
            var ts = Touchscreen.current;
            if (!bangMo && ts != null && ts.primaryTouch.tap.wasPressedThisFrame && !BatDauTrenUI(ts.primaryTouch.position.ReadValue())) cham = true;
            bool doiNguoi = !bangMo && ((ms != null && ms.leftButton.wasPressedThisFrame && !GiaoDien.ChuotTrenUI()) || (gp != null && gp.buttonSouth.wasPressedThisFrame) || cham);

            var toi = ShipNet.CuaToi;
            bool xemXacTau = toi != null && toi.chim.Value && toi.thoiDiemChim >= 0 && Time.time - toi.thoiDiemChim < 4.2f;
            if (xemXacTau) { if (theoDoi != toi) { theoDoi = toi; tXem = 0; } }
            else if (theoDoi == null || !theoDoi.IsSpawned || theoDoi.chim.Value || doiNguoi)
            {
                var chon = TimTauXem(true) ?? TimTauXem(false);
                if (chon != theoDoi) tXem = 0;
                theoDoi = chon;
            }
            if (theoDoi == null || theoDoi.S == null) { yaw += dt * 6; coCamera = false; MenuCamera(); return; }

            float nhayChuot = CaiDat.DoNhayChuot, dao = CaiDat.DaoTrucY ? -1 : 1;
            bool xoay = false;
            if (!bangMo && ms != null && Cursor.lockState == CursorLockMode.Locked) { var d = ms.delta.ReadValue() * 0.1f * nhayChuot; yaw += d.x; pitch -= d.y * dao; xoay = d.sqrMagnitude > 0; }
            if (!bangMo && gp != null && gp.rightStick.ReadValue().sqrMagnitude > VungChet * VungChet) { var r = gp.rightStick.ReadValue(); yaw += r.x * 110 * nhayTay * dt; pitch -= r.y * 68 * nhayTay * dt * dao; xoay = true; }
            if (!bangMo && CamUng)
            {
                float dpi = Screen.dpi > 1 ? Screen.dpi : 160 * Screen.height / 720f;
                Vector2 v = DocVuot() * (42f / dpi) * CaiDat.DoNhayCamUng;
                if (v != Vector2.zero) { yaw += v.x; pitch -= v.y * dao; xoay = true; }
            }
            if (!xoay) yaw += dt * (xemXacTau ? 6.8f : 4.2f);              // tự lượn chậm quanh tàu
            pitch = Mathf.Clamp(pitch, 8, 42);
            tXem += dt;

            cam.fieldOfView = Mathf.Lerp(cam.fieldOfView, FovThuong, 1 - Mathf.Exp(-dt / 0.162f));
            Vector3 trucMuc = theoDoi.transform.position + Vector3.up * theoDoi.S.fb * 3;
            if (!coCamera) { trucMuot = trucMuc; vTruc = Vector3.zero; coCamera = true; }
            trucMuot = Vector3.SmoothDamp(trucMuot, trucMuc, ref vTruc, 0.262f, Mathf.Infinity, dt);   // đổi người xem: lướt êm sang tàu mới
            Quaternion q = Quaternion.Euler(Mathf.Max(pitch, xemXacTau ? 16 : 8), yaw, 0);
            float k2 = theoDoi.S.L * (xemXacTau ? Mathf.Lerp(2.6f, 4.236f, Mathf.Clamp01(tXem / 4.2f)) : 2.6f);   // xác tàu: lùi xa dần
            transform.SetPositionAndRotation(trucMuot - q * Vector3.forward * k2 + Vector3.up * k2 * 0.236f, q * LacCamera(dt, 0));
        }

        ShipNet TimTauXem(bool chiDongDoi)
        {
            int doi = ShipNet.CuaToi != null ? ShipNet.CuaToi.doi.Value : -1;
            var ds = ShipNet.TatCa;
            if (ds.Count == 0) return null;
            int batDau = theoDoi != null ? ds.IndexOf(theoDoi) + 1 : 0;
            for (int k = 0; k < ds.Count; k++)
            {
                var s = ds[(batDau + k) % ds.Count];
                if (s == null || !s.IsSpawned || s.chim.Value || s.S == null) continue;
                if (chiDongDoi && doi >= 0 && s.doi.Value != doi) continue;
                return s;
            }
            return null;
        }

        /// <summary>Camera cảng (menu): bay vòng quanh tàu trưng bày ở giữa biển.</summary>
        public void MenuCamera()
        {
            coCamera = false; theoDoi = null; rungCam = 0;
            float t = Time.time * 4.2f;
            float L = GiaoDien.I != null ? GiaoDien.I.LTauXem : 42;
            Vector3 tam = new Vector3(0, L * 0.3f, 0);
            Quaternion q = Quaternion.Euler(12, t + 200, 0);
            cam.fieldOfView = FovThuong;
            // tàu nằm trên đường 0,618 bên phải màn hình (bảng menu chiếm 38,2% bên trái)
            transform.SetPositionAndRotation(tam - q * Vector3.forward * L * 2.2f - q * Vector3.right * L * 0.62f + Vector3.up * L * 0.2f, q);
        }
    }
}
