// migrate-to-postgres.js — Chuyển toàn bộ dữ liệu từ SQLite (rubik.db + WAL) sang Postgres và đối chiếu kiểm tra.
// Cách dùng: DATABASE_URL=postgresql://... node scripts/migrate-to-postgres.js [--sqlite path/to/rubik.db] [--json-dir path/to/data]
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { runMigrations, makePoolFromEnv } = require('../server/migrate');

function argVal(flag, fallback) {
  const i = process.argv.indexOf(flag);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

async function main() {
  const defaultDb = fs.existsSync(path.join(__dirname, '..', 'data', 'rubik.db'))
    ? path.join(__dirname, '..', 'data', 'rubik.db')
    : path.join(__dirname, '..', '..', 'Rubik-World', 'data', 'rubik.db');
  const sqlitePath = path.resolve(argVal('--sqlite', defaultDb));
  if (!fs.existsSync(sqlitePath)) throw new Error(`Khong tim thay file SQLite: ${sqlitePath}`);

  const jsonDir = path.resolve(argVal('--json-dir', path.dirname(sqlitePath)));
  const pool = makePoolFromEnv();

  try {
    const migRes = await runMigrations(pool);
    console.log(`[import] Migration: ${migRes.applied}/${migRes.total}`);

    const sq = new DatabaseSync(sqlitePath);
    const hasDocs = sq.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='docs'").get();
    if (!hasDocs) throw new Error(`SQLite ${sqlitePath} khong co bang docs`);

    const rows = sq.prepare('SELECT col, id, v FROM docs ORDER BY col, id').all();
    console.log(`[import] Doc tu SQLite (${sqlitePath}): ${rows.length} ban ghi`);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const r of rows) {
        await client.query(
          'INSERT INTO docs (col, id, v, updated_at) VALUES ($1, $2, $3, NOW()) ON CONFLICT (col, id) DO UPDATE SET v = EXCLUDED.v, updated_at = NOW()',
          [String(r.col), String(r.id), String(r.v)]
        );
      }

      // Neu co cac file JSON trang thai (admin.json, world.json, players.json, houses.json, builds.json, mg-top.json), sao luu them vao col '__legacy_json'
      const jsonFiles = ['admin.json', 'world.json', 'players.json', 'houses.json', 'builds.json', 'mg-top.json'];
      let jsonCount = 0;
      for (const jf of jsonFiles) {
        const fp = path.join(jsonDir, jf);
        if (!fs.existsSync(fp)) continue;
        const raw = fs.readFileSync(fp, 'utf8').trim();
        if (!raw) continue;
        JSON.parse(raw); // dam bao JSON hop le
        await client.query(
          'INSERT INTO docs (col, id, v, updated_at) VALUES ($1, $2, $3, NOW()) ON CONFLICT (col, id) DO UPDATE SET v = EXCLUDED.v, updated_at = NOW()',
          ['__legacy_json', jf, raw]
        );
        jsonCount++;
      }
      await client.query('COMMIT');
      console.log(`[import] Da ghi ${rows.length} ban ghi docs + ${jsonCount} file JSON vao Postgres`);
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      throw e;
    } finally {
      client.release();
    }

    // Doi chieu tung ban ghi giua SQLite va Postgres
    const { rows: pgRows } = await pool.query("SELECT col, id, v FROM docs WHERE col <> '__legacy_json' ORDER BY col, id");
    const pgMap = new Map(pgRows.map(r => [`${r.col}\u0000${r.id}`, r.v]));
    let mismatches = 0;
    const colCounts = {};
    for (const r of rows) {
      colCounts[r.col] = (colCounts[r.col] || 0) + 1;
      const got = pgMap.get(`${r.col}\u0000${r.id}`);
      if (got !== String(r.v)) {
        mismatches++;
        console.error(`[verify] SAI LECH o ${r.col}/${r.id}`);
      }
    }
    if (mismatches > 0) throw new Error(`Doi chieu that bai: ${mismatches} ban ghi khong khop`);
    console.log('[verify] Khop 100%:', JSON.stringify(colCounts));
  } finally {
    await pool.end();
  }
}

main().catch(err => {
  console.error('[import] LOI:', err.message);
  process.exit(1);
});
