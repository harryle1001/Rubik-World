// tools/lib/launch-args.mjs — Cờ Chromium chung cho mọi script Playwright: vẽ WebGL bằng card NVIDIA (D3D11), không bằng CPU.
// Luật máy: việc nặng chạy GPU. SwiftShader (WebGL bằng CPU) ăn ~40% CPU toàn máy và chỉ ~0,5 khung/s ở khu nặng.
// Quay lại SwiftShader (vd máy không có GPU / CI): đặt env SWIFTSHADER=1.
// Dùng:  import { launchArgs } from './lib/launch-args.mjs';
//        chromium.launch({ args: launchArgs('--js-flags=--expose-gc') })   // cờ riêng của script nối thêm
// CommonJS: const { launchArgs } = await import('<đường-dẫn>/tools/lib/launch-args.mjs');
export const GPU_ARGS = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'];
export const SWIFTSHADER_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
export const USE_SWIFTSHADER = !!process.env.SWIFTSHADER && process.env.SWIFTSHADER !== '0';
export function launchArgs(...extra) {
  return [...(USE_SWIFTSHADER ? SWIFTSHADER_ARGS : GPU_ARGS), ...extra.flat()];
}
export default launchArgs;
