// tools/encode-train-20261208.mjs
// Ghép 6 chuỗi khung hình 1920x1080 @ 60 fps + âm thanh stereo Tàu Pha Lê bình minh bằng ffmpeg hevc_nvenc
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const ROOT = path.resolve(import.meta.dirname, '..');
const TMP_BASE = path.join(os.tmpdir(), 'rubik3d-train-20261208');
const FRAMES_DIR = process.argv[2] || path.join(TMP_BASE, 'frames');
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

// Tự tổng hợp tiếng còi hơi tàu hoả 3 nốt (hợp âm D6/Bm ấm, 1.618 s theo tỉ lệ vàng φ, 48 kHz stereo)
function ensureSteamWhistleWav(wavPath) {
  fs.mkdirSync(path.dirname(wavPath), { recursive: true });
  const sr = 48000;
  const dur = 1.618;
  const samples = Math.round(sr * dur);
  const channels = 2;
  const dataBytes = samples * channels * 2;
  const buf = Buffer.alloc(44 + dataBytes);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * channels * 2, 28);
  buf.writeUInt16LE(channels * 2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  const freqs = [293.66, 369.99, 440.0]; // D4 - F#4 - A4 steam chord
  const amps = [0.42, 0.31, 0.27];
  let seed = 20261208;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  for (let i = 0; i < samples; i++) {
    const t = i / sr;
    const attack = Math.min(1, t / 0.162);
    const release = t > dur - 0.424 ? Math.max(0, (dur - t) / 0.424) : 1;
    const env = attack * release * (0.94 + 0.06 * Math.sin(2 * Math.PI * 5.2 * t));
    const pitchBend = 1 - 0.012 * Math.exp(-t / 0.12);

    let tone = 0;
    for (let k = 0; k < freqs.length; k++) {
      const w = 2 * Math.PI * freqs[k] * pitchBend * t;
      tone += amps[k] * (Math.sin(w) + 0.24 * Math.sin(2 * w) + 0.08 * Math.sin(3 * w));
    }
    const steam = 0.07 * rand();
    const sL = Math.max(-1, Math.min(1, env * (tone * 0.68 + steam)));
    const sR = Math.max(-1, Math.min(1, env * (tone * 0.66 - steam * 0.6)));
    const off = 44 + i * 4;
    buf.writeInt16LE(Math.round(sL * 28000), off);
    buf.writeInt16LE(Math.round(sR * 28000), off + 2);
  }
  fs.writeFileSync(wavPath, buf);
  return wavPath;
}

fs.mkdirSync(path.dirname(OUT_MP4), { recursive: true });
// gpu-chay.mjs đặt CUDA_VISIBLE_DEVICES thành 1 GPU duy nhất (index 0 trong CUDA) và GPU_FFMPEG='0'/'1'
const gpuIdx = process.env.CUDA_VISIBLE_DEVICES ? '0' : (process.env.GPU_FFMPEG ?? '0');
const WHISTLE_WAV = process.argv[4] || ensureSteamWhistleWav(path.join(TMP_BASE, 'whistle-stereo.wav'));

const inputs = [];
for (const d of DIRS) {
  inputs.push('-framerate', '60', '-i', path.join(FRAMES_DIR, d, 'f_%04d.png'));
}
// Âm thanh gốc Đảo Rubik: nhạc khám phá + tiếng máy tàu hơi nước + chim hót bình minh + chuông ga + còi hơi 3 nốt
inputs.push(
  '-stream_loop', '-1', '-t', '30', '-i', path.join(ROOT, 'client/assets/audio/bgm-explore.mp3'),
  '-stream_loop', '-1', '-t', '30', '-i', path.join(ROOT, 'client/assets/audio/amb-train-engine.mp3'),
  '-stream_loop', '-1', '-t', '30', '-i', path.join(ROOT, 'client/assets/audio/amb-birds.mp3'),
  '-i', path.join(ROOT, 'client/assets/audio/sfx-bell1.mp3'),
  '-i', path.join(ROOT, 'client/assets/audio/sfx-bell1.mp3'),
  '-i', WHISTLE_WAV,
  '-i', WHISTLE_WAV
);

const stFmt = 'aformat=sample_rates=48000:channel_layouts=stereo';
// 6 cảnh × 5.4 s với 5 chuyển cảnh fade 0.48 s -> tổng 30.00 s (1800 khung @ 60 fps)
const filterComplex = [
  '[0:v][1:v]xfade=transition=fade:duration=0.48:offset=4.92[v1]',
  '[v1][2:v]xfade=transition=fade:duration=0.48:offset=9.84[v2]',
  '[v2][3:v]xfade=transition=fade:duration=0.48:offset=14.76[v3]',
  '[v3][4:v]xfade=transition=fade:duration=0.48:offset=19.68[v4]',
  '[v4][5:v]xfade=transition=fade:duration=0.48:offset=24.60,format=yuv420p[vout]',
  `[6:a]${stFmt},volume=0.58[bgm]`,
  `[7:a]${stFmt},lowpass=f=2200,volume=0.36[eng]`,
  `[8:a]${stFmt},volume=0.22[birds]`,
  `[9:a]${stFmt},adelay=618|618,volume=0.34[bell1]`,
  `[10:a]${stFmt},adelay=26382|26382,volume=0.30[bell2]`,
  `[11:a]${stFmt},lowpass=f=1800,adelay=1618|1618,volume=0.28[wh1]`,
  `[12:a]${stFmt},lowpass=f=1800,adelay=15262|15262,volume=0.26[wh2]`,
  '[bgm][eng][birds][bell1][bell2][wh1][wh2]amix=inputs=7:duration=first:normalize=0,alimiter=limit=0.89,afade=t=in:st=0:d=0.618,afade=t=out:st=28.382:d=1.618[aout]',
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
  '-ac', '2',
  '-t', '30',
  '-movflags', '+faststart',
  OUT_MP4,
];

const t0 = Date.now();
console.log(`[encode] card=${process.env.C3D_GPU || 'auto'} CUDA=${process.env.CUDA_VISIBLE_DEVICES ?? 'all'} ffmpeg -gpu ${gpuIdx} hevc_nvenc -> ${OUT_MP4}`);
execFileSync('ffmpeg', ffArgs, { stdio: 'inherit' });
console.log(`[encode] xong trong ${((Date.now() - t0) / 1000).toFixed(2)}s`);
