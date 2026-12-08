// migrate.js — Trình chạy migration có phiên bản cho Postgres (server/migrations/*.sql).
// Có thể import runMigrations(pool) khi server khởi động, hoặc chạy trực tiếp: node server/migrate.js [--status]
const fs = require('fs');
const path = require('path');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

function listMigrations() {
  if (!fs.existsSync(MIGRATIONS_DIR)) return [];
  return fs.readdirSync(MIGRATIONS_DIR)
    .filter(f => /^\d+_.+\.sql$/i.test(f))
    .sort()
    .map(file => {
      const m = file.match(/^(\d+)_(.+)\.sql$/i);
      return { version: m[1], name: m[2], file, fullPath: path.join(MIGRATIONS_DIR, file) };
    });
}

async function ensureMigrationsTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function getAppliedVersions(pool) {
  await ensureMigrationsTable(pool);
  const { rows } = await pool.query('SELECT version, name, applied_at FROM schema_migrations ORDER BY version ASC');
  return new Map(rows.map(r => [r.version, r]));
}

async function runMigrations(pool, { logger = console } = {}) {
  const migrations = listMigrations();
  const applied = await getAppliedVersions(pool);
  const executed = [];

  for (const m of migrations) {
    if (applied.has(m.version)) continue;
    const sql = fs.readFileSync(m.fullPath, 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query(
        'INSERT INTO schema_migrations (version, name) VALUES ($1, $2)',
        [m.version, m.name]
      );
      await client.query('COMMIT');
      executed.push(m.file);
      logger.log(`[migrate] da ap dung: ${m.file}`);
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw new Error(`Migration ${m.file} that bai: ${err.message}`);
    } finally {
      client.release();
    }
  }
  return { total: migrations.length, applied: applied.size + executed.length, executed };
}

function makePoolFromEnv() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Thieu bien moi truong DATABASE_URL');
  const { Pool } = require('pg');
  const ssl = /localhost|127\.0\.0\.1/.test(url) || process.env.PGSSL === '0' ? false : { rejectUnauthorized: false };
  return new Pool({ connectionString: url, ssl, max: 4 });
}

if (require.main === module) {
  (async () => {
    const statusOnly = process.argv.includes('--status');
    const pool = makePoolFromEnv();
    try {
      if (statusOnly) {
        const applied = await getAppliedVersions(pool);
        for (const m of listMigrations()) {
          const hit = applied.get(m.version);
          console.log(`${hit ? '[OK]' : '[PENDING]'} ${m.file}${hit ? ` (${hit.applied_at.toISOString()})` : ''}`);
        }
      } else {
        const res = await runMigrations(pool);
        console.log(`[migrate] hoan tat: ${res.applied}/${res.total} migration (moi chay: ${res.executed.length})`);
      }
    } finally {
      await pool.end();
    }
  })().catch(err => {
    console.error('[migrate] LOI:', err.message);
    process.exit(1);
  });
}

module.exports = { runMigrations, listMigrations, getAppliedVersions, makePoolFromEnv };
