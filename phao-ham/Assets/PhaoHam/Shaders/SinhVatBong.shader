// Bóng sinh vật lướt dưới mặt biển: dùng CHÍNH lưới con vật (cùng uốn thân như PhaoHam/SinhVat), ép dẹt lên mặt sóng
// Gerstner (cùng công thức với PhaoHam/Nuoc), tô màu nước sâu trong suốt → nhìn từ trên thấy hình cá voi/cá mập bơi qua.
// Mặt lưng (pháp tuyến hướng lên) đậm, viền mờ dần; mặt bụng bị lật chiều khi ép dẹt nên tự bị loại (Cull Back).
// Stencil: nhiều lớp chồng nhau (vây đè thân, hai con bơi chéo) không bị đậm gấp đôi.
// _Dam (độ đậm 0…1) do mã C# đặt theo độ sâu của con vật.
Shader "PhaoHam/SinhVatBong"
{
    Properties
    {
        _MauBong ("Mau bong", Color) = (0.01, 0.07, 0.11, 1)
        _Dam ("Do dam", Float) = 0.5
        _BienDoSong ("He so song (khop Nuoc)", Float) = 1
        _DaiThan ("Dai than (m)", Float) = 6.8
        _BienDo ("Bien do uon (phan L)", Float) = 0.062
        _TanSo ("Tan so (rad/s)", Float) = 4.2
        _SoSong ("So song tren than", Float) = 0.618
        _Pha ("Pha", Float) = 0
        _Truc ("Truc uon 0 ngang 1 doc", Float) = 0
    }
    SubShader
    {
        Tags { "RenderType"="Transparent" "RenderPipeline"="UniversalPipeline" "Queue"="Transparent-50" "IgnoreProjector"="True" }
        Pass
        {
            Name "BongDuoiNuoc"
            Tags { "LightMode"="UniversalForward" }
            Blend SrcAlpha OneMinusSrcAlpha
            ZWrite Off
            ZTest LEqual
            Cull Back
            Stencil { Ref 37 Comp NotEqual Pass Replace }
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_fog
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            CBUFFER_START(UnityPerMaterial)
                half4 _MauBong;
                float _Dam, _BienDoSong, _DaiThan, _BienDo, _TanSo, _SoSong, _Pha, _Truc;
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

            // độ cao sóng tại xz (rút gọn từ Nuoc.shader: cùng 3 sóng Gerstner)
            float CaoSong(float2 xz, float2 d, float doc, float bs, float t)
            {
                float k = 6.28318 / bs, c = sqrt(9.8 / k);
                d = normalize(d);
                return (doc / k) * sin(k * (dot(d, xz) - c * t));
            }

            struct A { float4 pos : POSITION; float3 n : NORMAL; };
            struct V { float4 cs : SV_POSITION; float a : TEXCOORD0; float fog : TEXCOORD1; };

            V vert(A i)
            {
                V o;
                float3 ws = TransformObjectToWorld(Uon(i.pos.xyz));
                float3 n = TransformObjectToWorldNormal(i.n);
                float t = _Time.y;
                float h = CaoSong(ws.xz, float2(1, 0.618), 0.10 * _BienDoSong, 68, t)
                        + CaoSong(ws.xz, float2(-0.382, 1), 0.08 * _BienDoSong, 42, t)
                        + CaoSong(ws.xz, float2(0.618, -0.8), 0.06 * _BienDoSong, 26, t);
                ws.y = h + 0.26;
                o.cs = TransformWorldToHClip(ws);
                o.a = _Dam * smoothstep(0.05, 0.618, n.y);      // lưng đậm, sườn mờ dần → viền mềm
                o.fog = ComputeFogFactor(o.cs.z);
                return o;
            }

            half4 frag(V i) : SV_Target
            {
                return half4(MixFog(_MauBong.rgb, i.fog), saturate(i.a));
            }
            ENDHLSL
        }
    }
}
