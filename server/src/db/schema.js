import { db } from './client.js';

const statements = [
  `CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    phone         TEXT,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  )`,

  `CREATE TABLE IF NOT EXISTS services (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT    NOT NULL,
    description  TEXT,
    duration_min INTEGER NOT NULL CHECK (duration_min > 0),
    price        REAL    NOT NULL DEFAULT 0 CHECK (price >= 0),
    is_active    INTEGER NOT NULL DEFAULT 1,
    created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
  )`,

  `CREATE TABLE IF NOT EXISTS business_hours (
    day_of_week INTEGER PRIMARY KEY CHECK (day_of_week BETWEEN 0 AND 6),
    is_open     INTEGER NOT NULL DEFAULT 1,
    open_time   TEXT    NOT NULL DEFAULT '09:00',
    close_time  TEXT    NOT NULL DEFAULT '18:00'
  )`,

  `CREATE TABLE IF NOT EXISTS appointments (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id        INTEGER REFERENCES users(id) ON DELETE SET NULL,
    service_id     INTEGER NOT NULL REFERENCES services(id),
    customer_name  TEXT    NOT NULL,
    customer_phone TEXT,
    customer_email TEXT,
    date           TEXT    NOT NULL,
    start_time     TEXT    NOT NULL,
    end_time       TEXT    NOT NULL,
    price          REAL    NOT NULL DEFAULT 0,
    status         TEXT    NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
    note           TEXT,
    created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at     TEXT    NOT NULL DEFAULT (datetime('now'))
  )`,

  'CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(date, start_time)',
  'CREATE INDEX IF NOT EXISTS idx_appointments_user ON appointments(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status)',
];

export const TABLES = ['appointments', 'business_hours', 'services', 'users'];

export async function initSchema() {
  try {
    await db.execute('PRAGMA foreign_keys = ON');
  } catch {
    /* Bazı uzak sunucularda PRAGMA desteklenmeyebilir; kritik değil. */
  }
  await db.batch(statements, 'write');
}

export async function dropSchema() {
  await db.batch(
    TABLES.map((table) => `DROP TABLE IF EXISTS ${table}`),
    'write'
  );
}
