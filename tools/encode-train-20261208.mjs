// tools/encode-train-20261208.mjs
// Ghép 6 chuỗi khung hình 1920x1080 @ 60 fps + âm thanh Tàu Pha Lê bình minh bằng ffmpeg hevc_nvenc
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(import.meta.dirname, '..');
const FRAMES_DIR = process.argv[2] || 'C:/Users/Admin/.gemini/antigravity/brain/c5be449a-7451-4416-b385-c8ea9abf1740/scratch/frames';
const OUT_MP4 = process.argv[3] || 'E:/CLAUDE CODE/san-pham-ngay/2026-12-08/rubik-3d/rubik-3d-tau-pha-le-binh-minh-1080p60.mp4';

const DIRS = [
  '01-station-depart',
  '02-coastal-arch',
  '03-pine-tunnel-in',
  '04-tunnel-exit',
  '05-viaduct-strait',
  '06-academy-arrival',
];

for (const d of DIRS) {
  const full = path.join(FRAMES_DIR, d);
  const count = fs.existsSync(full) ? fs.readdirSync(full).filter(f => f.endsWith('.png')).length : 0;
  if (count < 324) throw new Error(`Thiếu khung ở ${d}: ${count}/324`);
}

fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });
// Lưu ý: gpu-chay.mjs đặt CUDA_VISIBLE_DEVICES theo card được chọn, còn ffmpeg -gpu dùng chỉ số thiết bị NVENC
const gpuIdx = process.env.GPU_FFMPEG ?? '0';

const inputs = [];
for (const d of DIRS) {
  inputs.push('-framerate', '60', '-i', path.join(FRAMES_DIR, d, 'f_%04d.png'));
}
// Âm thanh gốc Đảo Rubik: nhạc khám phá + tiếng máy tàu hơi nước + chim hót bình minh + chuông ga + còi hơi 3 nốt
const WHISTLE_WAV = 'C:/Users/Admin/.gemini/antigravity/brain/c5be449a-7451-4416-b385-c8ea9abf1740/scratch/whistle.wav';
inputs.push(
  '-stream_loop', '-1', '-t', '30', '-i', path.join(ROOT, 'client/assets/audio/bgm-explore.mp3'),
  '-stream_loop', '-1', '-t', '30', '-i', path.join(ROOT, 'client/assets/audio/amb-train-engine.mp3'),
  '-stream_loop', '-1', '-t', '30', '-i', path.join(ROOT, 'client/assets/audio/amb-birds.mp3'),
  '-i', path.join(ROOT, 'client/assets/audio/sfx-bell1.mp3'),
  '-i', path.join(ROOT, 'client/assets/audio/sfx-bell1.mp3'),
  '-i', WHISTLE_WAV,
  '-i', WHISTLE_WAV
);

// 6 cảnh × 5.4 s với 5 chuyển cảnh fade 0.48 s -> tổng 30.00 s (1800 khung @ 60 fps)
const filterComplex = [
  '[0:v][1:v]xfade=transition=fade:duration=0.48:offset=4.92[v1]',
  '[v1][2:v]xfade=transition=fade:duration=0.48:offset=9.84[v2]',
  '[v2][3:v]xfade=transition=fade:duration=0.48:offset=14.76[v3]',
  '[v3][4:v]xfade=transition=fade:duration=0.48:offset=19.68[v4]',
  '[v4][5:v]xfade=transition=fade:duration=0.48:offset=24.60,format=yuv420p[vout]',
  '[6:a]volume=0.46[bgm]',
  '[7:a]lowpass=f=2200,volume=0.28[eng]',
  '[8:a]volume=0.16[birds]',
  '[9:a]adelay=600|600,volume=0.28[bell1]',
  '[10:a]adelay=26400|26400,volume=0.24[bell2]',
  '[11:a]lowpass=f=1800,adelay=1800|1800,volume=0.24[wh1]',
  '[12:a]lowpass=f=1800,adelay=15200|15200,volume=0.22[wh2]',
  '[bgm][eng][birds][bell1][bell2][wh1][wh2]amix=inputs=7:duration=first:normalize=0,afade=t=in:st=0:d=0.618,afade=t=out:st=28.382:d=1.618[aout]',
].join(';');

const ffArgs = [
  '-y',
  ...inputs,
  '-filter_complex', filterComplex,
  '-map', '[vout]',
  '-map', '[aout]',
  '-c:v', 'hevc_nvenc',
  '-gpu', gpuIdx,
  '-cq', '19',
  '-b:v', '0',
  '-preset', 'p6',
  '-tag:v', 'hvc1',
  '-r', '60',
  '-c:a', 'aac',
  '-b:a', '192k',
  '-ar', '48000',
  '-t', '30',
  '-movflags', '+faststart',
  OUT_MP4,
];

const t0 = Date.now();
console.log(`[encode] ffmpeg -gpu ${gpuIdx} hevc_nvenc -> ${OUT_MP4}`);
execFileSync('ffmpeg', ffArgs, { stdio: 'inherit' });
console.log(`[encode] xong trong ${((Date.now() - t0) / 1000).toFixed(2)}s`);
