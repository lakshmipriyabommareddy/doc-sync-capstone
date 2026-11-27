import fs from 'node:fs';
import path from 'node:path';

const MAX_RUNS = 500;
const SCHEMA = fs.readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');

/** Sync history in SQLite when node:sqlite is available, otherwise in memory. */
export async function openHistory({ dbPath } = {}) {
  let db = null;
  if (dbPath) {
    try {
      const { DatabaseSync } = await import('node:sqlite');
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      db = new DatabaseSync(dbPath);
      db.exec(SCHEMA);
    } catch {
      db = null;
    }
  }
  const memory = [];
  let nextId = 1;
  return {
    mode: db ? 'sqlite' : 'memory',
    record({ status, endpoints = 0, notFound = 0, error = null }) {
      const startedAt = new Date().toISOString();
      if (db) {
        db.prepare(
          'INSERT INTO sync_runs (started_at, status, endpoints, not_found, error) VALUES (?, ?, ?, ?, ?)',
        ).run(startedAt, status, endpoints, notFound, error);
        db.prepare('DELETE FROM sync_runs WHERE id NOT IN (SELECT id FROM sync_runs ORDER BY id DESC LIMIT ?)').run(MAX_RUNS);
        return;
      }
      memory.unshift({ id: nextId++, startedAt, status, endpoints, notFound, error });
      memory.length = Math.min(memory.length, MAX_RUNS);
    },
    list(limit = 20) {
      if (db) {
        return db
          .prepare('SELECT id, started_at, status, endpoints, not_found, error FROM sync_runs ORDER BY id DESC LIMIT ?')
          .all(limit)
          .map((row) => ({
            id: Number(row.id),
            startedAt: row.started_at,
            status: row.status,
            endpoints: Number(row.endpoints),
            notFound: Number(row.not_found),
            error: row.error,
          }));
      }
      return memory.slice(0, limit);
    },
    close() {
      if (db) db.close();
    },
  };
}
