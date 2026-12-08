using UnityEngine;
using UnityEngine.UI;
using UnityEngine.Video;

namespace PhaoHam
{
    /// <summary>Video phủ toàn màn: intro (Resources/Video/intro, 25,7 s) lúc mở game, vao-tran (8 s) khi vào trận.
    /// Chạm / bấm phím bất kỳ để bỏ qua; hết video hoặc bỏ qua → mờ đi 424 ms rồi tự huỷ. Nhạc nền tắt trong lúc chiếu.</summary>
    public class IntroVideo : MonoBehaviour
    {
        VideoPlayer vp; RenderTexture rt; CanvasGroup cg; Text goiY;
        float t, tTat = -1;
        const float MoDi = 0.424f;

        public static void Chay(Transform canvas, string ten = "intro")
        {
            var clip = Resources.Load<VideoClip>("Video/" + ten);
            if (clip == null) return;
            var cu = canvas.Find("Intro"); if (cu != null) Destroy(cu.gameObject);   // không chồng hai video
            var g = new GameObject("Intro", typeof(RectTransform));
            var r = (RectTransform)g.transform; r.SetParent(canvas, false); r.SetAsLastSibling();
            r.anchorMin = Vector2.zero; r.anchorMax = Vector2.one; r.offsetMin = r.offsetMax = Vector2.zero;
            g.AddComponent<IntroVideo>().Dung(clip);
        }

        void Dung(VideoClip clip)
        {
            cg = gameObject.AddComponent<CanvasGroup>();
            var den = gameObject.AddComponent<Image>(); den.color = Color.black;   // chặn chạm xuống menu
            gameObject.AddComponent<Button>().onClick.AddListener(Tat);

            var a = new GameObject("Hinh", typeof(RectTransform)); var ar = (RectTransform)a.transform; ar.SetParent(transform, false);
            ar.anchorMin = ar.anchorMax = new Vector2(0.5f, 0.5f);
            var ri = a.AddComponent<RawImage>(); ri.raycastTarget = false; ri.color = Color.black;
            var fit = a.AddComponent<AspectRatioFitter>();
            fit.aspectMode = AspectRatioFitter.AspectMode.EnvelopeParent; fit.aspectRatio = clip.width / (float)clip.height;

            var c = new GameObject("GoiY", typeof(RectTransform)); var cr = (RectTransform)c.transform; cr.SetParent(transform, false);
            cr.anchorMin = new Vector2(1, 0); cr.anchorMax = new Vector2(1, 0); cr.pivot = new Vector2(1, 0);
            cr.anchoredPosition = new Vector2(-42, 26); cr.sizeDelta = new Vector2(420, 42);
            goiY = c.AddComponent<Text>(); goiY.font = Font.CreateDynamicFontFromOSFont(new[] { "Segoe UI", "Roboto", "Noto Sans", "Arial" }, 26);
            goiY.fontSize = 26; goiY.alignment = TextAnchor.LowerRight; goiY.raycastTarget = false;
            goiY.text = Game.LaDienThoai ? "Chạm để bỏ qua" : "Bấm phím bất kỳ để bỏ qua"; goiY.color = new Color(1, 1, 1, 0);

            rt = new RenderTexture((int)clip.width, (int)clip.height, 0) { name = "Intro" };
            vp = gameObject.AddComponent<VideoPlayer>();
            vp.playOnAwake = false; vp.isLooping = false; vp.skipOnDrop = true;
            vp.renderMode = VideoRenderMode.RenderTexture; vp.targetTexture = rt; vp.clip = clip;
            vp.audioOutputMode = VideoAudioOutputMode.Direct;
            vp.SetDirectAudioVolume(0, Mathf.Clamp01(CaiDat.AmNhac + 0.382f));
            vp.prepareCompleted += v => v.Play();
            vp.started += _ => { ri.texture = rt; ri.color = Color.white; };
            vp.loopPointReached += _ => Tat();
            vp.errorReceived += (_, loi) => { Debug.LogWarning("[Intro] " + loi); Tat(); };
            vp.Prepare();
            NhacNen.I?.Giam(0f);
        }

        void Tat()
        {
            if (tTat >= 0) return;
            tTat = 0;
            NhacNen.I?.Giam(false);
        }

        void Update()
        {
            float dt = Time.unscaledDeltaTime;
            t += dt;
            if (t > 1 && tTat < 0) goiY.color = new Color(1, 1, 1, Mathf.Min(0.618f, (t - 1) / 0.686f * 0.618f));
            if (tTat < 0 && t > 0.262f && (UnityEngine.InputSystem.Keyboard.current?.anyKey.wasPressedThisFrame ?? false)) Tat();
            if (tTat >= 0)
            {
                tTat += dt;
                cg.alpha = 1 - tTat / MoDi;
                if (vp != null) vp.SetDirectAudioVolume(0, cg.alpha * Mathf.Clamp01(CaiDat.AmNhac + 0.382f));
                if (tTat >= MoDi) Destroy(gameObject);
            }
        }

        void OnDestroy() { if (rt != null) rt.Release(); }
    }
}
