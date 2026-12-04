// Đèn phụ cho shader Đảo Rubik — include SAU Lighting.hlsl.
#ifndef RW_DEN_INCLUDED
#define RW_DEN_INCLUDED
// Đèn phụ (đèn đường, đèn bùng binh ban đêm): Forward / Forward+ đều chạy. wrap = bọc sáng (0 đá cứng → 0,618 lá).
half3 RW_DenPhu(float3 ws, half3 n, float4 cs, half wrap)
{
    half3 c = 0;
#if defined(_ADDITIONAL_LIGHTS) || defined(_CLUSTER_LIGHT_LOOP) || defined(_FORWARD_PLUS)
    InputData inputData = (InputData)0;
    inputData.positionWS = ws;
    inputData.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(cs);
    uint pixelLightCount = GetAdditionalLightsCount();
    LIGHT_LOOP_BEGIN(pixelLightCount)
        Light al = GetAdditionalLight(lightIndex, ws);
        half nl = saturate((dot(n, al.direction) + wrap) / (1 + wrap));
        c += al.color * (al.distanceAttenuation * nl);
    LIGHT_LOOP_END
#endif
    return c;
}


#endif
