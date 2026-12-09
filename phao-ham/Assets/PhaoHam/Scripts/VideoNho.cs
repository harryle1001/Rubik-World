using UnityEngine;
using UnityEngine.UI;
using UnityEngine.Video;

namespace PhaoHam
{
    /// <summary>Ô video nhỏ trong trận (chiem-vung khi đội mình chiếm vùng): trượt vào mép phải ở đường 0,618,
    /// chạy một lần không tiếng, hết clip thì mờ đi 424 ms rồi tự huỷ. Không chặn chạm/chuột.</summary>
    public class VideoNho : MonoBehaviour
    {
        VideoPlayer vp; RenderTexture rt; CanvasGroup cg; RectTransform r;
        float t, tTat = -1;
        const float Vao = 0.262f, MoDi = 0.424f, Rong = 426, Cao = 240;

        public static void Chay(Transform canvas, string ten, string chu)
        {
            var clip = NenDong.Clip(ten);
            if (clip == null) return;
            var cu = canvas.Find("VideoNho"); if (cu != null) Destroy(cu.gameObject);
            var g = new GameObject("VideoNho", typeof(RectTransform));
            g.transform.SetParent(canvas, false);
            g.AddComponent<VideoNho>().Dung(clip, chu);
        }

        void Dung(VideoClip clip, string chu)
        {
            r = (RectTransform)transform;
            r.anchorMin = r.anchorMax = new Vector2(1, 0.618f); r.pivot = new Vector2(1, 0.5f);
            r.sizeDelta = new Vector2(Rong, Cao); r.anchoredPosition = new Vector2(Rong, 0);
            cg = gameObject.AddComponent<CanvasGroup>(); cg.blocksRaycasts = false; cg.interactable = false; cg.alpha = 0;
            var vien = gameObject.AddComponent<Image>(); vien.color = new Color(1f, 0.82f, 0.25f); vien.raycastTarget = false;   // viền vàng 3 px

            var a = new GameObject("Hinh", typeof(RectTransform)); var ar = (RectTransform)a.transform; ar.SetParent(transform, false);
            ar.anchorMin = Vector2.zero; ar.anchorMax = Vector2.one; ar.offsetMin = new Vector2(3, 3); ar.offsetMax = new Vector2(-3, -3);
            var ri = a.AddComponent<RawImage>(); ri.raycastTarget = false; ri.color = Color.black;

            var c = new GameObject("Chu", typeof(RectTransform)); var cr = (RectTransform)c.transform; cr.SetParent(transform, false);
            cr.anchorMin = new Vector2(0, 0); cr.anchorMax = new Vector2(1, 0); cr.pivot = new Vector2(0.5f, 0);
            cr.anchoredPosition = new Vector2(0, 10); cr.sizeDelta = new Vector2(-26, 42);
            var tx = c.AddComponent<Text>(); tx.font = Font.CreateDynamicFontFromOSFont(new[] { "Segoe UI", "Roboto", "Noto Sans", "Arial" }, 26);
            tx.fontSize = 26; tx.fontStyle = FontStyle.Bold; tx.alignment = TextAnchor.LowerCenter; tx.raycastTarget = false;
            tx.color = new Color(1f, 0.82f, 0.25f); tx.text = chu;
            c.AddComponent<Shadow>().effectColor = new Color(0, 0, 0, 0.62f);

            rt = new RenderTexture((int)clip.width, (int)clip.height, 0) { name = "VideoNho" };
            vp = gameObject.AddComponent<VideoPlayer>();
            vp.playOnAwake = false; vp.isLooping = false; vp.skipOnDrop = true;
            vp.audioOutputMode = VideoAudioOutputMode.None;
            vp.renderMode = VideoRenderMode.RenderTexture; vp.targetTexture = rt; vp.clip = clip;
            vp.prepareCompleted += v => v.Play();
            vp.started += _ => { ri.texture = rt; ri.color = Color.white; };
            vp.loopPointReached += _ => Tat();
            vp.errorReceived += (_, loi) => { Debug.LogWarning("[VideoNho] " + loi); Tat(); };
            vp.Prepare();
        }

        void Tat() { if (tTat < 0) tTat = 0; }

        void Update()
        {
            float dt = Time.unscaledDeltaTime;
            t += dt;
            float k = Mathf.Clamp01(t / Vao); k = 1 - (1 - k) * (1 - k);
            r.anchoredPosition = new Vector2(Mathf.Lerp(Rong, -26, k), 0);
            if (tTat < 0) cg.alpha = k;
            else
            {
                tTat += dt;
                cg.alpha = 1 - tTat / MoDi;
                if (tTat >= MoDi) Destroy(gameObject);
            }
            if (t > 9.6f) Tat();   // an toàn: clip treo thì vẫn tự tắt
        }

        void OnDestroy() { if (rt != null) rt.Release(); }
    }
}
