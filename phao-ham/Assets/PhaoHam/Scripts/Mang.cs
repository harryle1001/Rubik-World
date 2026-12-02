using System.Collections.Generic;
using Unity.Netcode;
using Unity.Netcode.Transports.UTP;
using UnityEngine;

namespace PhaoHam
{
    /// <summary>Khởi động mạng: chơi với máy, tạo phòng, vào phòng, máy chủ riêng.</summary>
    public class Mang : MonoBehaviour
    {
        public static Mang I;
        public const ushort Cong = 7777;
        public static int SoTauMoiDoi = 3;     // 3v3: bot lấp đủ mỗi đội
        public static float DemNguoc = 10;

        public NetworkManager nm;
        public GameObject prefabTau, prefabTranDau;
        public static readonly Dictionary<ulong, ThongTinNguoiChoi> ThongTin = new();
        public string loiCuoi = "";

        void Awake()
        {
            I = this;
            nm = GetComponent<NetworkManager>();
            prefabTau = Resources.Load<GameObject>("Mang/TauMang");
            prefabTranDau = Resources.Load<GameObject>("Mang/TranDau");
            nm.AddNetworkPrefab(prefabTau);
            nm.AddNetworkPrefab(prefabTranDau);
            SinhVat.DangKyMang(nm);   // phiên Sinh vật biển: prefab megalodon / cá mập tấn công
            nm.NetworkConfig.ConnectionApproval = true;
            nm.ConnectionApprovalCallback = Duyet;
            // Nhịp mạng (phiên 2): vật lý 50 Hz cố định ở MỌI máy — dự đoán phía khách phải chạy đúng bước như máy chủ.
            // Tick NGO giữ 30 Hz (máu, trạng thái…); vị trí tàu tự gửi 25 gói/s không reliable (ShipNet.DiChuyen.cs),
            // nhập liệu khách gửi 25 gói/s + gửi ngay khi đổi số máy/bắn/đạn → nhẹ cho 4G điện thoại (~1,5 KB/s/tàu).
            Time.fixedDeltaTime = 0.02f;
            nm.NetworkConfig.TickRate = 30;
            nm.OnServerStarted += () =>
            {
                Debug.Log("[PH] SERVER chạy");
                var td = Instantiate(prefabTranDau);
                td.GetComponent<NetworkObject>().Spawn();
            };
            nm.OnClientDisconnectCallback += id =>
            {
                if (!nm.IsServer && id == nm.LocalClientId)
                {
                    loiCuoi = string.IsNullOrEmpty(nm.DisconnectReason) ? "Mất kết nối với phòng." : nm.DisconnectReason;
                    Debug.Log("[PH] CLIENT mất kết nối: " + loiCuoi);
                    Game.I.VeCang();
                }
            };
            nm.OnClientConnectedCallback += id => Debug.Log("[PH] kết nối client " + id);
        }

        void Duyet(NetworkManager.ConnectionApprovalRequest req, NetworkManager.ConnectionApprovalResponse res)
        {
            var t = ThongTinNguoiChoi.MoGoi(req.Payload);
            ThongTin[req.ClientNetworkId] = t;
            res.Approved = true;
            res.CreatePlayerObject = false;
            Debug.Log($"[PH] duyệt {req.ClientNetworkId}: {t.ten} lớp {t.lop}");
        }

        UnityTransport Utp => (UnityTransport)nm.NetworkConfig.NetworkTransport;

        /// <summary>Ping tới máy chủ (ms) — 0 nếu là chủ phòng / chưa kết nối. Giao diện có thể hiện ra.</summary>
        public int PingMs => nm != null && nm.IsConnectedClient && !nm.IsServer ? (int)Utp.GetCurrentRtt(NetworkManager.ServerClientId) : 0;

        public bool ChoiVoiMay(ThongTinNguoiChoi t)
        {
            Utp.SetConnectionData("127.0.0.1", Cong, "127.0.0.1");
            nm.NetworkConfig.ConnectionData = t.DongGoi();
            ThongTin[NetworkManager.ServerClientId] = t;
            return nm.StartHost();
        }

        public bool TaoPhong(ThongTinNguoiChoi t)
        {
            Utp.SetConnectionData("0.0.0.0", Cong, "0.0.0.0");
            nm.NetworkConfig.ConnectionData = t.DongGoi();
            ThongTin[NetworkManager.ServerClientId] = t;
            return nm.StartHost();
        }

        public bool VaoPhong(ThongTinNguoiChoi t, string ip)
        {
            Utp.SetConnectionData(ip.Trim(), Cong);
            nm.NetworkConfig.ConnectionData = t.DongGoi();
            loiCuoi = "";
            return nm.StartClient();
        }

        public bool MayChuRieng()
        {
            Utp.SetConnectionData("0.0.0.0", Cong, "0.0.0.0");
            return nm.StartServer();
        }

        public void Thoat()
        {
            if (nm.IsListening) nm.Shutdown();
        }

        /// <summary>Địa chỉ IPv4 của máy này để bạn bè gõ vào (LAN hoặc Tailscale 100.x).</summary>
        public static string DiaChiMay()
        {
            var ds = new List<string>();
            try
            {
                foreach (var ni in System.Net.NetworkInformation.NetworkInterface.GetAllNetworkInterfaces())
                {
                    if (ni.OperationalStatus != System.Net.NetworkInformation.OperationalStatus.Up) continue;
                    foreach (var a in ni.GetIPProperties().UnicastAddresses)
                        if (a.Address.AddressFamily == System.Net.Sockets.AddressFamily.InterNetwork && !System.Net.IPAddress.IsLoopback(a.Address))
                            ds.Add(a.Address.ToString());
                }
            }
            catch (System.Exception) { }
            return ds.Count == 0 ? "127.0.0.1" : string.Join("  ·  ", ds);
        }
    }
}
