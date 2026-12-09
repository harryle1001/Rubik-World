// tools/lib/launch-args.mjs — Cờ Chromium chung cho mọi script Playwright: vẽ WebGL bằng card NVIDIA (D3D11), không bằng CPU.
// Luật máy: việc nặng chạy GPU. SwiftShader (WebGL bằng CPU) ăn ~40% CPU toàn máy và chỉ ~0,5 khung/s ở khu nặng.
// Quay lại SwiftShader (vd máy không có GPU / CI): đặt env SWIFTSHADER=1.
// Dùng:  import { launchArgs } from './lib/launch-args.mjs';
//        chromium.launch({ args: launchArgs('--js-flags=--expose-gc') })   // cờ riêng của script nối thêm
// CommonJS: const { launchArgs } = await import('<đường-dẫn>/tools/lib/launch-args.mjs');
export const GPU_ARGS = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'];
export const SWIFTSHADER_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
export const USE_SWIFTSHADER = !!process.env.SWIFTSHADER && process.env.SWIFTSHADER !== '0';
// Hai card (luật máy 06/12: việc nặng → GTX 1080 Ti 11 GB, cả hai chạy song song): GPU=1080 hoặc GPU=4060 ghim trình duyệt vào card đó
// bằng --use-adapter-luid (LUID đọc qua DXGI, lưu đệm theo giờ khởi động máy). Không đặt GPU → chia đều theo tiến trình (pid lẻ 1080 Ti, chẵn 4060 Ti)
// để nhiều phiên kiểm thử song song dùng cả hai card; GPU=mac-dinh → card mặc định của Windows.
// LUID sai làm Chrome rơi về SwiftShader (CPU) → khi ghim card luôn kèm --disable-software-rasterizer: sai thì WebGL lỗi rõ, không âm thầm vẽ bằng CPU.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir, uptime } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
export function gpuLuid(want) {
  if (!want || process.platform !== 'win32') return null;
  const cache = join(tmpdir(), 'rubik-gpu-luid.json'), boot = Math.round((Date.now() / 1000 - uptime()) / 60);
  let list = null;
  try { const c = JSON.parse(readFileSync(cache, 'utf8')); if (Math.abs(c.boot - boot) <= 1) list = c.list; } catch {}
  if (!list) {
    try { list = JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(dirname(fileURLToPath(import.meta.url)), 'gpu-luid.ps1')], { encoding: 'utf8', windowsHide: true, timeout: 30000 }).trim()); writeFileSync(cache, JSON.stringify({ boot, list })); }
    catch { return null; }
  }
  const hit = list.find(a => a.name.toLowerCase().includes(String(want).toLowerCase()));
  return hit ? hit.luid : null;
}
export function launchArgs(...extra) {
  if (USE_SWIFTSHADER) return [...SWIFTSHADER_ARGS, ...extra.flat()];
  const want = process.env.GPU === 'mac-dinh' ? '' : process.env.GPU || (process.pid % 2 ? '1080' : '4060');
  const luid = gpuLuid(want);
  if (want && !luid) console.warn(`[launch-args] GPU=${want}: không thấy card khớp → dùng card mặc định`);
  return [...GPU_ARGS, ...(luid ? [`--use-adapter-luid=${luid}`, '--disable-software-rasterizer'] : []), ...extra.flat()];
}
export default launchArgs;
