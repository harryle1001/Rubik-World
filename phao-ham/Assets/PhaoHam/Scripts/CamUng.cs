using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem;
using UnityEngine.UI;

namespace PhaoHam
{
    /// <summary>Cần lái ảo analog cho điện thoại: nghiêng trái/phải = bánh lái tỉ lệ độ nghiêng,
    /// gạt lên/xuống = tăng/giảm số máy (DieuKhien xử lý, có rung nhẹ). Chỉ một ngón điều khiển cần.</summary>
    public class CanDieuKhien : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
    {
        public RectTransform num;
        public Vector2 GiaTri { get; private set; }
        public bool DangGiu => ngon != int.MinValue;
        RectTransform nen;
        int ngon = int.MinValue;          // pointerId đang giữ cần
        Vector2 numHien, vNum;

        void Awake() { nen = (RectTransform)transform; }

        public void OnPointerDown(PointerEventData e)
        {
            if (DangGiu) return;
            ngon = e.pointerId;
            Dat(e);
        }

        public void OnDrag(PointerEventData e) { if (e.pointerId == ngon) Dat(e); }

        void Dat(PointerEventData e)
        {
            float banKinh = Mathf.Max(nen.rect.width * 0.5f, 1);
            RectTransformUtility.ScreenPointToLocalPointInRectangle(nen, e.position, e.pressEventCamera, out var p);
            GiaTri = Vector2.ClampMagnitude(p / (banKinh * 0.818f), 1);   // tới 81,8% bán kính là hết cần — không phải với ra mép
        }

        public void OnPointerUp(PointerEventData e)
        {
            if (e.pointerId != ngon) return;
            ngon = int.MinValue;
            GiaTri = Vector2.zero;
        }

        void OnDisable() { ngon = int.MinValue; GiaTri = Vector2.zero; }

        void Update()
        {
            if (!num) return;
            // núm bám ngón tay nhanh (26 ms) nhưng nhả ra thì trượt về giữa êm
            float banKinh = nen.rect.width * 0.5f;
            Vector2 muc = GiaTri * banKinh * 0.618f;
            numHien = Vector2.SmoothDamp(numHien, muc, ref vNum, DangGiu ? 0.026f : 0.1f, Mathf.Infinity, Time.unscaledDeltaTime);
            num.anchoredPosition = numHien;
        }
    }

    /// <summary>Nút cảm ứng: biết đang giữ (bắn liên tục) và đã bấm (một lần).
    /// Ngón trượt lệch ra ngoài nút vẫn tính là giữ cho tới khi nhấc tay (không tắt bắn oan).</summary>
    public class NutGiu : MonoBehaviour, IPointerDownHandler, IPointerUpHandler
    {
        public bool DangGiu => soNgon > 0;
        int soNgon;
        bool vuaBam;
        Image hinh; Color goc;

        void Awake() { hinh = GetComponent<Image>(); if (hinh) goc = hinh.color; }

        public void OnPointerDown(PointerEventData e)
        {
            soNgon++; vuaBam = true;
            if (hinh) hinh.color = goc * 1.3f;
            RungTay.Phat(0);
        }

        public void OnPointerUp(PointerEventData e)
        {
            soNgon = Mathf.Max(0, soNgon - 1);
            if (soNgon == 0 && hinh) hinh.color = goc;
        }

        void OnDisable() { soNgon = 0; if (hinh) hinh.color = goc; }

        /// <summary>true đúng một lần sau mỗi lần chạm.</summary>
        public bool LayBam() { bool b = vuaBam; vuaBam = false; return b; }
    }

    /// <summary>Rung phản hồi: điện thoại (Android rung ngắn theo mili giây) và tay cầm (motor).
    /// Mức 0 = tích nhẹ (đổi số máy, bấm nút) · 1 = trúng đạn · 2 = trúng nặng.</summary>
    public static class RungTay
    {
        public static bool Bat { get => PlayerPrefs.GetInt("ph_rung", 1) == 1; set => PlayerPrefs.SetInt("ph_rung", value ? 1 : 0); }
        static float hetTay = -1, hetChan = -1;
        static bool coBat = true; static float hetHanBat;
        static readonly int[] Ms = { 16, 42, 68 };
        static readonly float[] Motor = { 0.16f, 0.42f, 0.68f };
        static readonly float[] TgTay = { 0.1f, 0.162f, 0.262f };

        public static void Phat(int muc)
        {
            if (Time.unscaledTime >= hetHanBat) { hetHanBat = Time.unscaledTime + 1; coBat = Bat; }
            if (!coBat) return;
            muc = Mathf.Clamp(muc, 0, 2);
            // tiết chế: rung mạnh (trúng đạn) cách nhau ≥ 0,262 s để máy không rung liên hồi khi bị bắn dồn
            if (muc > 0) { if (Time.unscaledTime < hetChan) return; hetChan = Time.unscaledTime + 0.262f; }
            var gp = Gamepad.current;
            if (gp != null)
            {
                gp.SetMotorSpeeds(Motor[muc] * 0.618f, Motor[muc]);
                hetTay = Time.unscaledTime + TgTay[muc];
            }
            if (DieuKhien.CamUng) RungMay(Ms[muc]);
        }

        /// <summary>Tắt ngay motor tay cầm (về cảng, mất focus, tạm dừng).</summary>
        public static void Dung()
        {
            hetTay = -1;
            Gamepad.current?.SetMotorSpeeds(0, 0);
        }

        /// <summary>Gọi mỗi khung (DieuKhien.Update): tắt motor tay cầm khi hết giờ.</summary>
        public static void CapNhat()
        {
            if (hetTay > 0 && Time.unscaledTime >= hetTay)
            {
                hetTay = -1;
                Gamepad.current?.SetMotorSpeeds(0, 0);
            }
        }

#if UNITY_ANDROID && !UNITY_EDITOR
        static AndroidJavaObject mayRung;
        static bool daTim, khongBaoGio;
        static void RungMay(int ms)
        {
            try
            {
                if (!daTim)
                {
                    daTim = true;
                    using var up = new AndroidJavaClass("com.unity3d.player.UnityPlayer");
                    using var act = up.GetStatic<AndroidJavaObject>("currentActivity");
                    mayRung = act.Call<AndroidJavaObject>("getSystemService", "vibrator");
                }
                mayRung?.Call("vibrate", (long)ms);
            }
            catch (System.Exception) { mayRung = null; }
            if (khongBaoGio) Handheld.Vibrate();   // tham chiếu để Unity tự thêm quyền VIBRATE vào manifest
        }
#elif UNITY_IOS && !UNITY_EDITOR
        static float hetIos;
        static void RungMay(int ms)
        {
            if (ms < 42 || Time.unscaledTime < hetIos) return;   // iOS chỉ có rung dài: dành cho trúng đạn
            hetIos = Time.unscaledTime + 0.686f;
            Handheld.Vibrate();
        }
#else
        static void RungMay(int ms) { }
#endif
    }
}
