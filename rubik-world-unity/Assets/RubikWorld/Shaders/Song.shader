// Mọi thứ "sống" trên đảo, một shader ba kiểu (_Kieu):
//  0 CÂY  — thân + tán lá. Màu đỉnh rgb, alpha = trọng số lay (0 gốc → 1 ngọn). uv0 = UV lá (cắt alpha),
//           uv1 = (1 lá / 0 thân, độ che AO), uv2 = gốc cây xz (pha lay riêng từng cây). Lá: bọc sáng + xuyên sáng.
//  1 CỎ   — bụi cỏ + hoa gộp theo ô 16 m. uv2 = gốc bụi xz; lay theo cơn gió lướt qua, gốc sẫm, ngọn sáng.
//  2 NGƯỜI — người đi bộ / đạp xe: uv1 = (bộ phận, độ cao khớp). 1/2 chân trái/phải · 3/4 tay trái/phải.
//           _Pha (rad, tăng theo quãng đường), _Di (0 đứng → 1 đi), _Dap (1 = ngồi đạp xe) đặt qua MaterialPropertyBlock.
// Có ShadowCaster / DepthOnly / DepthNormals biến dạng giống hệt (bóng và SSAO lay theo lá, theo bước chân).
Shader "RubikWorld/Song"
{
    Properties
    {
        _BaseMap ("La (alpha)", 2D) = "white" {}
        _Kieu ("Kieu 0 cay 1 co 2 nguoi", Float) = 0
        _Cat ("Nguong cat alpha", Float) = 0.5
        _XuyenSang ("Xuyen sang la", Float) = 0.42
        _Pha ("Pha buoc", Float) = 0
        _Di ("Dang di", Float) = 0
        _Dap ("Dap xe", Float) = 0
        [Enum(UnityEngine.Rendering.CullMode)] _Cull ("Cull", Float) = 0
    }
    SubShader
    {
        Tags { "RenderType"="TransparentCutout" "RenderPipeline"="UniversalPipeline" "Queue"="AlphaTest" }
        Cull [_Cull]
        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        #include "RWChung.hlsl"
        TEXTURE2D(_BaseMap); SAMPLER(sampler_BaseMap);
        CBUFFER_START(UnityPerMaterial)
            float4 _BaseMap_ST; float _Kieu, _Cat, _XuyenSang, _Pha, _Di, _Dap, _Cull;
        CBUFFER_END

        struct A { float4 pos : POSITION; float3 n : NORMAL; float4 c : COLOR; float2 uv : TEXCOORD0; float2 uv1 : TEXCOORD1; float2 uv2 : TEXCOORD2; };

        float3 XoayX(float3 p, float y0, float z0, float g)
        {
            float s = sin(g), c = cos(g); float2 q = float2(p.y - y0, p.z - z0);
            return float3(p.x, y0 + q.x * c - q.y * s, z0 + q.x * s + q.y * c);
        }

        // biến dạng chung cho mọi pass: trả về vị trí thế giới, xoay pháp tuyến theo khớp (người)
        float3 BienDang(A i, inout float3 nOS)
        {
            float3 p = i.pos.xyz;
            if (_Kieu > 1.5)
            {
                float bp = floor(i.uv1.x + 0.5), y0 = i.uv1.y, g = 0;
                float s = sin(_Pha);
                if (_Dap > 0.5)
                {   // ngồi đạp: đùi gập ~ 1,1 rad, chân quay vòng lệch pha π; tay vươn tới ghi đông
                    if (bp == 1) g = -1.1 + sin(_Pha) * 0.55;
                    else if (bp == 2) g = -1.1 - sin(_Pha) * 0.55;
                    else if (bp > 2.5) g = -1.0;
                }
                else
                {
                    float bien = 0.618 * _Di;
                    if (bp == 1) g = s * bien;
                    else if (bp == 2) g = -s * bien;
                    else if (bp == 3) g = -s * bien * 0.786;
                    else if (bp == 4) g = s * bien * 0.786;
                    p.y += abs(cos(_Pha)) * 0.042 * _Di;                       // nhún theo bước
                }
                if (bp > 0.5) { p = XoayX(p, y0, 0, g); nOS = XoayX(nOS, 0, 0, g); }
                return TransformObjectToWorld(p);
            }
            float3 ws = TransformObjectToWorld(p);
            float3 goc = float3(i.uv2.x, 0, i.uv2.y);
            if (_Kieu > 0.5)
            {   // cỏ: lay mềm; thấp dần về gốc ở mép vùng hiện cỏ (không bật ra đột ngột). uv1.y = chiều cao lá cỏ
                ws += RW_Lay(ws, goc, i.c.a, 0.16) * 0.62;
                float xa = distance(GetCameraPositionWS().xz, goc.xz);
                float k = saturate((_RW_CoXa - xa) / (_RW_CoXa * 0.236 + 1e-3));
                ws.y -= (1 - k) * i.uv1.y * i.c.a;
            }
            else
                ws += RW_Lay(ws, goc, i.c.a, i.uv1.x > 0.5 ? 0.062 : 0.0) * 0.382;   // cây: thân đung đưa, lá rung
            return ws;
        }
        ENDHLSL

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
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "RWDen.hlsl"
            struct V { float4 cs : SV_POSITION; float3 ws : TEXCOORD0; float3 n : TEXCOORD1; float4 c : COLOR; float4 uv : TEXCOORD2; float fog : TEXCOORD3; };
            V vert(A i)
            {
                V o; float3 nOS = i.n;
                o.ws = BienDang(i, nOS);
                o.cs = TransformWorldToHClip(o.ws);
                o.n = TransformObjectToWorldNormal(nOS);
                o.c = i.c; o.uv = float4(i.uv, i.uv1); o.fog = ComputeFogFactor(o.cs.z);
                return o;
            }
            half4 frag(V i, bool truoc : SV_IsFrontFace) : SV_Target
            {
                half3 alb = i.c.rgb;
                half ao = 1, wrap = 0.1, xuyen = 0;
                float3 n = normalize(i.n);
                if (_Kieu < 0.5)
                {
                    if (i.uv.z > 0.5)
                    {   // lá: cắt alpha, vân lá nhân màu, bọc sáng + xuyên sáng
                        half4 t = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv.xy);
                        clip(t.a - _Cat);
                        alb *= t.rgb;
                        wrap = 0.618; xuyen = _XuyenSang;
                    }
                    ao = i.uv.w;
                }
                else if (_Kieu < 1.5)
                {   // cỏ: pháp tuyến ngả về phía trên (đồng màu với mặt đất), gốc sẫm
                    n = normalize(lerp(float3(0, 1, 0), n * (truoc ? 1 : -1), 0.236));
                    ao = lerp(0.42, 1.0, saturate(i.c.a * 1.618));
                    wrap = 0.382; xuyen = 0.26;
                }
                else { n *= truoc ? 1 : -1; wrap = 0.236; }

                Light l = GetMainLight(TransformWorldToShadowCoord(i.ws));
            #if defined(PH_THAP)
                l.shadowAttenuation *= PH_BongMay(i.ws, 1);
            #else
                l.shadowAttenuation *= PH_BongMay(i.ws, 2);
            #endif
            #if defined(_SCREEN_SPACE_OCCLUSION)
                AmbientOcclusionFactor aof = GetScreenSpaceAmbientOcclusion(GetNormalizedScreenSpaceUV(i.cs));
                ao *= aof.indirectAmbientOcclusion;
            #endif
                float3 v = normalize(GetCameraPositionWS() - i.ws);
                half nl = saturate((dot(n, l.direction) + wrap) / (1 + wrap));
                half kNang = RW_ToonBac(nl * l.shadowAttenuation);
                half3 sang = RW_ToonToi(SampleSH(n) * ao) + l.color * kNang + RW_ToonVien(n, v, l.color, kNang) * (_Kieu > 1.5 ? 1.6 : 0.6);
                sang += l.color * pow(saturate(dot(v, -l.direction)), 4) * xuyen * l.shadowAttenuation;
                sang += RW_DenPhu(i.ws, n, i.cs, wrap);
                half3 col = alb * sang;
                if (_Kieu > 1.5)
                {   // da / vải: bóng mềm
                    float3 h = normalize(l.direction + v);
                    col += l.color * pow(saturate(dot(n, h)), 34) * 0.1 * l.shadowAttenuation;
                }
                return half4(MixFog(col, i.fog), 1);
            }
            ENDHLSL
        }
        Pass
        {
            Name "ShadowCaster"
            Tags { "LightMode"="ShadowCaster" }
            ZWrite On ZTest LEqual ColorMask 0
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_vertex _ _CASTING_PUNCTUAL_LIGHT_SHADOW
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"
            float3 _LightDirection; float3 _LightPosition;
            struct V { float4 cs : SV_POSITION; float3 uv : TEXCOORD0; };
            V vert(A i)
            {
                V o; float3 nOS = i.n;
                float3 ws = BienDang(i, nOS);
                float3 nws = TransformObjectToWorldNormal(nOS);
            #if defined(_CASTING_PUNCTUAL_LIGHT_SHADOW)
                float3 L = normalize(_LightPosition - ws);
            #else
                float3 L = _LightDirection;
            #endif
                float4 cs = TransformWorldToHClip(ApplyShadowBias(ws, nws, L));
            #if UNITY_REVERSED_Z
                cs.z = min(cs.z, UNITY_NEAR_CLIP_VALUE);
            #else
                cs.z = max(cs.z, UNITY_NEAR_CLIP_VALUE);
            #endif
                o.cs = cs; o.uv = float3(i.uv, i.uv1.x);
                return o;
            }
            half4 frag(V i) : SV_Target
            {
                if (_Kieu < 0.5 && i.uv.z > 0.5) clip(SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv.xy).a - _Cat);
                return 0;
            }
            ENDHLSL
        }
        Pass
        {
            Name "DepthOnly"
            Tags { "LightMode"="DepthOnly" }
            ZWrite On ColorMask R
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            struct V { float4 cs : SV_POSITION; float3 uv : TEXCOORD0; };
            V vert(A i) { V o; float3 nOS = i.n; o.cs = TransformWorldToHClip(BienDang(i, nOS)); o.uv = float3(i.uv, i.uv1.x); return o; }
            half frag(V i) : SV_Target
            {
                if (_Kieu < 0.5 && i.uv.z > 0.5) clip(SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv.xy).a - _Cat);
                return 0;
            }
            ENDHLSL
        }
        Pass
        {
            Name "DepthNormals"
            Tags { "LightMode"="DepthNormals" }
            ZWrite On
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            struct V { float4 cs : SV_POSITION; float3 uv : TEXCOORD0; float3 n : TEXCOORD1; };
            V vert(A i)
            {
                V o; float3 nOS = i.n;
                o.cs = TransformWorldToHClip(BienDang(i, nOS));
                o.n = TransformObjectToWorldNormal(nOS); o.uv = float3(i.uv, i.uv1.x); return o;
            }
            half4 frag(V i, bool truoc : SV_IsFrontFace) : SV_Target
            {
                // lá: vẫn ghi độ sâu (che cành phía sau) nhưng đánh dấu alpha = 1 → VienMuc chỉ vẽ viền ở rìa tán,
                // không vẽ nguệch ngoạc giữa các tấm lá (chống "rằn rằn")
                bool la = _Kieu < 0.5 && i.uv.z > 0.5;
                if (la) clip(SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, i.uv.xy).a - _Cat);
                float3 n = normalize(i.n) * (truoc ? 1 : -1);
                if (_Kieu > 0.5 && _Kieu < 1.5) n = float3(0, 1, 0);       // cỏ không làm SSAO lốm đốm
                return half4(n, la || (_Kieu > 0.5 && _Kieu < 1.5) ? 1 : 0);
            }
            ENDHLSL
        }
    }
}
