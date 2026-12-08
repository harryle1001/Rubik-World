-- 001_init_docs.sql: Bảng tài liệu chính (col, id, v) + chỉ mục theo bộ sưu tập
CREATE TABLE IF NOT EXISTS docs (
  col TEXT NOT NULL,
  id TEXT NOT NULL,
  v TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (col, id)
);

CREATE INDEX IF NOT EXISTS idx_docs_col ON docs (col);
