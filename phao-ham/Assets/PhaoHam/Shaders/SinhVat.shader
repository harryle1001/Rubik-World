// Sinh vật biển: màu theo đỉnh (vertex color) × _MauGoc, sáng nửa-Lambert + ánh trời + viền sáng + đốm bóng da ướt.
// Uốn thân khi bơi bằng shader đỉnh (không cần xương): mũi ở +Z (z = +_DaiThan/2), đuôi ở −Z.
//   lệch = _BienDo·L·s²·sin(2π·_SoSong·s − _TanSo·t + _Pha),  s = 0 ở mũi … 1 ở đuôi
//   _Truc = 0: uốn ngang (cá mập, megalodon — đuôi đứng) · 1: uốn dọc (cá heo, cá voi — đuôi nằm ngang)
// Tham số đặt riêng từng con qua MaterialPropertyBlock.
Shader "PhaoHam/SinhVat"
{
    Properties
    {
        _MauGoc ("Mau goc", Color) = (1, 1, 1, 1)
        _DaiThan ("Dai than (m)", Float) = 6.8
        _BienDo ("Bien do uon (phan L)", Float) = 0.062
        _TanSo ("Tan so (rad/s)", Float) = 4.2
        _SoSong ("So song tren than", Float) = 0.618
        _Pha ("Pha", Float) = 0
        _Truc ("Truc uon 0 ngang 1 doc", Float) = 0
        _VienSang ("Vien sang", Float) = 0.16
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" "Queue"="Geometry" }
        HLSLINCLUDE
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            CBUFFER_START(UnityPerMaterial)
                half4 _MauGoc;
                float _DaiThan, _BienDo, _TanSo, _SoSong, _Pha, _Truc, _VienSang;
            CBUFFER_END

            float3 Uon(float3 p)
            {
                float L = max(_DaiThan, 0.01);
                float s = saturate((L * 0.5 - p.z) / L);
                float lech = _BienDo * L * s * s * sin(6.28318 * _SoSong * s - _TanSo * _Time.y + _Pha);
                p.x += lech * (1 - _Truc);
                p.y += lech * _Truc;
                return p;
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
            struct V { float4 cs : SV_POSITION; float3 ws : TEXCOORD0; float3 n : TEXCOORD1; float4 c : COLOR; float fog : TEXCOORD2; };
            V vert(A i)
            {
                V o;
                o.ws = TransformObjectToWorld(Uon(i.pos.xyz));
                o.cs = TransformWorldToHClip(o.ws);
                o.n = TransformObjectToWorldNormal(i.n);
                o.c = i.c * _MauGoc;
                o.fog = ComputeFogFactor(o.cs.z);
                return o;
            }
            half4 frag(V i) : SV_Target
            {
                float3 n = normalize(i.n);
                float3 v = normalize(GetWorldSpaceViewDir(i.ws));
                Light l = GetMainLight(TransformWorldToShadowCoord(i.ws));
                half nl = saturate(dot(n, l.direction) * 0.618 + 0.382);           // nửa-Lambert: mềm kiểu hoạt hình
                half vien = pow(1 - saturate(dot(n, v)), 2.618) * _VienSang;       // viền sáng
                half3 h = normalize(l.direction + v);
                half bong = pow(saturate(dot(n, h)), 68) * 0.382 * l.shadowAttenuation;   // da ướt bóng loáng
                half3 col = i.c.rgb * (SampleSH(n) * 0.618 + l.color * nl * lerp(0.618, 1, l.shadowAttenuation)) + vien + l.color * bong;
                return half4(MixFog(col, i.fog), 1);
            }
            ENDHLSL
        }

        Pass
        {
            Name "ShadowCaster"
            Tags { "LightMode"="ShadowCaster" }
            ZWrite On ColorMask 0
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            float3 _LightDirection;
            struct A { float4 pos : POSITION; float3 n : NORMAL; };
            float4 vert(A i) : SV_POSITION
            {
                float3 ws = TransformObjectToWorld(Uon(i.pos.xyz));
                float3 n = TransformObjectToWorldNormal(i.n);
                float4 cs = TransformWorldToHClip(ApplyShadowBias(ws, n, _LightDirection));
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

        Pass
        {
            Name "DepthOnly"
            Tags { "LightMode"="DepthOnly" }
            ZWrite On ColorMask R
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            struct A { float4 pos : POSITION; };
            float4 vert(A i) : SV_POSITION { return TransformObjectToHClip(Uon(i.pos.xyz)); }
            half4 frag() : SV_Target { return 0; }
            ENDHLSL
        }
    }
}
