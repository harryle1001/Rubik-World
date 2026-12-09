using Unity.Netcode;
using UnityEngine;
using UnityEngine.InputSystem;
using static RubikWorld.Hang;

namespace RubikWorld
{
    /// <summary>Người chơi qua mạng (Netcode for GameObjects): chủ sở hữu tự di chuyển (WASD / tự đi khi -tudi),
    /// ghi vị trí + hướng vào NetworkVariable (quyền ghi = Owner); máy khác nội suy mượt tới vị trí đó.
    /// Áo theo số máy: chủ phòng đỏ, khách 1 xanh lam, khách 2 vàng… (cùng màu trên mọi máy).</summary>
    public class NguoiChoi : NetworkBehaviour
    {
        public static NguoiChoi CuaToi;
        public static bool TuDi;
        readonly NetworkVariable<Vector3> viTri = new(Vector3.zero, NetworkVariableReadPermission.Everyone, NetworkVariableWritePermission.Owner);
        readonly NetworkVariable<float> huong = new(0, NetworkVariableReadPermission.Everyone, NetworkVariableWritePermission.Owner);
        NhanVat hinh;
        float yaw, tDi;
        static readonly string[] AO = { "#c8362e", "#2f63c0", "#f2c230", "#2f9a4a", "#ef7a22", "#8a4fc0" };

        public override void OnNetworkSpawn()
        {
            int id = (int)OwnerClientId;
            hinh = NhanVat.Tao(transform, "Hinh", 9000 + id, false, Luoi.Mau(AO[id % AO.Length]));
            // vòng chỉ báo dưới chân (dễ thấy ai là ai)
            var L = new Luoi(); L.O(0, 2);
            L.Dia(Vector3.up * 0.03f, 0.42f, 0.52f, 21, Luoi.Mau(AO[id % AO.Length]), 1);
            L.Vat(transform, "Vong", VL.Lay("Khoi"), false, false);
            if (IsOwner)
            {
                CuaToi = this;
                // xuất hiện ở sân đón trước cổng, mỗi người lệch một chút
                Vector2 p = new(PLAZA_C.x + PLAZA_RO + 3 + id * 1.618f, CONG.y + (id - 1) * 2.618f);
                transform.position = W(p, DungCanh.NenY(p.x, p.y));
                yaw = 90;
                viTri.Value = transform.position; huong.Value = yaw;
            }
            Debug.Log($"[RW] người chơi {OwnerClientId} vào (của tôi: {IsOwner})");
        }

        void Update()
        {
            if (!IsSpawned) return;
            if (IsOwner)
            {
                Vector3 vao = Vector3.zero;
                var kb = Keyboard.current;
                if (kb != null)
                {
                    if (kb.wKey.isPressed || kb.upArrowKey.isPressed) vao.z += 1;
                    if (kb.sKey.isPressed || kb.downArrowKey.isPressed) vao.z -= 1;
                    if (kb.aKey.isPressed || kb.leftArrowKey.isPressed) vao.x -= 1;
                    if (kb.dKey.isPressed || kb.rightArrowKey.isPressed) vao.x += 1;
                }
                Vector3 p = transform.position;
                if (TuDi)
                {   // tự đi: mỗi người một vòng quanh tượng Rubik, bán kính và chiều khác nhau
                    tDi += Time.deltaTime;
                    int id = (int)OwnerClientId;
                    float r = 9.2f + id * 1.0f, v = (id % 2 == 0 ? 1.4f : -1.4f), a = id * 2.1f + v * tDi / r;
                    Vector3 c = W(PLAZA_C, 0);
                    Vector3 dich = c + new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)) * r;
                    Vector3 d = dich - p; d.y = 0;
                    if (d.magnitude > 0.05f) { yaw = Mathf.Atan2(d.x, d.z) * Mathf.Rad2Deg; p += Vector3.ClampMagnitude(d, 2.2f * Time.deltaTime); }
                }
                else if (vao.sqrMagnitude > 0)
                {
                    var cam = Camera.main.transform;
                    Vector3 f = cam.forward; f.y = 0; f.Normalize();
                    Vector3 r = cam.right; r.y = 0; r.Normalize();
                    Vector3 d = (f * vao.z + r * vao.x).normalized;
                    yaw = Mathf.MoveTowardsAngle(yaw, Mathf.Atan2(d.x, d.z) * Mathf.Rad2Deg, 540 * Time.deltaTime);
                    p += d * 3.4f * Time.deltaTime;
                }
                p.y = DungCanh.NenY(p.x, -p.z);
                transform.SetPositionAndRotation(p, Quaternion.Euler(0, yaw, 0));
                viTri.Value = p; huong.Value = yaw;
            }
            else
            {
                float k = 1 - Mathf.Exp(-Time.deltaTime * 12);
                transform.position = Vector3.Lerp(transform.position, viTri.Value, k);
                transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.Euler(0, huong.Value, 0), k);
            }
        }

        public override void OnNetworkDespawn() { if (CuaToi == this) CuaToi = null; }
    }
}
