// Sinh vật cảnh (hải âu, cá chuồn): vẽ hàng loạt bằng GPU instancing (Graphics.RenderMeshInstanced, CanhVat.cs).
// Màu theo đỉnh (rgb, tuyến tính); alpha đỉnh = trọng số vỗ cánh/vây (0 thân → 1 đầu cánh).
// Cánh vỗ lên xuống theo sin, pha lệch theo vị trí từng con (đọc từ ma trận instance) → không con nào đồng bộ.
// _Luon = 1: lúc vỗ lúc lượn (hải âu) · 0: vỗ đều (vây cá chuồn rung nhanh, biên độ nhỏ).
// Không đổ bóng (vật nhỏ, xa) — chỉ có pass Depth/DepthNormals để SSAO và hạt mềm không lỗi.
Shader "PhaoHam/CanhVat"
{
    Properties
    {
        _TocDo ("Toc do vo (rad/s)", Float) = 6.8
        _BienDo ("Bien do vo (m)", Float) = 0.62
        _Luon ("Luon xen ke (0..1)", Float) = 1
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" "Queue"="Geometry" }
        Cull Off
        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        #include "PhaoHamChung.hlsl"
        CBUFFER_START(UnityPerMaterial) float _TocDo, _BienDo, _Luon; CBUFFER_END

        // dịch đỉnh cánh trong không gian vật thể; trả về vị trí thế giới, n = pháp tuyến đã nghiêng theo cánh
        float3 Vo(float3 p, float w, inout float3 n)
        {
            float3 goc = float3(UNITY_MATRIX_M._m03, UNITY_MATRIX_M._m13, UNITY_MATRIX_M._m23);
            float pha = dot(goc, float3(0.37, 0.11, 0.29));
            float t = _Time.y;
            float vo = lerp(1, saturate(sin(t * 0.42 + pha) * 1.618 + 0.382), _Luon);   // hải âu: vài giây vỗ, vài giây lượn
            float s = sin(t * _TocDo + pha * 6.8);
            p.y += (s * vo + w * 0.26) * w * _BienDo;                                   // đầu cánh cong vút nhẹ khi lượn
            n.x -= sign(p.x) * s * w * 0.62 * vo;
            n = normalize(n);
            return TransformObjectToWorld(p);
        }
        ENDHLSL
        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode"="UniversalForward" }
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_instancing
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            struct A { float4 pos : POSITION; float3 n : NORMAL; float4 c : COLOR; UNITY_VERTEX_INPUT_INSTANCE_ID };
            struct V { float4 cs : SV_POSITION; float3 n : TEXCOORD0; float4 c : COLOR; float fog : TEXCOORD1; };
            V vert(A i)
            {
                UNITY_SETUP_INSTANCE_ID(i);
                V o;
                float3 n = i.n;
                float3 ws = Vo(i.pos.xyz, i.c.a, n);
                o.cs = TransformWorldToHClip(ws);
                o.n = TransformObjectToWorldNormal(n);
                o.c = i.c; o.fog = ComputeFogFactor(o.cs.z);
                return o;
            }
            half4 frag(V i, bool truoc : SV_IsFrontFace) : SV_Target
            {
                float3 n = normalize(i.n) * (truoc ? 1 : -1);
                Light l = GetMainLight();
                half nl = saturate(dot(n, l.direction)) * 0.786 + 0.214;   // bọc sáng: vật nhỏ không bị đen sì khi ngược nắng
                half3 col = i.c.rgb * (SampleSH(n) + l.color * nl);
                return half4(MixFog(col, i.fog), 1);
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
            #pragma multi_compile_instancing
            struct A { float4 pos : POSITION; float3 n : NORMAL; float4 c : COLOR; UNITY_VERTEX_INPUT_INSTANCE_ID };
            float4 vert(A i) : SV_POSITION { UNITY_SETUP_INSTANCE_ID(i); float3 n = i.n; return TransformWorldToHClip(Vo(i.pos.xyz, i.c.a, n)); }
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
            #pragma multi_compile_instancing
            struct A { float4 pos : POSITION; float3 n : NORMAL; float4 c : COLOR; UNITY_VERTEX_INPUT_INSTANCE_ID };
            struct V { float4 cs : SV_POSITION; float3 n : TEXCOORD0; };
            V vert(A i)
            {
                UNITY_SETUP_INSTANCE_ID(i);
                V o; float3 n = i.n;
                o.cs = TransformWorldToHClip(Vo(i.pos.xyz, i.c.a, n));
                o.n = TransformObjectToWorldNormal(n); return o;
            }
            half4 frag(V i) : SV_Target { return half4(NormalizeNormalPerPixel(i.n), 0); }
            ENDHLSL
        }
    }
}
