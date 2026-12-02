using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace PhaoHam
{
    /// <summary>Cần lái ảo cho điện thoại: kéo trái/phải = bẻ lái, gạt lên/xuống = tăng/giảm số máy.</summary>
    public class CanDieuKhien : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
    {
        public RectTransform num;
        public Vector2 GiaTri { get; private set; }
        RectTransform nen;
        float banKinh;

        void Awake() { nen = (RectTransform)transform; }

        public void OnPointerDown(PointerEventData e) => OnDrag(e);

        public void OnDrag(PointerEventData e)
        {
            banKinh = nen.rect.width * 0.5f;
            RectTransformUtility.ScreenPointToLocalPointInRectangle(nen, e.position, e.pressEventCamera, out var p);
            var v = Vector2.ClampMagnitude(p / banKinh, 1);
            GiaTri = v;
            if (num) num.anchoredPosition = v * banKinh * 0.618f;
        }

        public void OnPointerUp(PointerEventData e)
        {
            GiaTri = Vector2.zero;
            if (num) num.anchoredPosition = Vector2.zero;
        }
    }

    /// <summary>Nút cảm ứng: biết đang giữ (bắn liên tục) và đã bấm (một lần).</summary>
    public class NutGiu : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IPointerExitHandler
    {
        public bool DangGiu { get; private set; }
        bool vuaBam;
        Image hinh; Color goc;

        void Awake() { hinh = GetComponent<Image>(); if (hinh) goc = hinh.color; }

        public void OnPointerDown(PointerEventData e) { DangGiu = true; vuaBam = true; if (hinh) hinh.color = goc * 1.3f; }
        public void OnPointerUp(PointerEventData e) { DangGiu = false; if (hinh) hinh.color = goc; }
        public void OnPointerExit(PointerEventData e) { DangGiu = false; if (hinh) hinh.color = goc; }

        /// <summary>true đúng một lần sau mỗi lần chạm.</summary>
        public bool LayBam() { bool b = vuaBam; vuaBam = false; return b; }
    }
}
