import initSqlJs, { type Database } from 'sql.js';
import path from 'path';
import fs from 'fs';

let db: Database;

export function getDB(): Database {
  return db;
}

export function saveDB() {
  const data = db.export();
  const buffer = Buffer.from(data);
  const dbPath = path.join(process.cwd(), 'data', 'library.db');
  fs.writeFileSync(dbPath, buffer);
}

export function queryAll<T = Record<string, unknown>>(sql: string, params?: (string | number | null)[]): T[] {
  const stmt = db.prepare(sql);
  if (params) stmt.bind(params);
  const results: T[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject() as T;
    results.push(row);
  }
  stmt.free();
  return results;
}

export function queryOne<T = Record<string, unknown>>(sql: string, params?: (string | number | null)[]): T | undefined {
  const results = queryAll<T>(sql, params);
  return results[0];
}

export function run(sql: string, params?: (string | number | null)[]): void {
  db.run(sql, params);
  saveDB();
}

export async function initDB() {
  const SQL = await initSqlJs();
  const dbPath = path.join(process.cwd(), 'data', 'library.db');
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
    return;
  }

  db = new SQL.Database();

  db.run(`
    CREATE TABLE IF NOT EXISTS floors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      order_num INTEGER NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS areas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      floor_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      row_count INTEGER NOT NULL,
      col_count INTEGER NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS seats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      area_id INTEGER NOT NULL,
      row_num INTEGER NOT NULL,
      col_num INTEGER NOT NULL,
      label TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS time_slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      label TEXT NOT NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      seat_id INTEGER NOT NULL,
      time_slot_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      checkin_at TEXT,
      checkout_at TEXT,
      cancelled_at TEXT,
      expire_reason TEXT
    );
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_reservations_user ON reservations(user_id, date);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_reservations_seat ON reservations(seat_id, date, time_slot_id);`);

  const floors: [string, number][] = [
    ['1楼', 1],
    ['2楼', 2],
    ['3楼', 3],
  ];
  for (const [name, order_num] of floors) {
    db.run('INSERT INTO floors (name, order_num) VALUES (?, ?)', [name, order_num]);
  }

  const areas: [number, string, number, number][] = [
    [1, 'A区-静修室', 4, 6],
    [1, 'B区-研讨室', 3, 8],
    [2, 'C区-阅览室', 5, 6],
    [2, 'D区-电子阅览室', 4, 8],
    [3, 'E区-自习室', 6, 8],
    [3, 'F区-期刊室', 3, 6],
  ];
  const areaIds: number[] = [];
  for (const [floor_id, name, row_count, col_count] of areas) {
    db.run('INSERT INTO areas (floor_id, name, row_count, col_count) VALUES (?, ?, ?, ?)', [
      floor_id, name, row_count, col_count,
    ]);
    const row = queryOne('SELECT last_insert_rowid() as id');
    areaIds.push(row.id as number);
  }

  for (let i = 0; i < areaIds.length; i++) {
    const areaId = areaIds[i];
    const [, , rowCount, colCount] = areas[i];
    for (let r = 1; r <= rowCount; r++) {
      for (let c = 1; c <= colCount; c++) {
        const label = `${r}-${c}`;
        db.run('INSERT INTO seats (area_id, row_num, col_num, label) VALUES (?, ?, ?, ?)', [
          areaId, r, c, label,
        ]);
      }
    }
  }

  const timeSlots: [string, string, string][] = [
    ['08:00', '10:00', '08:00-10:00'],
    ['10:00', '12:00', '10:00-12:00'],
    ['12:00', '14:00', '12:00-14:00'],
    ['14:00', '16:00', '14:00-16:00'],
    ['16:00', '18:00', '16:00-18:00'],
    ['18:00', '20:00', '18:00-20:00'],
    ['20:00', '22:00', '20:00-22:00'],
  ];
  for (const [start_time, end_time, label] of timeSlots) {
    db.run('INSERT INTO time_slots (start_time, end_time, label) VALUES (?, ?, ?)', [
      start_time, end_time, label,
    ]);
  }

  saveDB();
}
