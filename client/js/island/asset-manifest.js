// asset-manifest.js — Đọc danh sách tài nguyên hiện có (lm, bikes, shops) một lần để tránh HEAD/fetch 404.
let p = null;
export function getAssetManifest() {
  if (p) return p;
  if (typeof window === 'undefined' || typeof fetch !== 'function') return (p = Promise.resolve(null));
  p = fetch('/assets/manifest.json').then(r => (r.ok ? r.json() : null)).catch(() => null);
  return p;
}
