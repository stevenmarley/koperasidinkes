import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import path from "path";
import fs from "fs";

const dbPath = process.env.DATABASE_URL || "./data/koperasi.db";
const resolvedPath = path.resolve(/*turbopackIgnore: true*/ process.cwd(), dbPath);

// Pastikan direktori folder data tersedia
const dir = path.dirname(resolvedPath);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

// Inisialisasi SQLite dengan mode WAL untuk performa dan keamanan transaksi kasir
const sqlite = new Database(resolvedPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
sqlite.pragma("synchronous = NORMAL");

// Pastikan tabel cooperative_cash_ledger tersedia
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS cooperative_cash_ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    no_bukti TEXT NOT NULL UNIQUE,
    tanggal TEXT NOT NULL,
    jenis TEXT NOT NULL,
    kategori TEXT NOT NULL,
    nominal INTEGER NOT NULL,
    nama_pengelola TEXT,
    keterangan TEXT NOT NULL,
    shift_id INTEGER REFERENCES shifts(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_cash_ledger_no ON cooperative_cash_ledger(no_bukti);
  CREATE INDEX IF NOT EXISTS idx_cash_ledger_tgl ON cooperative_cash_ledger(tanggal);
  CREATE INDEX IF NOT EXISTS idx_cash_ledger_jenis ON cooperative_cash_ledger(jenis);
  CREATE INDEX IF NOT EXISTS idx_cash_ledger_shift ON cooperative_cash_ledger(shift_id);
`);

export const db = drizzle(sqlite, { schema });
export { sqlite };
