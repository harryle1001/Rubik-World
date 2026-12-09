// optional-assets.js — hỏi 1 lần danh sách asset tuỳ chọn hiện có từ /api/optional-assets để tránh các lượt fetch HEAD 404 khi chưa gộp đủ mô hình.
let idxPromise = null;

/** Trả về bảng danh sách tên file có sẵn theo thư mục trong client/assets/models (cache suốt phiên). */
export function getOptionalAssets() {
  if (!idxPromise) {
    idxPromise = (typeof window !== 'undefined' && typeof fetch === 'function')
      ? fetch('/api/optional-assets')
          .then(r => (r.ok && /json/.test(r.headers.get('content-type') || '') ? r.json() : null))
          .catch(() => null)
      : Promise.resolve(null);
  }
  return idxPromise;
}

/** Kiểm tra file asset tuỳ chọn có tồn tại trên server hay không. */
export async function hasOptionalAsset(dir, file) {
  const idx = await getOptionalAssets();
  return !!(idx && Array.isArray(idx[dir]) && idx[dir].includes(file));
}
