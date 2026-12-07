// optional-assets.js — hỏi 1 lần danh sách asset tuỳ chọn hiện có từ /api/optional-assets để tránh các lượt fetch HEAD 404 khi chưa gộp đủ mô hình.
let idxPromise = null;

/** Trả về bảng danh sách tên file có sẵn theo thư mục trong client/assets/models (cache suốt phiên). */
export function getOptionalAssets() {
  if (!idxPromise) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      try { const cached = localStorage.getItem('rs.optAssets'); if (cached) return Promise.resolve(JSON.parse(cached)); } catch {}
      return Promise.resolve(null);
    }
    idxPromise = (typeof window !== 'undefined' && typeof fetch === 'function')
      ? fetch('/api/optional-assets')
          .then(r => (r.ok && /json/.test(r.headers.get('content-type') || '') ? r.json() : null))
          .then(d => { if (d) try { localStorage.setItem('rs.optAssets', JSON.stringify(d)); } catch {} return d; })
          .catch(() => { try { const c = localStorage.getItem('rs.optAssets'); return c ? JSON.parse(c) : null; } catch { return null; } })
      : Promise.resolve(null);
  }
  return idxPromise;
}

/** Kiểm tra file asset tuỳ chọn có tồn tại trên server hay không. */
export async function hasOptionalAsset(dir, file) {
  const idx = await getOptionalAssets();
  return !!(idx && Array.isArray(idx[dir]) && idx[dir].includes(file));
}
