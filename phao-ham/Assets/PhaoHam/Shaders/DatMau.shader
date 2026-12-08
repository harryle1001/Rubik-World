// Đất/cây/đá/cỏ/phao: màu theo đỉnh (vertex color), sáng kiểu Lambert + ánh trời, có bóng.
// Kênh alpha của màu đỉnh = mức lay theo gió (0 đứng yên · 1 ngọn lá dừa): cỏ và lá dừa đung đưa theo _PH_Gio,
// bóng đổ lay cùng (ShadowCaster riêng). Mưa → sẫm ướt.
Shader "PhaoHam/DatMau"
{
    Properties { _Sang ("Do sang", Float) = 1 }
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" "Queue"="Geometry" }
        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        #include "PhaoHamChung.hlsl"
        CBUFFER_START(UnityPerMaterial) float _Sang; CBUFFER_END

        // dịch đỉnh theo gió: lắc chậm + rung nhanh, lệch pha theo vị trí để từng cây/bụi cỏ không đồng bộ
        float3 Lay(float3 ws, float w)
        {
            float t = _Time.y;
            float pha = dot(ws.xz, float2(0.13, 0.17));
            float manh = _PH_Gio.z;
            float lac = sin(t * 1.618 * manh + pha) * 0.62 + sin(t * 4.236 + pha * 2.6) * 0.16;
            float3 d = float3(_PH_Gio.x, 0, _PH_Gio.y);
            return ws + (d * (0.42 + lac) + float3(0, -0.16 * abs(lac), 0)) * w * manh * 0.618;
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
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            struct A { float4 pos : POSITION; float3 n : NORMAL; float4 c : COLOR; };
            struct V { float4 cs : SV_POSITION; float3 ws : TEXCOORD0; float3 n : TEXCOORD1; float4 c : COLOR; float fog : TEXCOORD2; float may : TEXCOORD3; };
            V vert(A i)
            {
                V o; o.ws = Lay(TransformObjectToWorld(i.pos.xyz), i.c.a); o.cs = TransformWorldToHClip(o.ws);
                o.n = TransformObjectToWorldNormal(i.n); o.c = i.c; o.fog = ComputeFogFactor(o.cs.z);
                o.may = PH_BongMay(o.ws, 1);   // bóng mây trôi — tính theo đỉnh (rẻ, vật trang trí nhỏ hơn đốm mây nhiều)
                return o;
            }
            half4 frag(V i, bool truoc : SV_IsFrontFace) : SV_Target
            {
                float3 n = normalize(i.n) * (truoc ? 1 : -1);
                Light l = GetMainLight(TransformWorldToShadowCoord(i.ws));
                l.shadowAttenuation *= i.may;
                half nl = saturate(dot(n, l.direction));
                half3 alb = i.c.rgb * lerp(1, 0.72, _PH_Mua);
                half3 col = alb * (SampleSH(n) + l.color * nl * l.shadowAttenuation) * _Sang;
                // lá mỏng: ánh sáng xuyên qua khi nhìn ngược nắng
                float3 v = normalize(GetCameraPositionWS() - i.ws);
                col += alb * l.color * pow(saturate(dot(v, -l.direction)), 4) * i.c.a * 0.42 * l.shadowAttenuation;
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
            float3 _LightDirection;
            float3 _LightPosition;
            struct A { float4 pos : POSITION; float3 n : NORMAL; float4 c : COLOR; };
            float4 vert(A i) : SV_POSITION
            {
                float3 ws = Lay(TransformObjectToWorld(i.pos.xyz), i.c.a);
                float3 nw = TransformObjectToWorldNormal(i.n);
            #if defined(_CASTING_PUNCTUAL_LIGHT_SHADOW)
                float3 huong = normalize(_LightPosition - ws);
            #else
                float3 huong = _LightDirection;
            #endif
                float4 cs = TransformWorldToHClip(ApplyShadowBias(ws, nw, huong));
            #if UNITY_REVERSED_Z
                cs.z = min(cs.z, UNITY_NEAR_CLIP_VALUE);
            #else
                cs.z = max(cs.z, UNITY_NEAR_CLIP_VALUE);
            #endif
                return cs;
            }
            half4 frag() : SV_Target { return 0; }
            ENDHLSL
        }
        // depth / depth-normals lay cùng ForwardLit → khớp prepass (SSAO), bọt bờ nước, hạt mềm
        Pass
        {
            Name "DepthOnly"
            Tags { "LightMode"="DepthOnly" }
            ZWrite On ColorMask R
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            struct A { float4 pos : POSITION; float4 c : COLOR; };
            float4 vert(A i) : SV_POSITION { return TransformWorldToHClip(Lay(TransformObjectToWorld(i.pos.xyz), i.c.a)); }
            half frag() : SV_Target { return 0; }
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
            struct A { float4 pos : POSITION; float3 n : NORMAL; float4 c : COLOR; };
            struct V { float4 cs : SV_POSITION; float3 n : TEXCOORD0; };
            V vert(A i)
            {
                V o; o.cs = TransformWorldToHClip(Lay(TransformObjectToWorld(i.pos.xyz), i.c.a));
                o.n = TransformObjectToWorldNormal(i.n); return o;
            }
            half4 frag(V i) : SV_Target { return half4(NormalizeNormalPerPixel(i.n), 0); }
            ENDHLSL
        }
    }
}
