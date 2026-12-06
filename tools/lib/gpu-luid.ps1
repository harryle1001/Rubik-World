# tools/lib/gpu-luid.ps1 — in danh sách card đồ hoạ (DXGI) dạng JSON: [{ i, name, luid: "<High>,<Low>" }]. LUID đổi sau mỗi lần khởi động máy.
# launch-args.mjs gọi file này (lưu đệm theo giờ khởi động) để thêm --use-adapter-luid khi đặt GPU=1080|4060.
$src = @"
using System; using System.Runtime.InteropServices;
public static class DxL {
  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)] public struct DESC1 { [MarshalAs(UnmanagedType.ByValTStr, SizeConst=128)] public string Description; public uint VendorId, DeviceId, SubSysId, Revision; public UIntPtr Vid, Sys, Shared; public uint LuidLow; public int LuidHigh; public uint Flags; }
  [ComImport, Guid("770aae78-f26f-4dba-a829-253c83d1b387"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IFactory1 {
    void SetPrivateData(); void SetPrivateDataInterface(); void GetPrivateData(); void GetParent();
    void EnumAdapters(); void MakeWindowAssociation(); void GetWindowAssociation(); void CreateSwapChain(); void CreateSoftwareAdapter();
    [PreserveSig] int EnumAdapters1(uint i, out IAdapter1 a); }
  [ComImport, Guid("29038f61-3839-4626-91fd-086879011a05"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IAdapter1 {
    void SetPrivateData(); void SetPrivateDataInterface(); void GetPrivateData(); void GetParent();
    void EnumOutputs(); void GetDesc(); void CheckInterfaceSupport(); [PreserveSig] int GetDesc1(out DESC1 d); }
  [DllImport("dxgi.dll")] static extern int CreateDXGIFactory1(ref Guid g, [MarshalAs(UnmanagedType.Interface)] out object f);
  public static string Json() { var g = new Guid("770aae78-f26f-4dba-a829-253c83d1b387"); object o; CreateDXGIFactory1(ref g, out o); var f = (IFactory1)o; var s = "[";
    for (uint i = 0; ; i++) { IAdapter1 a; if (f.EnumAdapters1(i, out a) != 0) break; DESC1 d; a.GetDesc1(out d);
      s += (i > 0 ? "," : "") + "{\"i\":" + i + ",\"name\":\"" + d.Description.Replace("\"", "") + "\",\"luid\":\"" + d.LuidHigh + "," + d.LuidLow + "\"}"; }
    return s + "]"; }
}
"@
Add-Type -TypeDefinition $src
[DxL]::Json()
