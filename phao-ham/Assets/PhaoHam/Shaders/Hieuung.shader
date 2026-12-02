// Shader không chiếu sáng cho hiệu ứng. _Kieu: 0 hạt sáng (cộng), 1 hạt khói (mờ), 2 vệt (mờ theo bề ngang), 3 đơn sắc.
// Chế độ hòa trộn đặt qua _SrcBlend/_DstBlend/_ZWrite trên từng vật liệu.
Shader "PhaoHam/HieuUng"
{
    Properties
    {
        _Mau ("Mau", Color) = (1, 1, 1, 1)
        _Kieu ("Kieu", Float) = 1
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
            CBUFFER_START(UnityPerMaterial) half4 _Mau; float _Kieu, _SrcBlend, _DstBlend, _ZWrite; CBUFFER_END
            struct A { float4 pos : POSITION; float4 c : COLOR; float2 uv : TEXCOORD0; };
            struct V { float4 cs : SV_POSITION; float4 c : COLOR; float2 uv : TEXCOORD0; float fog : TEXCOORD1; };
            V vert(A i)
            {
                V o; o.cs = TransformObjectToHClip(i.pos.xyz); o.c = i.c * _Mau; o.uv = i.uv; o.fog = ComputeFogFactor(o.cs.z); return o;
            }
            half4 frag(V i) : SV_Target
            {
                float tron = saturate(1 - length(i.uv - 0.5) * 2);
                if (_Kieu < 0.5) { float a = tron * tron; return half4(i.c.rgb * i.c.a * a, 0); }
                if (_Kieu < 1.5) { float a = tron * tron * (3 - 2 * tron); return half4(MixFog(i.c.rgb, i.fog), i.c.a * a); }
                if (_Kieu < 2.5) { float a = saturate((1 - abs(i.uv.y - 0.5) * 2) * 1.618); return half4(i.c.rgb, i.c.a * a); }
                return half4(i.c.rgb, 1);
            }
            ENDHLSL
        }
    }
}
