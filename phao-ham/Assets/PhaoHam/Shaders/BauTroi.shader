// Bầu trời: ảnh 360° do Gemini vẽ (xoay rất chậm) + nhuộm theo thời tiết + lớp mây thủ tục trôi theo gió
// + đĩa mặt trời đúng hướng đèn chính + chân trời tan vào sương. PC: mây 4 tầng nhiễu · điện thoại (PH_THAP): 2 tầng.
Shader "PhaoHam/BauTroi"
{
    Properties
    {
        _PH_TexTroi ("Anh troi 360 (Gemini)", 2D) = "white" {}
    }
    SubShader
    {
        Tags { "Queue"="Background" "RenderType"="Background" "RenderPipeline"="UniversalPipeline" "PreviewType"="Skybox" }
        Cull Off ZWrite Off
        Pass
        {
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile _ PH_THAP
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "PhaoHamChung.hlsl"

            struct VaoDinh { float4 pos : POSITION; };
            struct RaDinh { float4 cs : SV_POSITION; float3 huong : TEXCOORD0; };

            RaDinh vert(VaoDinh i)
            {
                RaDinh o;
                o.cs = TransformObjectToHClip(i.pos.xyz);
                o.huong = i.pos.xyz;
                return o;
            }

            half4 frag(RaDinh i) : SV_Target
            {
                float3 d = normalize(i.huong);
            #if defined(PH_THAP)
                half3 c = PH_MauTroi(d, 2, 1.6);
            #else
                half3 c = PH_MauTroi(d, 4, 6.8);
            #endif
                return half4(c, 1);
            }
            ENDHLSL
        }
    }
}
