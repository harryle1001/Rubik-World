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
  const targetDataDir = argVal('--target-data-dir', process.env.DATA_DIR || '');
  const overwriteJson = process.argv.includes('--overwrite-json');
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
      // Don ban ghi __legacy_json cu (server khong doc cot nay)
      await client.query("DELETE FROM docs WHERE col = '__legacy_json'");
      for (const r of rows) {
        await client.query(
          'INSERT INTO docs (col, id, v, updated_at) VALUES ($1, $2, $3, NOW()) ON CONFLICT (col, id) DO UPDATE SET v = EXCLUDED.v, updated_at = NOW()',
          [String(r.col), String(r.id), String(r.v)]
        );
      }
      await client.query('COMMIT');
      console.log(`[import] Da ghi ${rows.length} ban ghi docs vao Postgres`);
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      throw e;
    } finally {
      client.release();
    }

    // Chep cac file JSON trang thai (admin.json, world.json, players.json...) sang DATA_DIR dich de server doc truc tiep
    const jsonFiles = ['admin.json', 'world.json', 'players.json', 'houses.json', 'builds.json', 'mg-top.json'];
    let copiedJson = 0;
    if (targetDataDir) {
      const destDir = path.resolve(targetDataDir);
      fs.mkdirSync(destDir, { recursive: true });
      for (const jf of jsonFiles) {
        const src = path.join(jsonDir, jf);
        const dst = path.join(destDir, jf);
        if (!fs.existsSync(src)) continue;
        const raw = fs.readFileSync(src, 'utf8').trim();
        if (!raw) continue;
        JSON.parse(raw); // dam bao JSON hop le
        if (overwriteJson || !fs.existsSync(dst)) {
          fs.copyFileSync(src, dst);
          copiedJson++;
          console.log(`[import] Da chep ${jf} -> ${dst}`);
        } else {
          console.log(`[import] Giu nguyen ${dst} da ton tai`);
        }
      }
    }
    console.log(`[import] Tong file JSON chep sang DATA_DIR: ${copiedJson}`);

    // Doi chieu tung ban ghi giua SQLite va Postgres
    const { rows: pgRows } = await pool.query('SELECT col, id, v FROM docs ORDER BY col, id');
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
