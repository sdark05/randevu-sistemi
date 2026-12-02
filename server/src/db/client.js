import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';
import { config } from '../config.js';

// Yerel SQLite dosyası kullanılıyorsa klasörünü oluştur (ör. ./data).
function ensureLocalDir(url) {
  if (!url.startsWith('file:')) return;
  const filePath = url.slice('file:'.length);
  if (!filePath || filePath === ':memory:') return;
  fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
}

ensureLocalDir(config.databaseUrl);

// Aynı istemci hem yerel dosya (file:...) hem de Turso (libsql://...) ile çalışır.
export const db = createClient({
  url: config.databaseUrl,
  authToken: config.databaseAuthToken,
});

/** libsql sonucunu düz JavaScript nesnelerine çevirir. */
export function rowsToObjects(result) {
  return result.rows.map((row) =>
    Object.fromEntries(result.columns.map((column, i) => [column, row[i]]))
  );
}

/**
 * Yardımcı sorgu fonksiyonları. `exec` parametresi bir transaction nesnesi
 * olabilir; verilmezse ana bağlantı kullanılır.
 */
export async function queryAll(sql, args = [], exec = db) {
  const result = await exec.execute({ sql, args });
  return rowsToObjects(result);
}

export async function queryOne(sql, args = [], exec = db) {
  const rows = await queryAll(sql, args, exec);
  return rows[0] ?? null;
}

export async function run(sql, args = [], exec = db) {
  const result = await exec.execute({ sql, args });
  return {
    changes: result.rowsAffected,
    lastId: result.lastInsertRowid != null ? Number(result.lastInsertRowid) : null,
  };
}

/** Bir işlemi "write" transaction içinde çalıştırır; hata olursa geri alır. */
export async function withTransaction(work) {
  const tx = await db.transaction('write');
  try {
    const result = await work(tx);
    await tx.commit();
    return result;
  } catch (err) {
    await tx.rollback().catch(() => {});
    throw err;
  } finally {
    tx.close();
  }
}
