// Nước biển hoạt hình: sóng Gerstner (đỉnh) + texture mặt nước do Gemini vẽ cuộn 2 lớp,
// nước nông sáng ngọc và viền bọt trắng nơi chạm đảo/tàu (đọc depth texture), phản chiếu trời Fresnel, nhận bóng.
// Đặt ở hàng đợi Transparent để vẽ sau khi URP chép depth (cần "Depth Texture" bật trong URP asset).
Shader "PhaoHam/Nuoc"
{
    Properties
    {
        _TexNuoc ("Texture mat nuoc (Gemini)", 2D) = "white" {}
        _MauSau ("Mau sau", Color) = (0.02, 0.30, 0.46, 1)
        _MauNong ("Mau nong", Color) = (0.30, 0.90, 0.86, 1)
        _MauTroi ("Mau troi", Color) = (0.80, 0.93, 1, 1)
        _MauBot ("Mau bot", Color) = (1, 1, 1, 1)
        _BienDo ("He so bien do", Float) = 1
        _CoTex ("Kich thuoc o texture (m)", Float) = 42
        _DoSauNong ("Do sau vung nong (m)", Float) = 6.8
        _BeRongBot ("Be rong bot bo (m)", Float) = 1.6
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
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
            #pragma multi_compile_fragment _ _SHADOWS_SOFT
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"

            TEXTURE2D(_TexNuoc); SAMPLER(sampler_TexNuoc);
            CBUFFER_START(UnityPerMaterial)
                float4 _TexNuoc_ST;
                half4 _MauSau, _MauNong, _MauTroi, _MauBot;
                float _BienDo, _CoTex, _DoSauNong, _BeRongBot;
            CBUFFER_END

            struct A { float4 pos : POSITION; };
            struct V
            {
                float4 cs : SV_POSITION; float3 ws : TEXCOORD0; float3 tg : TEXCOORD1; float3 bn : TEXCOORD2;
                float h : TEXCOORD3; float fog : TEXCOORD4; float4 sp : TEXCOORD5;
            };

            float3 Song(float2 xz, float2 d, float doc, float bs, float t, inout float3 tg, inout float3 bn)
            {
                float k = 6.28318 / bs;
                float c = sqrt(9.8 / k);
                d = normalize(d);
                float f = k * (dot(d, xz) - c * t);
                float a = doc / k;
                float s = sin(f), co = cos(f);
                tg += float3(-d.x * d.x * doc * s, d.x * doc * co, -d.x * d.y * doc * s);
                bn += float3(-d.x * d.y * doc * s, d.y * doc * co, -d.y * d.y * doc * s);
                return float3(d.x * a * co, a * s, d.y * a * co);
            }

            V vert(A i)
            {
                V o;
                float3 ws = TransformObjectToWorld(i.pos.xyz);
                float t = _Time.y;
                float3 tg = float3(1, 0, 0), bn = float3(0, 0, 1);
                float3 p = ws;
                p += Song(ws.xz, float2(1, 0.618), 0.10 * _BienDo, 68, t, tg, bn);
                p += Song(ws.xz, float2(-0.382, 1), 0.08 * _BienDo, 42, t, tg, bn);
                p += Song(ws.xz, float2(0.618, -0.8), 0.06 * _BienDo, 26, t, tg, bn);
                o.ws = p; o.tg = tg; o.bn = bn; o.h = p.y;
                o.cs = TransformWorldToHClip(p);
                o.fog = ComputeFogFactor(o.cs.z);
                o.sp = ComputeScreenPos(o.cs);
                return o;
            }

            half4 frag(V i) : SV_Target
            {
                float t = _Time.y;
                float3 n = normalize(cross(i.bn, i.tg));
                float2 q = i.ws.xz * 0.26;
                n = normalize(n + float3(sin(q.x * 1.618 + t * 1.3) * 0.06, 0, cos(q.y * 1.3 - t * 1.1) * 0.06));

                // texture Gemini: 2 lớp cuộn ngược chiều, lệch tỉ lệ φ để không thấy lặp
                float2 uv1 = i.ws.xz / _CoTex + float2(t * 0.012, t * 0.007);
                float2 uv2 = i.ws.xz / (_CoTex * 1.618) - float2(t * 0.008, -t * 0.011);
                half3 tex = (SAMPLE_TEXTURE2D(_TexNuoc, sampler_TexNuoc, uv1).rgb + SAMPLE_TEXTURE2D(_TexNuoc, sampler_TexNuoc, uv2).rgb) * 0.5;
                // xa camera thì texture nhạt dần về màu trung bình (tránh sọc lặp ở chân trời)
                float xa = saturate(distance(GetCameraPositionWS(), i.ws) / 680);
                tex = lerp(tex, half3(0.13, 0.62, 0.66), xa * xa);

                // độ sâu nước tại điểm này (khoảng cách từ mặt nước tới vật bên dưới, theo hướng nhìn)
                float2 suv = i.sp.xy / i.sp.w;
                float sau = LinearEyeDepth(SampleSceneDepth(suv), _ZBufferParams) - i.sp.w;
                float nong = 1 - saturate(sau / _DoSauNong);
                float bot = 1 - saturate(sau / _BeRongBot);
                bot *= 0.6 + 0.4 * sin(t * 2.6 + (i.ws.x + i.ws.z) * 0.618);   // bọt bờ lấp lánh

                float3 v = normalize(GetCameraPositionWS() - i.ws);
                Light l = GetMainLight(TransformWorldToShadowCoord(i.ws));
                float bongDo = lerp(0.618, 1, l.shadowAttenuation);
                float fres = 0.03 + 0.62 * pow(1 - saturate(dot(n, v)), 5);
                float caoThap = saturate(i.h * 0.6 + 0.5);

                half3 nen = lerp(_MauSau.rgb, tex * 1.15, 0.618);
                nen = lerp(nen, _MauNong.rgb, nong * 0.618);
                nen *= (SampleSH(n) * 0.5 + l.color * saturate(dot(n, l.direction)) * 0.62 + 0.18) * bongDo;
                nen *= 0.9 + 0.2 * caoThap;
                half3 col = lerp(nen, _MauTroi.rgb, fres);
                float3 r = reflect(-l.direction, n);
                col += l.color * pow(saturate(dot(r, v)), 268) * 2.6 * l.shadowAttenuation;
                float botSong = smoothstep(0.7, 1.15, i.h) * (1 - xa);
                col = lerp(col, _MauBot.rgb, saturate(botSong * 0.5 + bot * 0.85));
                col = MixFog(col, i.fog);
                return half4(col, 1);
            }
            ENDHLSL
        }
    }
}
