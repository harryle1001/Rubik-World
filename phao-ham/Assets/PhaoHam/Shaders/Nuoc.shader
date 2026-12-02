// Nước biển hoạt hình, nhiều tầng:
//  • Hình học: sóng Gerstner theo hướng gió (PC 4 sóng · điện thoại 2), tắt dần theo khoảng cách để lưới không răng cưa,
//    lặng lại quanh thân tàu (vị trí tàu do TheGioi.cs đặt vào _PH_Tau[]).
//  • Pháp tuyến từng điểm ảnh: lại 4 sóng lớn + 3 gợn nhỏ (mờ theo kích thước điểm ảnh → không lấp lóa), gợn mưa (PC).
//  • Phản chiếu trời bằng chính hàm bầu trời (PH_MauTroi) + Fresnel; mặt trời lấp lánh.
//  • Vùng nông (PC): khúc xạ _CameraOpaqueTexture, hấp thụ theo kênh màu, caustics từ texture Gemini.
//  • Bọt: đỉnh sóng (nhiễu texture), sóng vỗ bờ chạy vào (độ sâu), bọt ôm thân tàu + sóng mũi.
// Hàng đợi Transparent-100 để vẽ sau khi URP chép depth/màu (cần Depth Texture; Opaque Texture trên PC).
Shader "PhaoHam/Nuoc"
{
    Properties
    {
        _TexNuoc ("Texture mat nuoc (Gemini)", 2D) = "white" {}
        _MauSau ("Mau sau", Color) = (0.02, 0.30, 0.46, 1)
        _MauNong ("Mau nong", Color) = (0.30, 0.90, 0.86, 1)
        _MauTroi ("Mau troi (du phong)", Color) = (0.80, 0.93, 1, 1)
        _MauBot ("Mau bot", Color) = (1, 1, 1, 1)
        _BienDo ("He so bien do", Float) = 1
        _CoTex ("Kich thuoc o texture (m)", Float) = 42
        _DoSauNong ("Do sau vung nong (m)", Float) = 6.8
        _BeRongBot ("Be rong bot bo (m)", Float) = 1.6
        _DoTrong ("Do trong (m)", Float) = 4.2
        _KhucXa ("Khuc xa", Float) = 0.42
    }
    SubShader
    {
        Tags { "RenderType"="Transparent" "RenderPipeline"="UniversalPipeline" "Queue"="Transparent-100" }
        ZWrite On
        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode"="UniversalForward" }
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile _ PH_THAP
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
            #pragma multi_compile_fragment _ _SHADOWS_SOFT
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"
            #if !defined(PH_THAP)
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareOpaqueTexture.hlsl"
            #endif
            #include "PhaoHamChung.hlsl"

            TEXTURE2D(_TexNuoc); SAMPLER(sampler_TexNuoc);
            CBUFFER_START(UnityPerMaterial)
                float4 _TexNuoc_ST;
                half4 _MauSau, _MauNong, _MauTroi, _MauBot;
                float _BienDo, _CoTex, _DoSauNong, _BeRongBot, _DoTrong, _KhucXa;
            CBUFFER_END

            // tàu: _PH_Tau[i] = (x, z, nửa dài, nửa rộng) · _PH_TauHuong[i] = (mũi x, mũi z, tốc độ 0..1, 0)
            #define PH_TAU_TOI_DA 12
            float4 _PH_Tau[PH_TAU_TOI_DA];
            float4 _PH_TauHuong[PH_TAU_TOI_DA];
            float _PH_SoTau;

            #if defined(PH_THAP)
                #define SO_SONG 2
            #else
                #define SO_SONG 4
            #endif

            // 4 sóng lớn: bước sóng (m), góc lệch so với gió (rad), độ dốc (a·k)
            static const float3 SONG[4] =
            {
                float3(110, 0.0, 0.051), float3(68, 0.45, 0.055), float3(42, -0.62, 0.054), float3(26, 1.0, 0.048)
            };

            struct VaoDinh { float4 pos : POSITION; };
            struct RaDinh
            {
                float4 cs : SV_POSITION;
                float3 ws : TEXCOORD0;      // vị trí sau khi dịch sóng
                float4 xz0 : TEXCOORD1;     // xy: vị trí gốc trên mặt nước · z: độ cao đỉnh sóng chuẩn hóa · w: fog
                float4 sp : TEXCOORD2;
            };

            float2 Xoay(float2 v, float g) { float s = sin(g), c = cos(g); return float2(v.x * c - v.y * s, v.x * s + v.y * c); }

            // Mức lặng sóng quanh các tàu (1 = sóng bình thường, nhỏ = phẳng) + đuôi lặng kéo dài sau tàu.
            float LangQuanhTau(float2 xz)
            {
                float lang = 1;
                int n = (int)_PH_SoTau;
                for (int i = 0; i < n; i++)
                {
                    float4 t = _PH_Tau[i]; float2 f = _PH_TauHuong[i].xy;
                    float2 d = xz - t.xy;
                    float2 q = float2(d.x * f.y - d.y * f.x, dot(d, f));   // (ngang, dọc) trong hệ tàu
                    float dai = q.y < 0 ? t.z * 3.0 : t.z;                // phía sau đuôi: vùng lặng dài gấp 3
                    float e = length(q / float2(t.w * 1.6 + 2.6, dai * 1.16 + 2.6));
                    lang = min(lang, lerp(0.236, 1, smoothstep(0.62, 1.0, e)));
                }
                return lang;
            }

            RaDinh vert(VaoDinh i)
            {
                RaDinh o;
                float3 ws = TransformObjectToWorld(i.pos.xyz);
                float t = _Time.y;
                float2 gio = normalize(_PH_Gio.xy + float2(1e-4, 0));
                float manh = _PH_Gio.z * _BienDo * LangQuanhTau(ws.xz);
                float xa = distance(GetCameraPositionWS().xz, ws.xz);
                float3 p = ws; float dinh = 0, tong = 0;
                [unroll] for (int k = 0; k < SO_SONG; k++)
                {
                    float lam = SONG[k].x;
                    float tat = saturate(1 - (xa - lam * 6) / (lam * 3));     // lưới thưa ở xa → tắt sóng ngắn
                    float doc = SONG[k].z * manh * tat;
                    float2 d = Xoay(gio, SONG[k].y);
                    float kk = 6.28318 / lam, c = sqrt(9.8 / kk);
                    float f = kk * (dot(d, ws.xz) - c * t) + k * 1.618;
                    float a = doc / kk;
                    p += float3(d.x * a * cos(f) * 0.618, a * sin(f), d.y * a * cos(f) * 0.618);
                    dinh += a * sin(f); tong += a;
                }
                o.ws = p;
                o.cs = TransformWorldToHClip(p);
                o.xz0 = float4(ws.xz, tong > 1e-3 ? dinh / tong : 0, ComputeFogFactor(o.cs.z));
                o.sp = ComputeScreenPos(o.cs);
                return o;
            }

            // Bọt quanh thân tàu: ôm mạn, sóng mũi tỏa chữ V ngắn, xoáy sau đuôi. Mạnh theo tốc độ.
            float BotTau(float2 xz, float nhieu)
            {
                float bot = 0;
                int n = (int)_PH_SoTau;
                for (int i = 0; i < n; i++)
                {
                    float4 t = _PH_Tau[i]; float3 h = _PH_TauHuong[i].xyz;
                    float2 d = xz - t.xy;
                    float2 q = float2(d.x * h.y - d.y * h.x, dot(d, h.xy));
                    float e = length(q / float2(t.w, t.z));
                    float om = smoothstep(0.86, 1.0, e) * (1 - smoothstep(1.0, 1.26 + h.z * 0.26, e));
                    float mui = saturate((q.y - t.z * 0.38) / (t.z * 0.62));           // nửa trước → sóng mũi dày
                    float vMui = 0;
                    {   // hai cánh chữ V từ mũi, góc ~19,5°
                        float sau = t.z - q.y;
                        float canh = abs(abs(q.x) - sau * 0.354 - t.w * 0.5);
                        vMui = (1 - smoothstep(0.0, 1.6 + sau * 0.06, canh)) * saturate(sau / 4.2) * saturate(1 - sau / (t.z * 2.6));
                    }
                    float duoi = (1 - smoothstep(t.w * 0.62, t.w * 1.6, abs(q.x))) * saturate((-q.y - t.z * 0.8) / 2.6) * saturate(1 - (-q.y - t.z) / (t.z * 1.6));
                    bot = max(bot, (om * (0.42 + mui) + vMui * 0.86 + duoi * 0.62) * h.z);
                }
                return saturate(bot * (0.62 + nhieu * 0.76));
            }

            half4 frag(RaDinh i) : SV_Target
            {
                float t = _Time.y;
                float3 cam = GetCameraPositionWS();
                float dist = distance(cam, i.ws);
                float3 V = (cam - i.ws) / max(dist, 1e-3);
                float2 xz = i.xz0.xy;
                float2 gio = normalize(_PH_Gio.xy + float2(1e-4, 0));
                float lang = LangQuanhTau(xz);
                float manh = _PH_Gio.z * _BienDo * lang;

                // ── pháp tuyến: độ dốc tổng của sóng lớn + gợn nhỏ (mờ dần khi nhỏ hơn 1 điểm ảnh)
                float2 doc = 0;
                [unroll] for (int k = 0; k < SO_SONG; k++)
                {
                    float lam = SONG[k].x;
                    float2 d = Xoay(gio, SONG[k].y);
                    float kk = 6.28318 / lam, c = sqrt(9.8 / kk);
                    float f = kk * (dot(d, xz) - c * t) + k * 1.618;
                    doc += d * SONG[k].z * manh * cos(f);
                }
                float co = length(fwidth(xz)) + 1e-3;               // cỡ một điểm ảnh trên mặt nước (m)
            #if defined(PH_THAP)
                const int SO_GON = 2;
            #else
                const int SO_GON = 3;
            #endif
                float gonManh = 0.16 * (0.62 + 0.38 * _PH_Gio.z);
                [unroll] for (int g = 0; g < SO_GON; g++)
                {
                    float lam = 10.0 / pow(1.618, g * 1.0);          // 10 / 6,2 / 3,8 m
                    float2 d = Xoay(gio, 0.8 * (g - 1) + 0.3);
                    float kk = 6.28318 / lam;
                    float f = kk * (dot(d, xz) - sqrt(9.8 / kk) * t) + g * 2.6;
                    doc += d * gonManh * cos(f) * saturate(lam / (co * 6) - 1);
                }
            #if !defined(PH_THAP)
                if (_PH_Mua > 0.01)
                {   // gợn tròn của hạt mưa: mỗi ô 1,6 m một vòng lan ra
                    float2 p = xz / 1.6; float2 id = floor(p); float2 fo = frac(p) - 0.5;
                    float ph = frac(t * 0.9 + PH_Bam(id));
                    float2 tam = fo - (float2(PH_Bam(id + 3.1), PH_Bam(id + 7.7)) - 0.5) * 0.5;
                    float r = length(tam); float vong = r - ph * 0.5;
                    float song = sin(vong * 42) * saturate(1 - abs(vong) * 10) * (1 - ph);
                    doc += tam / max(r, 1e-3) * song * 0.36 * _PH_Mua * saturate(1 - co * 4);
                }
            #endif
                float3 n = normalize(float3(-doc.x, 1, -doc.y));

                // ── texture Gemini: 2 lớp cuộn ngược chiều, lệch tỉ lệ φ để không thấy lặp; xa thì về màu trung bình
                float2 uv1 = xz / _CoTex + float2(t * 0.012, t * 0.007) + n.xz * 0.042;
                float2 uv2 = xz / (_CoTex * 1.618) - float2(t * 0.008, -t * 0.011);
                half3 tex = (SAMPLE_TEXTURE2D(_TexNuoc, sampler_TexNuoc, uv1).rgb + SAMPLE_TEXTURE2D(_TexNuoc, sampler_TexNuoc, uv2).rgb) * 0.5;
                float xa = saturate(dist / 680);
                tex = lerp(tex, half3(0.13, 0.62, 0.66), xa * xa);
                half texSang = dot(tex, half3(0.2126, 0.7152, 0.0722));

                Light l = GetMainLight(TransformWorldToShadowCoord(i.ws));
            #if defined(PH_THAP)
                half bongMay = PH_BongMay(i.ws, 1);
            #else
                half bongMay = PH_BongMay(i.ws, 2);
            #endif
                l.shadowAttenuation *= bongMay;                     // bóng mây trôi: tối cả ánh nắng lẫn lấp lánh
                half bong = lerp(0.5, 1, l.shadowAttenuation);
                half3 L = l.direction;
                half3 amb = SampleSH(half3(0, 1, 0));
                half3 anhSang = amb + l.color * saturate(L.y) * bong;

                // ── độ sâu cột nước sau mặt nước (theo tia nhìn)
                float2 suv = i.sp.xy / i.sp.w;
                float zNuoc = i.sp.w;
                float zCanh = LinearEyeDepth(SampleSceneDepth(suv), _ZBufferParams);
                float sau = max(zCanh - zNuoc, 0);

                // màu thân nước (tán xạ) — sâu dần từ ngọc sang lam đậm, có vân texture
                half3 than = lerp(_MauNong.rgb, _MauSau.rgb, 1 - exp(-sau / _DoSauNong));
                than = lerp(than, tex * 1.15, 0.382);
                than *= anhSang * (0.9 + 0.2 * saturate(i.xz0.z * 0.5 + 0.5));

            #if defined(PH_THAP)
                half3 duoiNuoc = than;
                float nong = 1 - saturate(sau / _DoSauNong);
                duoiNuoc = lerp(duoiNuoc, _MauNong.rgb * anhSang * 1.1, nong * 0.618);
            #else
                // khúc xạ: lệch UV theo pháp tuyến, chỉ lấy điểm nằm SAU mặt nước (tránh vệt vật phía trước)
                float2 ruv = suv + n.xz * _KhucXa * 0.06 * saturate(sau / 2.6) / max(zNuoc * 0.02, 1);
                float zR = LinearEyeDepth(SampleSceneDepth(ruv), _ZBufferParams);
                if (zR < zNuoc) { ruv = suv; zR = zCanh; }
                float sauR = max(zR - zNuoc, 0);
                half3 nen = SampleSceneColor(ruv);
                // caustics lên đáy/thân tàu dưới nước: vân sáng của texture Gemini, hai lớp trượt
                float3 pDay = cam + (i.ws - cam) * (zR / zNuoc);
                float duoiMat = max(-pDay.y, 0);
                float2 cuv = pDay.xz / 6.8;
                half c1 = dot(SAMPLE_TEXTURE2D(_TexNuoc, sampler_TexNuoc, cuv + float2(t * 0.026, t * 0.016)).rgb, half3(0.2126, 0.7152, 0.0722));
                half c2 = dot(SAMPLE_TEXTURE2D(_TexNuoc, sampler_TexNuoc, cuv * 1.236 - float2(t * 0.018, -t * 0.022)).rgb, half3(0.2126, 0.7152, 0.0722));
                half caus = smoothstep(0.58, 0.82, (c1 + c2) * 0.5) * saturate(1 - duoiMat / 6.8) * saturate(duoiMat * 2);
                nen *= 1 + caus * 1.618 * l.color * l.shadowAttenuation;
                // hấp thụ theo kênh: đỏ mất nhanh nhất → nước nông ngả ngọc
                half3 truyen = exp(-sauR * half3(0.46, 0.12, 0.09) * (4.2 / _DoTrong));
                half3 duoiNuoc = nen * truyen + than * (1 - truyen);
            #endif

                // ── phản chiếu trời + Fresnel
                float3 R = reflect(-V, n); R.y = max(R.y, 0.02); R = normalize(R);
            #if defined(PH_THAP)
                half3 troi = PH_MauTroi(R, 0, 0);
            #else
                half3 troi = PH_MauTroi(R, 2, 0);
            #endif
                half fres = 0.02 + 0.98 * pow(1 - saturate(dot(n, V)), 5);
                fres = saturate(fres * 1.16);
                half3 col = lerp(duoiNuoc, troi, fres);

                // ánh sáng xuyên đỉnh sóng khi nhìn ngược mặt trời
                half xuyen = pow(saturate(dot(V, -L)), 4) * saturate(i.xz0.z) * 0.36;
                col += _MauNong.rgb * l.color * xuyen * bong;

                // ── mặt trời: vệt phản chiếu sắc + lấp lánh
                float3 H = normalize(L + V);
                half nh = saturate(dot(n, H));
                half spec = pow(nh, 1024) * 4.2 + pow(nh, 68) * 0.1;
            #if !defined(PH_THAP)
                float2 pl = xz * 2.6 + t * float2(0.42, -0.26);
                float3 nl = normalize(n + float3(PH_Nhieu(pl) - 0.5, 0, PH_Nhieu(pl + 17.3) - 0.5) * 0.236);
                spec += pow(saturate(dot(nl, H)), 2618) * 26 * saturate(1 - co * 2);   // hạt lấp lánh (bloom bắt sáng)
            #endif
                col += l.color * spec * l.shadowAttenuation * (1 - _PH_May * 0.62);

                // ── bọt: đỉnh sóng · bờ · tàu
                half nhieuBot = saturate((texSang - 0.42) * 2.6);
                float botDinh = smoothstep(0.42, 1.0, i.xz0.z + (nhieuBot - 0.5) * 0.618) * smoothstep(0.62, 1.62, _PH_Gio.z * _BienDo) * (1 - xa);
                float botBo = 1 - saturate(sau / _BeRongBot);
                float vungBo = 1 - saturate(sau / (_DoSauNong * 0.618));
                float songBo = smoothstep(0.62, 1.0, sin(sau * 2.6 - t * 1.618 + nhieuBot * 2.6)) * vungBo;  // sóng chạy vào bờ
                botBo = saturate(botBo * (0.62 + 0.38 * sin(t * 2.6 + (xz.x + xz.y) * 0.618)) + songBo * 0.62);
                float botT = BotTau(xz, nhieuBot);
                float bot = saturate(botDinh * 0.62 + botBo * 0.86 + botT);
                half3 mauBot = _MauBot.rgb * (amb + l.color * saturate(dot(n, L)) * bong);
                col = lerp(col, mauBot, bot);

                col = MixFog(col, i.xz0.w);
                return half4(col, 1);
            }
            ENDHLSL
        }
    }
}
