using Unity.Netcode;
using UnityEngine;
using UnityEngine.InputSystem;

namespace PhaoHam
{
    /// <summary>Camera góc 3 + ống nhòm, và đọc bàn phím/chuột của người chơi.
    /// W/S: tăng/giảm số máy · A/D: bẻ lái · chuột: xoay camera = ngắm · chuột trái: bắn ·
    /// chuột phải/Shift: ống nhòm · 1/2: đạn xuyên giáp / nổ mảnh · E: dập lửa · Tab: bảng điểm · Esc: thả chuột.</summary>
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
        float kc = 68, nhipGui;
        public static bool CamUng;        // điện thoại / màn cảm ứng: điều khiển bằng nút ảo
        bool gatLen, gatXuong;
        public bool tuDongXem;            // chế độ thử: camera tự nhìn theo hướng ngắm của bot
        ShipNet theoDoi;

        void Awake()
        {
            I = this; cam = GetComponent<Camera>();
            // điện thoại: khử răng cưa nhẹ (FXAA) thay SMAA
            if (Application.isMobilePlatform)
            {
                var ucd = GetComponent<UnityEngine.Rendering.Universal.UniversalAdditionalCameraData>();
                if (ucd) ucd.antialiasing = UnityEngine.Rendering.Universal.AntialiasingMode.FastApproximateAntialiasing;
                cam.farClipPlane = 4236;
            }
        }

        public void KhiCoTau(ShipNet s)
        {
            ga = 0; dan = 0;
            lechMan = 90; pitch = 2;
            kc = Mathf.Max(68, s.S.L * 2.2f);   // thấy trọn tàu nằm ngang (~45% bề ngang màn hình)
            if (!tuDongXem) KhoaChuot(true);
        }

        public static void KhoaChuot(bool khoa)
        {
            Cursor.lockState = khoa ? CursorLockMode.Locked : CursorLockMode.None;
            Cursor.visible = !khoa;
        }

        void Update()
        {
            var kb = Keyboard.current; var ms = Mouse.current;
            var toi = ShipNet.CuaToi;
            var td = TranDau.I;

            if (toi == null || !toi.IsSpawned)
            {
                if (NetworkManager.Singleton != null && NetworkManager.Singleton.IsListening) XemKhan(kb, ms);
                else MenuCamera();
                return;
            }
            bool khoa = Cursor.lockState == CursorLockMode.Locked;
            if (kb != null && kb.escapeKey.wasPressedThisFrame) KhoaChuot(!khoa);
            if (!khoa && ms != null && ms.leftButton.wasPressedThisFrame && !GiaoDien.ChuotTrenUI()) KhoaChuot(true);

            // nhập liệu
            sbyte lai = 0; bool ban = false, suaChua = false;
            if (kb != null)
            {
                if (kb.wKey.wasPressedThisFrame) ga = (sbyte)Mathf.Min(4, ga + 1);
                if (kb.sKey.wasPressedThisFrame) ga = (sbyte)Mathf.Max(-1, ga - 1);
                if (kb.aKey.isPressed) lai -= 1;
                if (kb.dKey.isPressed) lai += 1;
                if (kb.digit1Key.wasPressedThisFrame && dan != 0) { dan = 0; foreach (var th in toi.thaps) th.nap = toi.S.napDan; }
                if (kb.digit2Key.wasPressedThisFrame && dan != 1) { dan = 1; foreach (var th in toi.thaps) th.nap = toi.S.napDan; }
                suaChua = kb.eKey.isPressed;
                xemBang = kb.tabKey.isPressed;
            }
            if (ms != null)
            {
                ban = khoa && ms.leftButton.isPressed;
                ongNhom = khoa && (ms.rightButton.isPressed || (kb != null && kb.leftShiftKey.isPressed));
                if (khoa)
                {
                    Vector2 d = ms.delta.ReadValue() * (ongNhom ? 0.026f : 0.1f);
                    lechMan += d.x; pitch = Mathf.Clamp(pitch - d.y, -6, 30);
                }
                float cuon = ms.scroll.ReadValue().y;
                if (Mathf.Abs(cuon) > 0.01f) kc = Mathf.Clamp(kc * (cuon > 0 ? 0.9f : 1.1f), toi.S.L * 0.9f, toi.S.L * 4.236f);
            }
            if (CamUng) DocCamUng(toi, ref lai, ref ban, ref suaChua);
            if (kb != null && kb.qKey.wasPressedThisFrame) lechMan += 180;      // Q: đổi sang mạn bên kia
            if (tuDongXem) { var hn = toi.ngam.Value - toi.transform.position; lechMan = Mathf.Sign(Mathf.DeltaAngle(toi.transform.eulerAngles.y, Mathf.Atan2(hn.x, hn.z) * Mathf.Rad2Deg)) * 90; pitch = 2; }
            lechMan = Mathf.Repeat(lechMan + 180, 360) - 180;
            yaw = toi.transform.eulerAngles.y + lechMan;   // camera bám theo hướng tàu

            DatCamera(toi);
            TinhDiemNgam(toi);

            if ((nhipGui -= Time.deltaTime) <= 0 && !toi.chim.Value)
            {
                nhipGui = 0.05f;
                toi.DauVaoRpc(new DauVao { ga = ga, lai = lai, ngam = diemNgam, ban = ban, suaChua = suaChua, dan = dan });
            }
        }

        /// <summary>Điện thoại: cần lái (trái) + vuốt màn (xoay camera/ngắm) + nút BẮN/NHÒM/ĐẠN/MẠN/LỬA.</summary>
        void DocCamUng(ShipNet toi, ref sbyte lai, ref bool ban, ref bool suaChua)
        {
            var g = GiaoDien.I;
            if (g == null || g.canLai == null) return;
            Vector2 j = g.canLai.GiaTri;
            if (Mathf.Abs(j.x) > 0.3f) lai = (sbyte)(j.x > 0 ? 1 : -1);
            // gạt cần lên/xuống quá 70% = 1 nấc máy (giống bấm W/S)
            if (j.y > 0.7f) { if (!gatLen) { ga = (sbyte)Mathf.Min(4, ga + 1); gatLen = true; } } else if (j.y < 0.4f) gatLen = false;
            if (j.y < -0.7f) { if (!gatXuong) { ga = (sbyte)Mathf.Max(-1, ga - 1); gatXuong = true; } } else if (j.y > -0.4f) gatXuong = false;
            ban = g.nutBan.DangGiu;
            if (g.nutNhom.LayBam()) ongNhomCam = !ongNhomCam;
            ongNhom = ongNhomCam;
            if (g.nutDan.LayBam()) { dan = (byte)(1 - dan); foreach (var th in toi.thaps) th.nap = toi.S.napDan; }
            if (g.nutMan.LayBam()) lechMan += 180;
            suaChua = g.nutLua.DangGiu;
            // vuốt ở vùng giữa/phải màn hình (không phải chỗ cần lái và cụm nút) = xoay camera
            var ts = Touchscreen.current;
            if (ts == null) return;
            foreach (var t in ts.touches)
            {
                if (!t.press.isPressed) continue;
                Vector2 bd = t.startPosition.ReadValue();
                bool vungCan = bd.x < Screen.width * 0.382f && bd.y < Screen.height * 0.5f;
                bool vungNut = bd.x > Screen.width * 0.68f && bd.y < Screen.height * 0.5f;
                if (vungCan || vungNut) continue;
                Vector2 d = t.delta.ReadValue() * (ongNhom ? 0.02f : 0.1f) * (1080f / Screen.height);
                lechMan += d.x; pitch = Mathf.Clamp(pitch - d.y, -6, 30);
            }
        }
        bool ongNhomCam;

        void DatCamera(ShipNet toi)
        {
            Vector3 truc = toi.transform.position + Vector3.up * toi.S.L * 0.15f;
            Quaternion q = Quaternion.Euler(pitch, yaw, 0);
            if (ongNhom)
            {
                cam.fieldOfView = Mathf.Lerp(cam.fieldOfView, 10, Time.deltaTime * 10);
                transform.SetPositionAndRotation(truc + Vector3.up * toi.S.L * 0.4f, q);
            }
            else
            {
                cam.fieldOfView = Mathf.Lerp(cam.fieldOfView, 42, Time.deltaTime * 10);
                Vector3 vt = truc - q * Vector3.forward * kc + Vector3.up * kc * 0.18f;   // thân tàu nằm ở ~0,2 dưới màn hình, cột buồm lên giữa
                if (vt.y < 2) vt.y = 2;
                transform.SetPositionAndRotation(vt, q);
            }
        }

        void TinhDiemNgam(ShipNet toi)
        {
            var tia = new Ray(transform.position, transform.forward);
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

        /// <summary>Khi chưa có tàu / tàu đã chìm: xem đồng đội (bấm chuột để đổi người).</summary>
        void XemKhan(Keyboard kb, Mouse ms)
        {
            if (Cursor.lockState == CursorLockMode.Locked && (ShipNet.CuaToi == null)) { }
            if (theoDoi == null || !theoDoi.IsSpawned || theoDoi.chim.Value || (ms != null && ms.leftButton.wasPressedThisFrame && !GiaoDien.ChuotTrenUI()))
            {
                ShipNet chon = null; int doi = ShipNet.CuaToi != null ? ShipNet.CuaToi.doi.Value : -1;
                var ds = ShipNet.TatCa;
                int batDau = theoDoi != null ? ds.IndexOf(theoDoi) + 1 : 0;
                for (int k = 0; k < ds.Count; k++)
                {
                    var s = ds[(batDau + k) % ds.Count];
                    if (s.chim.Value) continue;
                    if (doi >= 0 && s.doi.Value != doi) continue;
                    chon = s; break;
                }
                theoDoi = chon;
            }
            if (ShipNet.CuaToi != null && ShipNet.CuaToi.chim.Value && Time.time - ShipNet.CuaToi.thoiDiemChim < 4.2f) theoDoi = ShipNet.CuaToi;
            if (theoDoi == null) { yaw += Time.deltaTime * 6; MenuCamera(); return; }
            if (ms != null && Cursor.lockState == CursorLockMode.Locked) { var d = ms.delta.ReadValue() * 0.1f; yaw += d.x; pitch = Mathf.Clamp(pitch - d.y, -6, 42); }
            else yaw += Time.deltaTime * 4.2f;
            cam.fieldOfView = 42;
            Vector3 truc = theoDoi.transform.position + Vector3.up * theoDoi.S.fb * 3;
            Quaternion q = Quaternion.Euler(Mathf.Max(pitch, 8), yaw, 0);
            float k2 = theoDoi.S.L * 2.6f;
            transform.SetPositionAndRotation(truc - q * Vector3.forward * k2 + Vector3.up * k2 * 0.236f, q);
        }

        /// <summary>Camera cảng (menu): bay vòng quanh tàu trưng bày ở giữa biển.</summary>
        public void MenuCamera()
        {
            float t = Time.time * 4.2f;
            float L = GiaoDien.I != null ? GiaoDien.I.LTauXem : 42;
            Vector3 tam = new Vector3(0, L * 0.3f, 0);
            Quaternion q = Quaternion.Euler(12, t + 200, 0);
            cam.fieldOfView = 42;
            // tàu nằm trên đường 0,618 bên phải màn hình (bảng menu chiếm 38,2% bên trái)
            transform.SetPositionAndRotation(tam - q * Vector3.forward * L * 2.2f - q * Vector3.right * L * 0.62f + Vector3.up * L * 0.2f, q);
        }
    }
}
