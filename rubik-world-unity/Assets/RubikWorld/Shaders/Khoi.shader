// Kiến trúc (trường, nhà, bùng binh, đường, tượng): MỘT vật liệu cho mọi công trình → gộp mesh, ít draw call.
//  • Màu: màu đỉnh (rgb, tuyến tính) × ô vân trong atlas 4×2 (_Atlas): uv0 = toạ độ vân (m / cỡ ô, lặp bằng frac),
//    uv1.x = số ô (0 trắng · 1 vữa · 2 ngói · 3 lát đá · 4 nhựa đường · 5 gỗ · 6 gạch · 7 đá mài).
//    Lấy mẫu bằng đạo hàm của uv0 (không bị đường nối mip khi frac nhảy), vân nhạt dần 34 → 55 m (chống moiré).
//  • uv1.y = kiểu phát sáng: 0 không · 1 kính cửa sổ (ban ngày phản chiếu trời, đêm sáng vàng ấm #ffd98a)
//    · 2 bóng đèn (sáng khi _RW_Dem > 0) · 3 sticker Rubik (bóng nhẹ như nhựa).
//  • Ánh sáng: nắng + bóng + bóng mây + ánh trời (SH) + đèn phụ (Forward / Forward+) + sương.
Shader "RubikWorld/Khoi"
{
    Properties
    {
        _Atlas ("Atlas van (4x2)", 2D) = "white" {}
        _VanManh ("Do dam van", Float) = 1
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" "Queue"="Geometry" }
        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode"="UniversalForward" }
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
            #pragma multi_compile_fragment _ _SHADOWS_SOFT
            #pragma multi_compile _ _ADDITIONAL_LIGHTS_VERTEX _ADDITIONAL_LIGHTS
            #pragma multi_compile _ _CLUSTER_LIGHT_LOOP
            #pragma multi_compile_fragment _ _SCREEN_SPACE_OCCLUSION
            #pragma multi_compile_fog
            #pragma multi_compile _ PH_THAP
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "RWChung.hlsl"
            #include "RWDen.hlsl"
            TEXTURE2D(_Atlas); SAMPLER(sampler_Atlas);
            CBUFFER_START(UnityPerMaterial) float4 _Atlas_ST; float _VanManh; CBUFFER_END

            struct A { float4 pos : POSITION; float3 n : NORMAL; float4 c : COLOR; float2 uv : TEXCOORD0; float2 uv1 : TEXCOORD1; };
            struct V { float4 cs : SV_POSITION; float3 ws : TEXCOORD0; float3 n : TEXCOORD1; float4 c : COLOR; float2 uv : TEXCOORD2; float3 k : TEXCOORD3; };

            V vert(A i)
            {
                V o; o.ws = TransformObjectToWorld(i.pos.xyz); o.cs = TransformWorldToHClip(o.ws);
                o.n = TransformObjectToWorldNormal(i.n); o.c = i.c; o.uv = i.uv;
                o.k = float3(i.uv1, ComputeFogFactor(o.cs.z));
                return o;
            }

            half4 frag(V i) : SV_Target
            {
                float3 n = normalize(i.n);
                float3 cam = GetCameraPositionWS();
                float dist = distance(cam, i.ws);
                float3 v = (cam - i.ws) / max(dist, 1e-3);
                // ── ô vân trong atlas
                float o = floor(i.k.x + 0.5);
                float2 goc = float2(fmod(o, 4), floor(o / 4)) / float2(4, 2);
                float2 duv = frac(i.uv) / float2(4, 2) * 0.992 + 0.002;
                float2 dx = ddx(i.uv) / float2(4, 2), dy = ddy(i.uv) / float2(4, 2);
                half3 van = SAMPLE_TEXTURE2D_GRAD(_Atlas, sampler_Atlas, goc + duv, dx, dy).rgb;
                float mo = smoothstep(34, 55, dist);
                van = lerp(van, dot(van, half3(0.333, 0.333, 0.334)).xxx * 0.5 + 0.41, mo * 0.62);
                van = lerp(1, van, _VanManh);
                half3 alb = i.c.rgb * van;
                float kieu = i.k.y;

                Light l = GetMainLight(TransformWorldToShadowCoord(i.ws));
            #if defined(PH_THAP)
                l.shadowAttenuation *= PH_BongMay(i.ws, 1);
            #else
                l.shadowAttenuation *= PH_BongMay(i.ws, 2);
            #endif
                half ao = 1;
            #if defined(_SCREEN_SPACE_OCCLUSION)
                AmbientOcclusionFactor aof = GetScreenSpaceAmbientOcclusion(GetNormalizedScreenSpaceUV(i.cs));
                ao = aof.indirectAmbientOcclusion;
                l.shadowAttenuation *= aof.directAmbientOcclusion;
            #endif
                if (_RW_GoLoi > 0.5) return half4(l.shadowAttenuation, saturate(dot(n, l.direction)), l.distanceAttenuation, 1);
                half nl = saturate(dot(n, l.direction));
                half kNang = RW_ToonBac(nl * l.shadowAttenuation);
                half3 sang = RW_ToonToi(SampleSH(n) * ao) + l.color * kNang + RW_DenPhu(i.ws, n, i.cs, 0.05) + RW_ToonVien(n, v, l.color, kNang);
                half3 col = alb * sang;
                // bóng nhẹ chung (vữa, đá) + bóng nhựa sticker
                float3 h = normalize(l.direction + v);
                half bong = kieu > 2.5 ? 0.42 : 0.06;
                half mu = kieu > 2.5 ? 89 : 21;
                col += l.color * pow(saturate(dot(n, h)), mu) * bong * l.shadowAttenuation;

                if (kieu > 0.5 && kieu < 1.5)
                {   // kính: phản chiếu trời theo Fresnel (ngày) → sáng vàng ấm (đêm), mỗi ô một độ sáng khác nhau
                    float3 r = reflect(-v, n); r.y = abs(r.y) * 0.62 + 0.04;
                    half3 troi = PH_MauTroi(normalize(r), 0, 0);
                    half fr = 0.12 + 0.62 * pow(1 - saturate(dot(n, v)), 3);
                    col = lerp(col, troi, fr * (1 - _RW_Dem * 0.8));
                    col += l.color * pow(saturate(dot(n, h)), 233) * 2.6 * l.shadowAttenuation;
                    float ngau = PH_Bam(floor(i.ws.xz * 0.4 + i.ws.y * 0.29));
                    half bat = ngau < 0.786 ? 1 : 0.1;
                    col += half3(1.0, 0.70, 0.32) * (1.618 + ngau) * bat * _RW_Dem;
                }
                else if (kieu > 1.5 && kieu < 2.5)
                {
                    col += i.c.rgb * (0.26 + _RW_Dem * 6.8);
                }
                col = MixFog(col, i.k.z);
                return half4(col, 1);
            }
            ENDHLSL
        }
        UsePass "Universal Render Pipeline/Lit/SHADOWCASTER"
        UsePass "Universal Render Pipeline/Lit/DEPTHONLY"
        UsePass "Universal Render Pipeline/Lit/DEPTHNORMALS"
    }
}
