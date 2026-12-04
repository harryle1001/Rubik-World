using UnityEngine;

namespace RubikWorld
{
    /// <summary>Tỷ lệ vàng — mọi số đo của dự án lấy từ đây.</summary>
    public static class Phi
    {
        public const float P = 1.61803f;             // φ
        public const float P2 = P * P, P3 = P2 * P;  // φ² ≈ 2,618 · φ³ ≈ 4,236
        public const float NGHICH = 1 / P;           // 1/φ ≈ 0,618
        public static readonly int[] FIB = { 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233 };
    }

    /// <summary>Bố cục thế giới chép từ client/js/island/layout.js (bản gộp nang-cap-3h).
    /// Web (Three.js, tay phải) → Unity (tay trái): x giữ nguyên, z đổi dấu. Mọi hằng số dưới đây ghi theo toạ độ WEB,
    /// đặt vào cảnh qua W(x, y, z). Bắc = −z web = +z Unity.</summary>
    public static class Hang
    {
        public const float ISLAND_R = 305, RING = 223, RING_ROAD_R = 92, ROAD_W = 5;
        public const float LOT_W = 21, LOT_L = 34, LOT_BACK = 5;
        public static readonly float HOUSE_W = LOT_W / Phi.P, HOUSE_D = LOT_W / Phi.P / Phi.P;
        public static readonly float LOT_R0 = RING_ROAD_R + ROAD_W / 2 + 3;          // 97,5 m
        public const int LOTS_N = 16, ZONES_N = 8;
        public const float LAGOON_R = 34, TOWN_Y = 1.2f, FLAT = 1.05f;
        public static readonly float TOWN_DISC = LOT_R0 + LOT_L + 8;                  // 139,5 m

        // Khối A (Trường Rubik) — chữ nhật tâm (0,0) 143,8 × 78 m
        public static readonly Rect KHOI_A = Rect.MinMaxRect(-71.9f, -39f, 71.9f, 39f);
        // Cổng trường: GATE3 = to3(26, 400)
        public static readonly Vector2 CONG = new(-58.6f, 9f);
        // Bùng binh: sân lát 13 m + làn xe đạp φ² + gờ 1/φ → mép ngoài cách bậc cổng (nhô 3 m) đúng 10 m
        public const float PLAZA_RP = 13;
        public static readonly Vector2 PLAZA_LANE = new(PLAZA_RP + 0.3f, PLAZA_RP + 0.3f + Phi.P2);
        public static readonly float PLAZA_RO = PLAZA_LANE.y + Phi.NGHICH;            // ≈ 16,54 m
        public static readonly Vector2 PLAZA_C = new(CONG.x - 3 - 10 - PLAZA_RO, CONG.y);   // ≈ (-88,14; 9)
        // Cây bồ đề: bồ đoàn cách mép bùng binh 8 m, gốc lùi φ + 1 m, lệch 1/φ m
        public static readonly Vector2 BODHI_SEAT = new(PLAZA_C.x - PLAZA_RO - 8, CONG.y);
        public static readonly Vector2 BODHI = new(BODHI_SEAT.x - Phi.P - 1, CONG.y - Phi.NGHICH);
        public const float BODHI_R = 5.5f;
        public static readonly float BODHI_TAN = 13 / Phi.P;                          // tán ≈ 8 m
        public static readonly Vector2 LAGOON = new(0, 39);

        public static Vector3 W(float x, float y, float z) => new(x, y, -z);
        public static Vector3 W(Vector2 xz, float y) => new(xz.x, y, -xz.y);
        public static float ZoneAngle(int k) => -Mathf.PI / 2 + k * 2 * Mathf.PI / ZONES_N;
        public static Vector2 Polar(float r, float a) => new(r * Mathf.Cos(a), r * Mathf.Sin(a));

        // ── 16 lô đất quanh trường (web): góc a, tâm, xoay để +v cục bộ nhìn về tâm
        public struct Lo { public int j; public float a; public Vector2 c; public float ry, cos, sin; public bool coNha; }
        public static readonly Lo[] LOTS = TaoLo();
        static Lo[] TaoLo()
        {
            var l = new Lo[LOTS_N];
            for (int j = 0; j < LOTS_N; j++)
            {
                float a = -Mathf.PI / 2 + Mathf.PI / LOTS_N + j * 2 * Mathf.PI / LOTS_N;
                float ry = Mathf.Atan2(-Mathf.Cos(a), -Mathf.Sin(a));
                l[j] = new Lo { j = j, a = a, c = Polar(LOT_R0 + LOT_L / 2, a), ry = ry, cos = Mathf.Cos(ry), sin = Mathf.Sin(ry), coNha = j != 7 && j != 8 && j != 0 };
            }
            return l;
        }
        public static Vector2 LoToWeb(in Lo L, float u, float v) => new(L.c.x + u * L.cos + v * L.sin, L.c.y - u * L.sin + v * L.cos);
        public static Vector2 WebToLo(in Lo L, float x, float z) { float dx = x - L.c.x, dz = z - L.c.y; return new(dx * L.cos - dz * L.sin, dx * L.sin + dz * L.cos); }
        public static readonly float HOUSE_V1 = -LOT_L / 2 + LOT_BACK + HOUSE_D;     // mặt tiền nhà (v)

        public static bool TrongLo(float x, float z, float m = 0)
        {
            foreach (var L in LOTS) { var q = WebToLo(L, x, z); if (Mathf.Abs(q.x) < LOT_W / 2 + m && Mathf.Abs(q.y) < LOT_L / 2 + m) return true; }
            return false;
        }
        public static bool TrongNha(float x, float z, float m = 0)
        {
            foreach (var L in LOTS)
            {
                if (!L.coNha) continue;
                var q = WebToLo(L, x, z);
                if (Mathf.Abs(q.x) < HOUSE_W / 2 + m && q.y > -LOT_L / 2 + LOT_BACK - m && q.y < HOUSE_V1 + m) return true;
            }
            return false;
        }

        // ── đường: vòng R 92 + 8 đường hướng tâm từ mép khối A ra tới vòng khu
        public static float RoadDist(float x, float z)
        {
            float d = Mathf.Abs(Mathf.Sqrt(x * x + z * z) - RING_ROAD_R);
            for (int k = 0; k < ZONES_N; k++)
            {
                float a = ZoneAngle(k), c = Mathf.Cos(a), s = Mathf.Sin(a);
                float r0 = R0[k], t = Mathf.Clamp(x * c + z * s, r0, RING - 20);
                d = Mathf.Min(d, Mathf.Sqrt((x - c * t) * (x - c * t) + (z - s * t) * (z - s * t)));
            }
            return d;
        }
        public static readonly float[] R0 = { R0Duong(0), R0Duong(1), R0Duong(2), R0Duong(3), R0Duong(4), R0Duong(5), R0Duong(6), R0Duong(7) };
        public static float R0Duong(int k)
        {
            float a = ZoneAngle(k), c = Mathf.Cos(a), s = Mathf.Sin(a), r = 0;
            while (r < RING && KHOI_A.Contains(new Vector2(c * r, s * r))) r += 0.5f;
            return r;
        }

        public static float LagoonDist(float x, float z) => z < LAGOON.y ? 1e9f : Mathf.Sqrt(x * x + (z - LAGOON.y) * (z - LAGOON.y)) - LAGOON_R;

        // ── địa hình: chép hàm rawHeight (terrain.js) — fbm 4 tầng nhiễu giá trị, làm phẳng thị trấn + đường
        static float Bam(int x, int y) { uint h = (uint)(x * 374761393) + (uint)(y * 668265263) + 1013904223u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffffff) / 16777215f; }
        static float Nhieu(float x, float y)
        {
            int ix = Mathf.FloorToInt(x), iy = Mathf.FloorToInt(y); float fx = x - ix, fy = y - iy;
            fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
            return Mathf.Lerp(Mathf.Lerp(Bam(ix, iy), Bam(ix + 1, iy), fx), Mathf.Lerp(Bam(ix, iy + 1), Bam(ix + 1, iy + 1), fx), fy);
        }
        public static float Fbm(float x, float y)
        {
            float s = 0, a = 0.5f;
            for (int k = 0; k < 4; k++) { s += a * Nhieu(x, y); x *= 2.02f; y *= 2.02f; a *= 0.5f; }
            return s / 0.9375f;
        }
        static float Smooth(float a, float b, float x) { float t = Mathf.Clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }

        public static float RawHeight(float x, float z)
        {
            float r = Mathf.Sqrt(x * x + z * z), th = Mathf.Atan2(z, x);
            float edge = ISLAND_R * (0.85f + 0.25f * Fbm(2 * Mathf.Cos(th) + 5, 2 * Mathf.Sin(th) + 5));
            float land = 1 - Smooth(0.75f * edge, edge, r);
            float hills = 2.2f + 9 * Fbm(0.02f * x, 0.02f * z) + 30 * Mathf.Max(0, Fbm(0.01f * x + 9, 0.01f * z) - 0.55f);
            return hills * land - 6 * (1 - land);
        }

        public static float FlatDist(float x, float z)
        {
            float d = Mathf.Max(0, Mathf.Sqrt(x * x + z * z) - TOWN_DISC);
            d = Mathf.Min(d, Mathf.Max(0, RoadDist(x, z) - ROAD_W / 2 - 1));
            return d;
        }

        /// <summary>Độ cao mặt đất (web x, z). Thị trấn phẳng ở FLAT; hồ bán nguyệt phía nam trũng −2,6 m.</summary>
        public static float Cao(float x, float z)
        {
            float h = Mathf.Lerp(FLAT, RawHeight(x, z), Smooth(0, 40, FlatDist(x, z)));
            float ld = LagoonDist(x, z);
            if (ld < 4) h = Mathf.Lerp(h, -2.6f, Smooth(4, -8, ld));
            return h;
        }
    }
}
