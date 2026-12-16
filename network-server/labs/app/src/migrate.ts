// 7주차: 마이그레이션 파일을 순서대로 한 번씩만 적용합니다.
import { readdir, readFile } from 'node:fs/promises';
import { loadConfig } from './config.ts';
import { createPool } from './db.ts';

const pool = createPool(loadConfig().databaseUrl, 1);
await pool.query('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())');
const dir = new URL('../migrations/', import.meta.url);
for (const name of (await readdir(dir)).filter(n => n.endsWith('.sql')).sort()) {
  const done = await pool.query('SELECT 1 FROM schema_migrations WHERE name = $1', [name]);
  if (done.rowCount) { console.log('skip', name); continue; }
  const sql = await readFile(new URL(name, dir), 'utf8');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
    await client.query('COMMIT');
    console.log('applied', name);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
await pool.end();
