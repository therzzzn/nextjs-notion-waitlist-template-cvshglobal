import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const DEFAULT_DB_RELATIVE_PATH = "data/waitlist.db";

type GlobalWithDatabase = typeof globalThis & {
  __cvshWaitlistDb?: Database.Database;
  __cvshWaitlistDbPath?: string;
};

const globalWithDatabase = globalThis as GlobalWithDatabase;

export function getDatabasePath(): string {
  const configured = process.env.WAITLIST_DB_PATH?.trim();
  return path.resolve(process.cwd(), configured || DEFAULT_DB_RELATIVE_PATH);
}

export function getDatabase(): Database.Database {
  const dbPath = getDatabasePath();

  if (
    globalWithDatabase.__cvshWaitlistDb &&
    globalWithDatabase.__cvshWaitlistDbPath === dbPath
  ) {
    return globalWithDatabase.__cvshWaitlistDb;
  }

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const database = new Database(dbPath);
  database.pragma("journal_mode = WAL");
  database.exec(`
    CREATE TABLE IF NOT EXISTS signups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE INDEX IF NOT EXISTS idx_signups_created_at ON signups (created_at);
  `);

  globalWithDatabase.__cvshWaitlistDb = database;
  globalWithDatabase.__cvshWaitlistDbPath = dbPath;

  return database;
}
