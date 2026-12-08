// Hiệu ứng ánh sáng cộng (không chiếu sáng) cho cảnh vật, CanhVat.cs điều khiển _CuongDo theo thời tiết:
//  _Kieu 0 — cầu vồng: dải cung, uv.x chạy dọc cung (0..1), uv.y ngang dải (0 trong/tím → 1 ngoài/đỏ).
//            Không bị sương xóa (ở rất xa), mờ hai chân cung; mặt biển ghi depth nên phần dưới chân trời tự bị che.
//  _Kieu 1 — chùm sáng hải đăng: uv.x dọc chùm (0 ở đèn → 1 ở ngọn), uv.y ngang chùm; nhạt dần theo chiều dài.
//  _Kieu 2 — quầng đèn: tấm quay mặt về camera, uv tâm (0,5; 0,5).
Shader "RubikWorld/PhuTrong"
{
    Properties
    {
        _Mau ("Mau", Color) = (1, 0.92, 0.7, 1)
        _Kieu ("Kieu", Float) = 0
        _CuongDo ("Cuong do", Float) = 0
    }
    SubShader
    {
        Tags { "Queue"="Transparent" "RenderType"="Transparent" "RenderPipeline"="UniversalPipeline" "IgnoreProjector"="True" }
        Blend One One
        ZWrite Off
        Cull Off
        Pass
        {
            Tags { "LightMode"="UniversalForward" }
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            CBUFFER_START(UnityPerMaterial) half4 _Mau; float _Kieu, _CuongDo; CBUFFER_END
            struct A { float4 pos : POSITION; float2 uv : TEXCOORD0; };
            struct V { float4 cs : SV_POSITION; float2 uv : TEXCOORD0; float fog : TEXCOORD1; };
            V vert(A i)
            {
                V o; float3 ws = TransformObjectToWorld(i.pos.xyz);
                o.cs = TransformWorldToHClip(ws); o.uv = i.uv; o.fog = ComputeFogFactor(o.cs.z); return o;
            }
            half4 frag(V i) : SV_Target
            {
                if (_CuongDo <= 0.001) discard;
                half3 c;
                if (_Kieu < 0.5)
                {
                    // phổ: ngoài đỏ → trong tím (hue 0 → 0,78)
                    float h = (1 - i.uv.y) * 0.78;
                    half3 pho = saturate(half3(abs(h * 6 - 3) - 1, 2 - abs(h * 6 - 2), 2 - abs(h * 6 - 4)));
                    float ngang = smoothstep(0, 0.16, i.uv.y) * smoothstep(1, 0.84, i.uv.y);
                    float doc = pow(saturate(sin(i.uv.x * 3.14159)), 0.618);
                    c = pho * ngang * doc * 0.618;
                    return half4(c * _CuongDo, 0);
                }
                if (_Kieu < 1.5)
                {
                    float doc = pow(1 - saturate(i.uv.x), 1.618);
                    float ngang = 1 - abs(i.uv.y * 2 - 1); ngang *= ngang;
                    c = _Mau.rgb * doc * ngang;
                }
                else
                {
                    float r = length(i.uv - 0.5) * 2;
                    float g = saturate(1 - r); g = g * g * (0.382 + 0.618 * g);
                    c = _Mau.rgb * g;
                }
                c *= _CuongDo;
                return half4(MixFogColor(c, half3(0, 0, 0), i.fog), 0);
            }
            ENDHLSL
        }
    }
}
