using UnityEngine;

namespace PhaoHam
{
    /// <summary>Danh mục tài nguyên tải từ Unity Asset Store (gói nằm ngoài git — xem .gitignore). Editor tạo
    /// <c>Resources/BangTaiNguyen.asset</c> bằng menu "Pháo Hạm/Tài nguyên ngoài" (TaiNguyenNgoai.cs).
    /// Máy không có các gói: mục null → bỏ qua, game vẫn chạy như cũ.</summary>
    public class BangTaiNguyen : ScriptableObject
    {
        [Tooltip("Đồ nhỏ rải ven bờ đảo: thùng, rương, xô, lửa trại, dừa…")] public GameObject[] doBo = new GameObject[0];
        [Tooltip("Đồ to, ít: tháp canh, xác tàu, cầu tàu, thuyền chèo, cờ")] public GameObject[] diemNhan = new GameObject[0];
        [Tooltip("Thủy thủ đứng trên boong (có Animator)")] public GameObject[] thuyThu = new GameObject[0];

        static BangTaiNguyen cache; static bool daTai;
        public static BangTaiNguyen Lay()
        {
            if (!daTai) { daTai = true; cache = Resources.Load<BangTaiNguyen>("BangTaiNguyen"); }
            return cache;
        }
    }
}
