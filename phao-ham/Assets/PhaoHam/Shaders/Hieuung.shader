// Shader không chiếu sáng cho hiệu ứng. _Kieu:
//  0 hạt sáng (cộng: lửa, tia lửa) · 1 hạt khói/hơi nước (mờ, cuộn, nhuốm màu trời) · 2 vệt (mờ theo bề ngang)
//  3 đơn sắc · 4 vệt bọt đuôi tàu (TrailRenderer) · 5 hạt mưa (kéo dài) · 6 bọt nổi (mảng bọt nằm trên mặt nước)
// Hạt mềm: mờ dần khi chạm đảo/tàu (đọc depth) và khi chạm mặt nước (_MemDo, mét).
// Chế độ hòa trộn đặt qua _SrcBlend/_DstBlend/_ZWrite trên từng vật liệu.
Shader "PhaoHam/HieuUng"
{
    Properties
    {
        _Mau ("Mau", Color) = (1, 1, 1, 1)
        _Kieu ("Kieu", Float) = 1
        _MemDo ("Hat mem (m)", Float) = 0
        _SrcBlend ("Src", Float) = 5
        _DstBlend ("Dst", Float) = 10
        _ZWrite ("ZWrite", Float) = 0
    }
    SubShader
    {
        Tags { "Queue"="Transparent" "RenderType"="Transparent" "RenderPipeline"="UniversalPipeline" "IgnoreProjector"="True" }
        Blend [_SrcBlend] [_DstBlend]
        ZWrite [_ZWrite]
        Cull Off
        Pass
        {
            Tags { "LightMode"="UniversalForward" }
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"
            #include "PhaoHamChung.hlsl"
            CBUFFER_START(UnityPerMaterial) half4 _Mau; float _Kieu, _MemDo, _SrcBlend, _DstBlend, _ZWrite; CBUFFER_END
            struct A { float4 pos : POSITION; float4 c : COLOR; float2 uv : TEXCOORD0; };
            struct V { float4 cs : SV_POSITION; float4 c : COLOR; float2 uv : TEXCOORD0; float fog : TEXCOORD1; float3 ws : TEXCOORD2; float4 sp : TEXCOORD3; };
            V vert(A i)
            {
                V o; o.ws = TransformObjectToWorld(i.pos.xyz); o.cs = TransformWorldToHClip(o.ws);
                o.c = i.c * _Mau; o.uv = i.uv; o.fog = ComputeFogFactor(o.cs.z); o.sp = ComputeScreenPos(o.cs); return o;
            }

            // mờ dần khi hạt cắt qua vật đục (đảo, tàu) → không thấy đường cắt cứng
            float Mem(V i)
            {
                if (_MemDo <= 0) return 1;
                float z = LinearEyeDepth(SampleSceneDepth(i.sp.xy / i.sp.w), _ZBufferParams);
                return saturate((z - i.sp.w) / _MemDo);
            }

            half4 frag(V i) : SV_Target
            {
                float2 q = i.uv - 0.5;
                float tron = saturate(1 - length(q) * 2);
                if (_Kieu < 0.5)
                {   // lửa: lõi trắng nóng, viền theo màu hạt
                    float a = tron * tron;
                    half3 c = i.c.rgb + pow(tron, 3) * 0.62;
                    a *= Mem(i) * saturate((i.ws.y + 0.6) / 1.6);
                    return half4(MixFogColor(c * i.c.a * a, half3(0, 0, 0), i.fog), 0);
                }
                if (_Kieu < 1.5)
                {   // khói/hơi nước: viền cuộn (nhiễu), mặt trên sáng hơn, nhuốm ánh trời & nắng
                    float n = PH_Nhieu(i.uv * 4.2 + 1.7) * 0.62 + PH_Nhieu(i.uv * 9.7) * 0.38;
                    float a = smoothstep(0.0, 0.62, tron - (n - 0.5) * 0.42);
                    half3 sang = saturate(SampleSH(half3(0, 1, 0)) * 0.618 + _MainLightColor.rgb * 0.382);
                    half3 c = i.c.rgb * sang * lerp(0.86, 1.08, n);
                    a *= Mem(i) * saturate((i.ws.y + 0.2) / max(_MemDo, 0.3));
                    return half4(MixFog(c, i.fog), i.c.a * a);
                }
                if (_Kieu < 2.5) { float a = saturate((1 - abs(i.uv.y - 0.5) * 2) * 1.618); return half4(i.c.rgb, i.c.a * a); }
                if (_Kieu < 3.5) return half4(i.c.rgb, 1);
                if (_Kieu < 4.5)
                {   // vệt bọt đuôi tàu: hai mép xoáy trắng + lõi sủi, rã thành đốm về cuối (uv.x: 0 đầu → 1 cuối)
                    float ngang = 1 - abs(i.uv.y - 0.5) * 2;
                    float t = _Time.y;
                    float n = PH_Nhieu(i.ws.xz * 0.42 + t * 0.16) * 0.62 + PH_Nhieu(i.ws.xz * 1.3 - t * 0.26) * 0.38;
                    float mep = smoothstep(0.0, 0.26, ngang) * (1 - smoothstep(0.26, 0.62, ngang) * 0.5);
                    float ra = smoothstep(0.3 + i.uv.x * 0.42, 0.62 + i.uv.x * 0.26, n);
                    float a = mep * ra * Mem(i);
                    half3 sang = saturate(SampleSH(half3(0, 1, 0)) + _MainLightColor.rgb * 0.618);
                    return half4(MixFog(i.c.rgb * sang, i.fog), i.c.a * a);
                }
                if (_Kieu < 5.5)
                {   // hạt mưa: sợi mảnh, sáng theo màu trời
                    float a = saturate(1 - abs(q.x) * 2) * saturate(1 - abs(q.y) * 2);
                    half3 sang = saturate(SampleSH(half3(0, 1, 0)) * 1.2);
                    return half4(MixFog(i.c.rgb * sang, i.fog), i.c.a * a);
                }
                {   // bọt nổi: mảng trắng rỗ, viền mềm
                    float n = PH_Nhieu(i.uv * 5.2 + i.c.a * 2.6) * 0.62 + PH_Nhieu(i.uv * 13) * 0.38;
                    float a = smoothstep(0.0, 0.42, tron) * smoothstep(0.36, 0.62, n + tron * 0.26) * Mem(i);
                    half3 sang = saturate(SampleSH(half3(0, 1, 0)) + _MainLightColor.rgb * 0.618);
                    return half4(MixFog(i.c.rgb * sang, i.fog), i.c.a * a);
                }
            }
            ENDHLSL
        }
    }
}
