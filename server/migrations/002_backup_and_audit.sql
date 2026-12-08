-- 002_backup_and_audit.sql: Nhật ký sao lưu hằng ngày + cột updated_at nếu bảng docs tạo từ bản cũ
ALTER TABLE docs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_docs_updated_at ON docs (updated_at);

CREATE TABLE IF NOT EXISTS backup_runs (
  id BIGSERIAL PRIMARY KEY,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  status TEXT NOT NULL,
  file_path TEXT,
  size_bytes BIGINT,
  row_count INTEGER,
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_backup_runs_started_at ON backup_runs (started_at DESC);
