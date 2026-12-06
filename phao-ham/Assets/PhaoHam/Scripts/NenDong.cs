using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using UnityEngine.Video;

namespace PhaoHam
{
    /// <summary>Video nền trên một RawImage: menu cảng (nen-*), màn chờ trận (cho-*), bảng kết quả (thang/thua).
    /// Ảnh sẵn có (poster) giữ tới khi khung hình đầu ra; lỗi video → giữ poster. Không tiếng (nhạc do NhacNen lo).
    /// Lặp: chạy vòng. Không lặp: chạy một lần rồi dừng ở khung cuối. Đối tượng ẩn → tạm dừng để không tốn giải mã.</summary>
    public class NenDong : MonoBehaviour
    {
        VideoPlayer vp; RenderTexture rt; RawImage ri; Texture poster;
        static readonly Dictionary<string, VideoClip> kho = new();

        /// <summary>Clip trong Resources/Video (nhớ đệm); null nếu không có.</summary>
        public static VideoClip Clip(string ten)
        {
            if (!kho.TryGetValue(ten, out var c)) kho[ten] = c = Resources.Load<VideoClip>("Video/" + ten);
            return c;
        }

        public static VideoClip ChonClip()
        {
            int h = System.DateTime.Now.Hour;
            string ten = h >= 6 && h < 17 ? "nen-ngay" : h >= 17 && h < 19 ? "nen-hoang-hon" : "nen-dem";
            return Clip(ten) ?? Clip("nen-ngay");
        }

        /// <summary>Tạo RawImage phủ kín <paramref name="cha"/> (cắt theo tỉ lệ clip) + lớp tối phía trên để chữ dễ đọc.
        /// Đặt làm con đầu tiên nên nằm dưới mọi chữ/nút của <paramref name="cha"/>.</summary>
        public static NenDong PhuKin(RectTransform cha, float toi)
        {
            var g = new GameObject("NenVideo", typeof(RectTransform));
            var r = (RectTransform)g.transform; r.SetParent(cha, false); r.SetAsFirstSibling();
            r.anchorMin = r.anchorMax = new Vector2(0.5f, 0.5f);
            var anh = g.AddComponent<RawImage>(); anh.raycastTarget = false; anh.color = new Color(1, 1, 1, 0);
            var fit = g.AddComponent<AspectRatioFitter>();
            fit.aspectMode = AspectRatioFitter.AspectMode.EnvelopeParent; fit.aspectRatio = 16f / 9f;
            if (toi > 0)
            {
                var t = new GameObject("Toi", typeof(RectTransform));
                var tr = (RectTransform)t.transform; tr.SetParent(r, false);   // con của video → luôn vẽ ngay trên video
                tr.anchorMin = Vector2.zero; tr.anchorMax = Vector2.one; tr.offsetMin = tr.offsetMax = Vector2.zero;
                var im = t.AddComponent<Image>(); im.raycastTarget = false; im.color = new Color(0.01f, 0.03f, 0.06f, toi);
            }
            var nd = g.AddComponent<NenDong>(); nd.ri = anh; nd.poster = null;
            return nd;
        }

        public void Gan(RawImage anh, VideoClip clip, bool lap = true)
        {
            ri = anh; poster = anh.texture;
            DoiClip(clip, lap);
        }

        /// <summary>Đổi clip (hoặc chạy lại từ đầu nếu cùng clip).</summary>
        public void DoiClip(VideoClip clip, bool lap = true)
        {
            if (clip == null) return;
            if (vp == null)
            {
                vp = gameObject.AddComponent<VideoPlayer>();
                vp.playOnAwake = false; vp.skipOnDrop = true;
                vp.audioOutputMode = VideoAudioOutputMode.None;
                vp.renderMode = VideoRenderMode.RenderTexture;
                vp.prepareCompleted += v => { if (isActiveAndEnabled) v.Play(); };
                vp.started += _ => { ri.texture = rt; ri.color = Color.white; };
                vp.errorReceived += (_, loi) => { Debug.LogWarning("[NenDong] " + loi); ri.texture = poster; ri.color = poster ? Color.white : Color.clear; };
            }
            if (rt == null || rt.width != (int)clip.width || rt.height != (int)clip.height)
            {
                if (rt != null) rt.Release();
                rt = new RenderTexture((int)clip.width, (int)clip.height, 0) { name = "NenDong" };
                vp.targetTexture = rt;
            }
            vp.isLooping = lap;
            if (vp.clip == clip && vp.isPrepared) { vp.time = 0; if (isActiveAndEnabled) vp.Play(); else canChay = true; return; }
            vp.clip = clip;
            if (isActiveAndEnabled) vp.Prepare();   // đang ẩn: VideoPlayer không chuẩn bị được → để OnEnable lo
            else canChay = true;
        }

        bool canChay;
        void OnEnable()
        {
            if (vp == null || vp.clip == null) return;
            if (canChay || !vp.isPrepared) { canChay = false; vp.time = 0; vp.Prepare(); }
            else if (vp.isLooping || vp.time < vp.length - 0.1) vp.Play();
        }
        void OnDisable() { if (vp != null && vp.isPlaying) vp.Pause(); }
        void OnDestroy() { if (rt != null) rt.Release(); }
    }
}
