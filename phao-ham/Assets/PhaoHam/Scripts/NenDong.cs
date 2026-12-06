using UnityEngine;
using UnityEngine.UI;
using UnityEngine.Video;

namespace PhaoHam
{
    /// <summary>Nền động menu cảng: clip Veo lặp liền (Resources/Video/nen-ngay | nen-hoang-hon | nen-dem),
    /// chọn theo giờ trên máy. Ảnh keyart giữ làm poster tới khi khung hình video đầu tiên ra; lỗi video → giữ poster.
    /// Video không tiếng (nhạc do NhacNen lo). Menu ẩn (vào trận) → tạm dừng để không tốn giải mã.</summary>
    public class NenDong : MonoBehaviour
    {
        VideoPlayer vp; RenderTexture rt; RawImage ri; Texture poster;

        public static VideoClip ChonClip()
        {
            int h = System.DateTime.Now.Hour;
            string ten = h >= 6 && h < 17 ? "nen-ngay" : h >= 17 && h < 19 ? "nen-hoang-hon" : "nen-dem";
            var c = Resources.Load<VideoClip>("Video/" + ten);
            return c != null ? c : Resources.Load<VideoClip>("Video/nen-ngay");
        }

        public void Gan(RawImage anh, VideoClip clip)
        {
            ri = anh; poster = anh.texture;
            rt = new RenderTexture((int)clip.width, (int)clip.height, 0) { name = "NenDong" };
            vp = gameObject.AddComponent<VideoPlayer>();
            vp.playOnAwake = false; vp.isLooping = true; vp.skipOnDrop = true;
            vp.audioOutputMode = VideoAudioOutputMode.None;
            vp.renderMode = VideoRenderMode.RenderTexture; vp.targetTexture = rt;
            vp.clip = clip;
            vp.prepareCompleted += v => { if (isActiveAndEnabled) v.Play(); };
            vp.started += _ => { ri.texture = rt; ri.color = Color.white; };
            vp.errorReceived += (_, loi) => { Debug.LogWarning("[NenDong] " + loi); ri.texture = poster; };
            vp.Prepare();
        }

        void OnEnable() { if (vp != null && vp.isPrepared) vp.Play(); }
        void OnDisable() { if (vp != null && vp.isPlaying) vp.Pause(); }
        void OnDestroy() { if (rt != null) rt.Release(); }
    }
}
