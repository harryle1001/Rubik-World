// Đất đảo: chiếu 3 mặt (triplanar) 3 texture do Gemini vẽ — cát (gần mặt nước), cỏ (mặt bằng), đá (dốc).
// Trộn theo độ cao thế giới và độ dốc pháp tuyến, có viền cát ướt sẫm sát nước. Nhận bóng, đổ bóng.
// PC: thêm lớp texture thứ hai ở tỉ lệ φ² trộn theo nhiễu lớn → không thấy ô lặp khi nhìn xa; ướt sẫm khi mưa;
// vệt ướt sát mép nước nhấp nhô theo nhịp sóng vỗ. Điện thoại (PH_THAP): một lớp.
Shader "RubikWorld/Dao"
{
    Properties
    {
        _Co ("Co", 2D) = "white" {}
        _Cat ("Cat", 2D) = "white" {}
        _Da ("Da", 2D) = "white" {}
        _CoTex ("Kich thuoc o texture (m)", Float) = 16
        _CaoCat ("Do cao het cat (m)", Float) = 3.2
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
            #pragma multi_compile_fog
            #pragma multi_compile _ PH_THAP
            #pragma multi_compile _ _ADDITIONAL_LIGHTS_VERTEX _ADDITIONAL_LIGHTS
            #pragma multi_compile _ _CLUSTER_LIGHT_LOOP
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "RWChung.hlsl"
            #include "RWDen.hlsl"
            TEXTURE2D(_Co); SAMPLER(sampler_Co);
            TEXTURE2D(_Cat); SAMPLER(sampler_Cat);
            TEXTURE2D(_Da); SAMPLER(sampler_Da);
            CBUFFER_START(UnityPerMaterial) float4 _Co_ST, _Cat_ST, _Da_ST; float _CoTex, _CaoCat; CBUFFER_END
            struct A { float4 pos : POSITION; float3 n : NORMAL; };
            struct V { float4 cs : SV_POSITION; float3 ws : TEXCOORD0; float3 n : TEXCOORD1; float fog : TEXCOORD2; };

            half3 Tri(TEXTURE2D_PARAM(tx, ss), float3 p, float3 w)
            {
                return SAMPLE_TEXTURE2D(tx, ss, p.zy).rgb * w.x + SAMPLE_TEXTURE2D(tx, ss, p.xz).rgb * w.y + SAMPLE_TEXTURE2D(tx, ss, p.xy).rgb * w.z;
            }

            V vert(A i)
            {
                V o; o.ws = TransformObjectToWorld(i.pos.xyz); o.cs = TransformWorldToHClip(o.ws);
                o.n = TransformObjectToWorldNormal(i.n); o.fog = ComputeFogFactor(o.cs.z); return o;
            }

            half4 frag(V i) : SV_Target
            {
                float3 n = normalize(i.n);
                float3 w = pow(abs(n), 4); w /= (w.x + w.y + w.z);
                float3 p = i.ws / _CoTex;
                half3 co = Tri(TEXTURE2D_ARGS(_Co, sampler_Co), p, w);
                half3 cat = Tri(TEXTURE2D_ARGS(_Cat, sampler_Cat), p * 0.618, w);
                half3 da = Tri(TEXTURE2D_ARGS(_Da, sampler_Da), p * 0.618, w);
            #if !defined(PH_THAP)
                // lớp thứ hai to gấp φ², trộn theo nhiễu ~42 m → phá ô lặp
                float tron = smoothstep(0.3, 0.7, PH_Nhieu(i.ws.xz / 42));
                co = lerp(co, Tri(TEXTURE2D_ARGS(_Co, sampler_Co), p * 0.382 + 0.5, w), tron * 0.5);
                da = lerp(da, Tri(TEXTURE2D_ARGS(_Da, sampler_Da), p * 0.236 + 0.3, w), tron * 0.5);
                co *= 0.9 + 0.2 * PH_Nhieu(i.ws.xz / 10);   // loang màu cỏ
            #endif
                float nhieu = sin(i.ws.x * 0.13) * sin(i.ws.z * 0.17) * 0.8;        // mép cát–cỏ gợn tự nhiên
                float kCat = 1 - smoothstep(_CaoCat - 0.8, _CaoCat + 0.8, i.ws.y + nhieu);
                float kDa = smoothstep(0.82, 0.62, n.y);                            // dốc → đá
                half3 alb = lerp(co, cat, kCat);
                alb = lerp(alb, da, kDa * (1 - kCat * 0.5));
                float song = 0.26 * sin(_Time.y * 1.618 + (i.ws.x + i.ws.z) * 0.042);   // mép ướt dâng/rút theo sóng vỗ
                float uot = 1 - saturate((i.ws.y - song + 0.4) / 1.2);
                uot = max(uot, _PH_Mua * 0.62);                                     // mưa: cả đảo sẫm ướt
                alb *= lerp(1, 0.62, uot);
                Light l = GetMainLight(TransformWorldToShadowCoord(i.ws));
            #if defined(PH_THAP)
                l.shadowAttenuation *= PH_BongMay(i.ws, 1);
            #else
                l.shadowAttenuation *= PH_BongMay(i.ws, 2);
            #endif
                half3 col = alb * (RW_ToonToi(SampleSH(n)) + l.color * RW_ToonBac(saturate(dot(n, l.direction)) * l.shadowAttenuation) + RW_DenPhu(i.ws, n, i.cs, 0.1));
                // ánh bóng nhẹ của bề mặt ướt
                float3 v = normalize(GetCameraPositionWS() - i.ws);
                col += l.color * pow(saturate(dot(n, normalize(l.direction + v))), 68) * uot * 0.42 * l.shadowAttenuation;
                return half4(MixFog(col, i.fog), 1);
            }
            ENDHLSL
        }
        UsePass "Universal Render Pipeline/Lit/SHADOWCASTER"
        UsePass "Universal Render Pipeline/Lit/DEPTHONLY"
        UsePass "Universal Render Pipeline/Lit/DEPTHNORMALS"
    }
}
