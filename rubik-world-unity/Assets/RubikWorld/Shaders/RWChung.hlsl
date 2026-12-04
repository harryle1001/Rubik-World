// Phần dùng chung cho mọi shader Pháo Hạm: biến toàn cục do ThoiTiet.cs/TheGioi.cs đặt mỗi khung hình,
// nhiễu (value noise + fbm) và hàm màu bầu trời — nước dùng đúng hàm này để phản chiếu trời (khớp mây trôi).
// Cần include Core.hlsl trước.
#ifndef PHAOHAM_CHUNG_INCLUDED
#define PHAOHAM_CHUNG_INCLUDED

// ── biến toàn cục (Shader.SetGlobal*) — không nằm trong UnityPerMaterial nên không phá SRP Batcher
float4 _PH_Gio;            // xy: hướng gió (xz, chuẩn hóa) · z: độ mạnh sóng/gió (0,62..1,62)
float  _PH_Mua;            // 0..1 mưa
float  _PH_May;            // 0..1 độ phủ mây thủ tục
float4 _PH_MatTroi;        // xyz: hướng TỚI mặt trời · w: độ sáng đĩa mặt trời
half4  _PH_MauMatTroi;     // màu mặt trời (tuyến tính)
half4  _PH_TroiDinh;       // màu đỉnh trời
half4  _PH_TroiChan;       // màu chân trời
half4  _PH_TroiTint;       // rgb: nhân ảnh trời Gemini · a: trộn về dải màu thủ tục (hoàng hôn, mây mù)
half4  _PH_MauMay;         // màu mây
TEXTURE2D(_PH_TexTroi); SAMPLER(sampler_PH_TexTroi);   // ảnh trời 360° (Gemini)
// ── Đảo Rubik: đêm, trăng, gió lá
float  _RW_Dem;            // 0 ngày → 1 đêm (sao, trăng, cửa sổ sáng)
float4 _RW_Trang;          // xyz: hướng tới mặt trăng · w: độ sáng
float  _RW_Toon;           // 1 = lối vẽ hoạt hình (tô màu theo nấc, bóng ngả tím, viền sáng)
float  _RW_GoLoi;          // gỡ lỗi: 1 = Khoi xuất (bóng, n·l, suy giảm)
float  _RW_CoXa;           // bán kính hiện cỏ (m): cỏ thấp dần về 0 ở mép
float4 _RW_Gio;            // xy: hướng gió (xz thế giới) · z: độ mạnh lay (0..1,6) · w: thời gian gió

#define PH_PI 3.14159265

float PH_Bam(float2 p)
{
    p = frac(p * float2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return frac(p.x * p.y);
}

float PH_Nhieu(float2 p)
{
    float2 i = floor(p), f = frac(p);
    float2 u = f * f * (3 - 2 * f);
    return lerp(lerp(PH_Bam(i), PH_Bam(i + float2(1, 0)), u.x),
                lerp(PH_Bam(i + float2(0, 1)), PH_Bam(i + float2(1, 1)), u.x), u.y);
}

float PH_Fbm(float2 p, int tang)
{
    float s = 0, a = 0.5;
    for (int k = 0; k < tang; k++)
    {
        s += a * PH_Nhieu(p);
        p = p * 2.03 + float2(1.7, 9.2);
        a *= 0.5;
    }
    return s;
}

// Ánh xạ hướng → UV ảnh 360° (giống Skybox/Panoramic của Unity), xoay chậm theo thời gian = mây vẽ trôi ngang.
float2 PH_UVTroi(float3 d)
{
    float kinh = atan2(d.z, d.x);
    float vi = acos(clamp(d.y, -1, 1));
    float2 uv = float2(0.5, 1.0) - float2(kinh, vi) * float2(0.5 / PH_PI, 1.0 / PH_PI);
    uv.x += _Time.y * 0.00026 * _PH_Gio.z;     // ≈ 1 vòng / 64 phút
    return uv;
}

// Lớp mây thủ tục chiếu lên mặt phẳng trời, trôi theo gió. Trả về (độ dày mây, độ sáng mặt dưới).
float2 PH_LopMay(float3 d, int tang)
{
    float y = max(d.y, 0.0);
    float2 p = d.xz / (y + 0.12) * 0.62 + _PH_Gio.xy * _Time.y * 0.0062;
    float n = PH_Fbm(p, tang);
    float phu = _PH_May;
    float day = smoothstep(1.0 - phu, 1.0 - phu + 0.382, n * (0.62 + 0.62 * phu));
    day *= smoothstep(0.0, 0.16, y);             // sát chân trời mây tan vào sương
    float sang = saturate(PH_Fbm(p + 0.16, 2) * 1.618 - 0.236);
    return float2(day, sang);
}

// Màu bầu trời theo hướng nhìn d (chuẩn hóa). tangMay = 0 thì bỏ mây thủ tục (rẻ nhất).
half3 PH_MauTroi(float3 d, int tangMay, half doSangMatTroi)
{
    float y = d.y;
    half3 pano = SAMPLE_TEXTURE2D_LOD(_PH_TexTroi, sampler_PH_TexTroi, PH_UVTroi(d), 0).rgb;
    half lum = dot(pano, half3(0.2126, 0.7152, 0.0722));
    half3 daiMau = lerp(_PH_TroiChan.rgb, _PH_TroiDinh.rgb, pow(saturate(y), 0.618));
    half3 c = lerp(pano * _PH_TroiTint.rgb, daiMau * (0.62 + 0.62 * lum), _PH_TroiTint.a);

    float3 s = normalize(_PH_MatTroi.xyz);
    float mu = saturate(dot(d, s));
    half3 mt = _PH_MauMatTroi.rgb;
    c += mt * (pow(mu, 8) * 0.16 + pow(mu, 68) * 0.26);                       // quầng sáng quanh mặt trời

    half che = 0;
    if (tangMay > 0)
    {
        float2 m = PH_LopMay(d, tangMay);
        half3 mau = _PH_MauMay.rgb * lerp(0.62, 1.0, m.y) + mt * pow(mu, 4) * 0.42;   // viền bạc phía mặt trời
        c = lerp(c, mau, m.x * 0.86);
        che = m.x;
    }
    // đĩa mặt trời (HDR trên PC → bloom), bị mây che
    half dia = smoothstep(0.99955, 0.99975, mu);
    c += mt * dia * _PH_MatTroi.w * doSangMatTroi * (1 - che * 0.9);

    // chân trời chìm vào màu sương — mặt biển ở xa và trời gặp nhau không thấy đường nối.
    // Trời mây/mưa: dải sương chân trời dày hơn (φ: 0,16 → 0,42).
    float dai = 0.16 + 0.16 * _PH_May + 0.1 * _PH_Mua;
    if (_RW_Dem > 0.01)
    {   // sao: điểm tròn mịn trên lưới chiếu nổi (không còn ô vuông), nhấp nháy nhẹ; trăng có quầng
        float2 q = d.xz / (1.0 + max(d.y, 0.0)) * 233.0;
        float2 id = floor(q), f = frac(q) - 0.5;
        float h = PH_Bam(id);
        float2 lech = (float2(PH_Bam(id + 7.1), PH_Bam(id + 3.3)) - 0.5) * 0.618;
        float r = length(f - lech);
        float sao = (h > 0.9 ? 1.0 : 0.0) * smoothstep(0.16, 0.02, r) * (0.62 + 0.38 * sin(_Time.y * (1.6 + h * 4.2) + h * 42.0));
        sao *= (1.0 - che) * smoothstep(0.02, 0.26, y);
        c += half3(0.86, 0.9, 1.0) * sao * 1.618 * _RW_Dem;
        float3 tr = normalize(_RW_Trang.xyz);
        float mt2 = saturate(dot(d, tr));
        c += half3(0.75, 0.82, 1.0) * (smoothstep(0.99955, 0.9997, mt2) * 4.2 + pow(mt2, 420) * 0.38 + pow(mt2, 26) * 0.08) * _RW_Trang.w * _RW_Dem;
    }
    c = lerp(unity_FogColor.rgb, c, smoothstep(-0.02, dai, y));
    return c;
}

// Bóng mây trôi trên mặt biển/đảo: chiếu điểm thế giới theo hướng mặt trời lên tầng mây (cao 686 m),
// nhiễu trôi theo gió. Trả về hệ số ánh nắng trực tiếp (1 = nắng đủ, nhỏ = trong bóng mây).
// tang = số tầng nhiễu (PC 2 · điện thoại 1). Độ phủ theo _PH_May — trời nắng trong gần như không có bóng.
half PH_BongMay(float3 ws, int tang)
{
    float3 s = normalize(_PH_MatTroi.xyz + float3(0, 1e-3, 0));
    float2 p = ws.xz + s.xz / max(s.y, 0.16) * (686.0 - ws.y);
    p = p / 424.0 + _PH_Gio.xy * (_Time.y * 0.016 * (0.62 + _PH_Gio.z));
    float n = PH_Fbm(p, tang) / (1.0 - exp2(-(float)tang));   // chuẩn hóa về 0..1 dù 1 hay 2 tầng
    float phu = saturate(_PH_May * 1.16 + 0.1);
    float nguong = 0.618 - phu * 0.16;                      // nắng ~20 % mặt biển có bóng · mây ~50 % · mưa ~60 %
    float che = smoothstep(nguong, nguong + 0.1, n);
    return (half)(1.0 - che * 0.618 * saturate(_PH_May * 1.618 + 0.16));
}


// Lay theo gió: trả về độ dịch (thế giới) cho đỉnh ở vị trí ws, trọng số w (0 gốc → 1 ngọn).
// Hai nhịp: đung đưa chậm cả cây (pha theo vị trí gốc) + rung lá nhanh (pha theo từng đỉnh).
float3 RW_Lay(float3 ws, float3 goc, float w, float mem)
{
    float t = _RW_Gio.w;
    float2 h = normalize(_RW_Gio.xy + float2(1e-4, 0));
    float manh = _RW_Gio.z;
    float pha = dot(goc.xz, float2(0.071, 0.113));
    float cham = sin(t * 1.04 + pha) * 0.618 + sin(t * 0.42 + pha * 1.618) * 0.382 + 0.382;
    float song = PH_Nhieu(goc.xz * 0.026 + h * t * 0.16);            // cơn gió lướt qua tán
    float3 d = float3(h.x, 0, h.y) * (cham * (0.5 + song)) * manh * w * w;
    float run = sin(t * 6.8 + dot(ws, float3(1.3, 0.7, 1.1)) * 2.6) * mem * manh * w;
    d += float3(run * 0.618, run * 0.382, run * 0.5);
    d.y -= dot(d.xz, d.xz) * 0.236;                                   // ngả xuống khi bị đẩy ngang (không kéo dài thân)
    return d;
}



// ── Lối vẽ hoạt hình (toon): ánh nắng chia 4 nấc (0 · 0,38 · 0,72 · 1), mép nấc mềm 0,04 để không răng cưa
half RW_ToonBac(half k)
{
    if (_RW_Toon < 0.5) return k;
    return smoothstep(0.05, 0.09, k) * 0.38 + smoothstep(0.32, 0.36, k) * 0.34 + smoothstep(0.62, 0.66, k) * 0.28;
}
// vùng bóng ngả tím lạnh (như tranh vẽ) thay cho xám
half3 RW_ToonToi(half3 amb) { return _RW_Toon < 0.5 ? amb : amb * half3(0.88, 0.9, 1.12); }
// viền sáng ở mép vật nhìn nghiêng (rim), mạnh hơn ở phía có nắng
half3 RW_ToonVien(float3 n, float3 v, half3 mauNang, half k)
{
    if (_RW_Toon < 0.5) return 0;
    half r = smoothstep(0.58, 0.66, 1 - saturate(dot(n, v)));
    return mauNang * r * (0.12 + 0.2 * k);
}

#endif
