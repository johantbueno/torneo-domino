// server/src/database.js
import Database from 'better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, '../../data/torneo.db')

let db

export function getDb() {
  if (!db) {
    db = new Database(DB_PATH)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    initSchema()
    runMigrations()
  }
  return db
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS torneos (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      fecha TEXT NOT NULL,
      sede TEXT DEFAULT '',
      rondas_totales INTEGER DEFAULT 7,
      ronda_actual INTEGER DEFAULT 1,
      estado TEXT DEFAULT 'activo',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS jugadores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      torneo_id TEXT NOT NULL,
      numero INTEGER,
      nombre TEXT NOT NULL,
      mesa TEXT,
      activo INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (torneo_id) REFERENCES torneos(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS rondas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      torneo_id TEXT NOT NULL,
      numero INTEGER NOT NULL,
      completada INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (torneo_id) REFERENCES torneos(id) ON DELETE CASCADE,
      UNIQUE(torneo_id, numero)
    );

    CREATE TABLE IF NOT EXISTS partidas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      torneo_id TEXT NOT NULL,
      ronda INTEGER NOT NULL,
      mesa TEXT NOT NULL,
      jugador1_id INTEGER NOT NULL,
      jugador2_id INTEGER NOT NULL,
      puntos1 INTEGER NOT NULL CHECK(puntos1 >= 0 AND puntos1 <= 200),
      puntos2 INTEGER NOT NULL CHECK(puntos2 >= 0 AND puntos2 <= 200),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (torneo_id) REFERENCES torneos(id) ON DELETE CASCADE,
      FOREIGN KEY (jugador1_id) REFERENCES jugadores(id),
      FOREIGN KEY (jugador2_id) REFERENCES jugadores(id)
    );

    CREATE INDEX IF NOT EXISTS idx_jugadores_torneo ON jugadores(torneo_id);
    CREATE INDEX IF NOT EXISTS idx_partidas_torneo ON partidas(torneo_id);
    CREATE INDEX IF NOT EXISTS idx_partidas_ronda ON partidas(torneo_id, ronda);
    CREATE INDEX IF NOT EXISTS idx_rondas_torneo ON rondas(torneo_id);
  `)
}

function runMigrations() {
  const cols = db.prepare('PRAGMA table_info(torneos)').all().map(c => c.name)
  if (!cols.includes('sede')) {
    db.exec("ALTER TABLE torneos ADD COLUMN sede TEXT DEFAULT ''")
  }
}
