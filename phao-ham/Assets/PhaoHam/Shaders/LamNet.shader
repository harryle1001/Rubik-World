// Làm nét nhẹ toàn màn hình (chỉ PC): unsharp-mask 5 điểm, kẹp trong khoảng sáng của các điểm lân cận
// để không sinh viền trắng. Chạy sau hậu kỳ qua FullScreenPassRendererFeature (XayDung thêm vào PC_Renderer).
Shader "PhaoHam/LamNet"
{
    Properties { _DoNet ("Do net", Float) = 0.26 }
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }
        ZWrite Off ZTest Always Cull Off Blend Off
        Pass
        {
            Name "LamNet"
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.core/Runtime/Utilities/Blit.hlsl"
            float _DoNet;

            half4 frag(Varyings i) : SV_Target
            {
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
                float2 uv = i.texcoord;
                float2 px = 1.0 / _ScreenParams.xy;
                half3 c = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv).rgb;
                half3 a = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv + float2(px.x, 0)).rgb;
                half3 b = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv - float2(px.x, 0)).rgb;
                half3 d = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv + float2(0, px.y)).rgb;
                half3 e = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv - float2(0, px.y)).rgb;
                half3 net = c + (c * 4 - a - b - d - e) * _DoNet;
                half3 lo = min(c, min(min(a, b), min(d, e)));
                half3 hi = max(c, max(max(a, b), max(d, e)));
                return half4(clamp(net, lo, hi), 1);
            }
            ENDHLSL
        }
    }
}
