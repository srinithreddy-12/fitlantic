import * as SQLite from 'expo-sqlite';

const DEFAULT_GOAL_ML = 3000;
const MIN_GOAL_ML = 500;
const MAX_GOAL_ML = 10000;

const db = SQLite.openDatabaseSync('fitlantic.db');

db.execSync(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS water_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    amount_ml INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_water_created_at ON water_entries (created_at);
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
`);

// Entries are stored as UTC ISO strings. "Today" is the phone's local
// calendar day, so day boundaries are computed as local midnight
// converted to UTC — this keeps entries near midnight in the right day.
function todayRange(): { start: string; end: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

/** Local calendar date as "YYYY-MM-DD"; changes at local midnight. */
export function localDateKey(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addWater(amountMl: number): void {
  db.runSync(
    'INSERT INTO water_entries (amount_ml, created_at) VALUES (?, ?)',
    amountMl,
    new Date().toISOString()
  );
}

export function getTodayTotalMl(): number {
  const { start, end } = todayRange();
  const row = db.getFirstSync<{ total: number }>(
    'SELECT COALESCE(SUM(amount_ml), 0) AS total FROM water_entries WHERE created_at >= ? AND created_at < ?',
    start,
    end
  );
  return row?.total ?? 0;
}

export function getTodayEntryCount(): number {
  const { start, end } = todayRange();
  const row = db.getFirstSync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM water_entries WHERE created_at >= ? AND created_at < ?',
    start,
    end
  );
  return row?.n ?? 0;
}

/** Removes today's most recent entry. Returns the removed amount, or null if today has no entries. */
export function removeLastEntryToday(): number | null {
  const { start, end } = todayRange();
  const row = db.getFirstSync<{ id: number; amount_ml: number }>(
    'SELECT id, amount_ml FROM water_entries WHERE created_at >= ? AND created_at < ? ORDER BY id DESC LIMIT 1',
    start,
    end
  );
  if (!row) return null;
  db.runSync('DELETE FROM water_entries WHERE id = ?', row.id);
  return row.amount_ml;
}

export function getGoalMl(): number {
  const row = db.getFirstSync<{ value: string }>(
    "SELECT value FROM settings WHERE key = 'water_goal_ml'"
  );
  const parsed = row ? parseInt(row.value, 10) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_GOAL_ML;
}

export function setGoalMl(goalMl: number): number {
  const clamped = Math.min(MAX_GOAL_ML, Math.max(MIN_GOAL_ML, Math.round(goalMl)));
  db.runSync(
    "INSERT INTO settings (key, value) VALUES ('water_goal_ml', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    String(clamped)
  );
  return clamped;
}
