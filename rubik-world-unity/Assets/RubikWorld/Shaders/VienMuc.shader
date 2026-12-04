// Viền mực kiểu hoạt hình (chỉ khi _RW_Toon = 1): vẽ toàn màn hình trước hậu kỳ, dò cạnh theo độ sâu (bóng dáng)
// và pháp tuyến (nếp gấp góc nhà, mái). Nét dày 1 điểm ảnh, mờ dần từ 34 → 144 m, bỏ qua bầu trời.
// Màu mực #3d2b3f (tím nâu, chi-dao-nghe-thuat.md) trộn với màu gốc để nét không đen kịt.
// Gắn qua FullScreenPassRendererFeature trên renderer PC (Editor/XayDung.cs).
Shader "RubikWorld/VienMuc"
{
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }
        ZWrite Off Cull Off ZTest Always
        Pass
        {
            Name "VienMuc"
            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.core/Runtime/Utilities/Blit.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareNormalsTexture.hlsl"
            float _RW_Toon;

            half4 frag(Varyings i) : SV_Target
            {
                float2 uv = i.texcoord;
                half4 c = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv);
                if (_RW_Toon < 0.5) return c;
                float raw = SampleSceneDepth(uv);
            #if UNITY_REVERSED_Z
                if (raw <= 1e-6) return c;               // trời
            #else
                if (raw >= 1 - 1e-6) return c;
            #endif
                float d0 = LinearEyeDepth(raw, _ZBufferParams);
                float2 px = 1.0 / _ScreenParams.xy;
                float3 n0 = SampleSceneNormals(uv);
                float la0 = SAMPLE_TEXTURE2D_X(_CameraNormalsTexture, sampler_PointClamp, uv).a;   // 1 = lá/cỏ
                float canhSau = 0, canhPhap = 0;
                float2 o[4] = { float2(px.x, 0), float2(-px.x, 0), float2(0, px.y), float2(0, -px.y) };
                [unroll] for (int k = 0; k < 4; k++)
                {
                    if (la0 > 0.5 && SAMPLE_TEXTURE2D_X(_CameraNormalsTexture, sampler_PointClamp, uv + o[k]).a > 0.5) continue;   // giữa hai lá: không viền
                    float d = LinearEyeDepth(SampleSceneDepth(uv + o[k]), _ZBufferParams);
                    canhSau = max(canhSau, saturate((d - d0) / (d0 * 0.0618 + 0.1) - 0.382));   // chỉ vẽ phía vật gần (không nét đôi)
                    float3 n = SampleSceneNormals(uv + o[k]);
                    canhPhap = max(canhPhap, saturate((1 - dot(n0, n) - 0.236) * 2.618));
                }
                float xa = 1 - smoothstep(34, 144, d0);
                float canh = saturate(max(canhSau, canhPhap * 0.786)) * xa;
                half3 muc = lerp(half3(0.24, 0.17, 0.25), c.rgb * 0.382, 0.382);
                return half4(lerp(c.rgb, muc, canh * 0.86), c.a);
            }
            ENDHLSL
        }
    }
}
