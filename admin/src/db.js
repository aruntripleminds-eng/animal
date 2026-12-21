/**
 * Database layer — node:sqlite (built into Node >= 22.5, zero native deps).
 * Location: <project>/data/animal_admin.db (override with DATABASE_URL=file:...)
 */
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
let dbFile = process.env.DATABASE_URL || '';
if (dbFile.startsWith('file:')) dbFile = dbFile.slice(5);
if (!dbFile) dbFile = path.join(ROOT, 'data', 'animal_admin.db');
fs.mkdirSync(path.dirname(dbFile), { recursive: true });

const db = new DatabaseSync(dbFile);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK(role IN ('admin','editor','viewer')) DEFAULT 'editor',
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_login TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  username TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT '',
  entity_id TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  ip TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  translations TEXT NOT NULL DEFAULT '{}',   -- {"de":{"name":"Zoo","description":"..."}}
  color TEXT NOT NULL DEFAULT '#4CAF50',
  icon TEXT NOT NULL DEFAULT '🐾',
  cover_photo_id INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK(status IN ('published','hidden','draft')) DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS animals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  translations TEXT NOT NULL DEFAULT '{}',   -- {"de":{"name":"Hund","description":"...","facts":["..."]}}
  description TEXT NOT NULL DEFAULT '',
  facts TEXT NOT NULL DEFAULT '[]',          -- ["Fun fact one","Fun fact two"]
  habitat TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '',
  diet TEXT NOT NULL DEFAULT '',
  lifespan TEXT NOT NULL DEFAULT '',
  size TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK(status IN ('published','hidden','draft')) DEFAULT 'draft',
  featured INTEGER NOT NULL DEFAULT 0,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  is_cover INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  size INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audio (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK(type IN ('pronunciation','sound')),
  language TEXT NOT NULL DEFAULT '',          -- required for pronunciation, '' for animal sound
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL DEFAULT '',
  duration_ms INTEGER NOT NULL DEFAULT 0,
  size INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_audio_unique ON audio(animal_id, type, language);

CREATE TABLE IF NOT EXISTS feed_settings (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  vertical_mode TEXT NOT NULL CHECK(vertical_mode IN ('manual','random','newest')) DEFAULT 'manual',
  random_count INTEGER NOT NULL DEFAULT 12,
  photo_order TEXT NOT NULL CHECK(photo_order IN ('manual','newest','random')) DEFAULT 'manual',
  discover_layout TEXT NOT NULL DEFAULT 'grid',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS aotd_schedule (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT UNIQUE NOT NULL,                  -- YYYY-MM-DD
  animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS aotd_settings (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  strategy TEXT NOT NULL CHECK(strategy IN ('auto','manual_only')) DEFAULT 'auto',
  auto_source TEXT NOT NULL CHECK(auto_source IN ('all_published','featured')) DEFAULT 'all_published'
);

CREATE TABLE IF NOT EXISTS recommendations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  recommended_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE(animal_id, recommended_id)
);

CREATE TABLE IF NOT EXISTS recommendation_settings (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  mode TEXT NOT NULL CHECK(mode IN ('manual','auto_same_category','auto_random')) DEFAULT 'auto_same_category',
  auto_count INTEGER NOT NULL DEFAULT 4
);

CREATE TABLE IF NOT EXISTS likes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(animal_id, device_id)
);

CREATE TABLE IF NOT EXISTS bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  folder TEXT NOT NULL DEFAULT 'saved',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(animal_id, device_id)
);

CREATE TABLE IF NOT EXISTS saved_filters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_id TEXT NOT NULL,
  name TEXT NOT NULL,
  filters TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS shares (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'generic',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  author_name TEXT NOT NULL DEFAULT 'Kid',
  body TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','approved','hidden','rejected')) DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  moderated_by TEXT,
  moderated_at TEXT
);

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  animal_id INTEGER,
  comment_id INTEGER,
  device_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK(status IN ('open','resolved','dismissed')) DEFAULT 'open',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_by TEXT,
  resolved_at TEXT
);

CREATE TABLE IF NOT EXISTS engagement_settings (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  comments_enabled INTEGER NOT NULL DEFAULT 0,          -- OFF by default
  comments_require_approval INTEGER NOT NULL DEFAULT 1,
  likes_enabled INTEGER NOT NULL DEFAULT 1,
  bookmarks_enabled INTEGER NOT NULL DEFAULT 1,
  sharing_enabled INTEGER NOT NULL DEFAULT 1,
  saved_filters_enabled INTEGER NOT NULL DEFAULT 1,
  parental_controls_enabled INTEGER NOT NULL DEFAULT 0,
  parental_pin TEXT NOT NULL DEFAULT '',
  screen_time_limit_minutes INTEGER NOT NULL DEFAULT 0, -- 0 = no limit
  bedtime_start TEXT NOT NULL DEFAULT '',
  bedtime_end TEXT NOT NULL DEFAULT '',
  daily_audio_plays_limit INTEGER NOT NULL DEFAULT 0,
  blocked_words TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS appearance (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  app_name TEXT NOT NULL DEFAULT 'Animal Names Generator',
  logo_path TEXT NOT NULL DEFAULT '',
  splash_path TEXT NOT NULL DEFAULT '',
  primary_color TEXT NOT NULL DEFAULT '#3EC27F',
  secondary_color TEXT NOT NULL DEFAULT '#FFC94D',
  accent_color TEXT NOT NULL DEFAULT '#5BA8F5',
  background_color TEXT NOT NULL DEFAULT '#FFF9EF',
  text_color TEXT NOT NULL DEFAULT '#2B2B2B',
  font_family TEXT NOT NULL DEFAULT 'rounded',
  dark_mode_support INTEGER NOT NULL DEFAULT 0,
  nav_items TEXT NOT NULL DEFAULT '["home","discover","categories","collection","more"]',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS screens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  screen_key TEXT UNIQUE NOT NULL,            -- home, discover, categories, detail, collection, more
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1,
  layout TEXT NOT NULL DEFAULT 'default',     -- per-screen layout option
  config TEXT NOT NULL DEFAULT '{}',          -- free per-screen config the app reads
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS languages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,                  -- en, de, es ...
  name TEXT NOT NULL,
  native_name TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1,
  is_default INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sound_settings (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  pronunciation_enabled INTEGER NOT NULL DEFAULT 1,
  animal_sounds_enabled INTEGER NOT NULL DEFAULT 1,
  autoplay_audio INTEGER NOT NULL DEFAULT 0,
  default_volume INTEGER NOT NULL DEFAULT 80,
  fallback_language TEXT NOT NULL DEFAULT 'en'
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'general',       -- general | aotd | new_content
  scheduled_at TEXT,
  status TEXT NOT NULL CHECK(status IN ('draft','scheduled','sent','cancelled')) DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS content_pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,                  -- help | privacy
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,                         -- view | audio_play | share | search
  animal_id INTEGER,
  device_id TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_events_type_time ON analytics_events(type, created_at);
`);

/* ---------- singletons ---------- */
function ensureRow(table, columns) {
  const row = db.prepare(`SELECT id FROM ${table} WHERE id = 1`).get();
  if (!row) {
    db.prepare(`INSERT INTO ${table} (id) VALUES (1)`).run();
    if (columns) applyDefaults(table, columns);
  }
}
function applyDefaults(table, cols) {
  const keys = Object.keys(cols);
  if (!keys.length) return;
  db.prepare(`UPDATE ${table} SET ${keys.map(k => `${k} = ?`).join(', ')} WHERE id = 1`).run(...keys.map(k => cols[k]));
}

ensureRow('feed_settings', { vertical_mode: 'manual', random_count: 12, photo_order: 'manual', discover_layout: 'grid' });
ensureRow('aotd_settings', { strategy: 'auto', auto_source: 'all_published' });
ensureRow('recommendation_settings', { mode: 'auto_same_category', auto_count: 4 });
ensureRow('engagement_settings', {
  comments_enabled: 0, comments_require_approval: 1, likes_enabled: 1, bookmarks_enabled: 1,
  sharing_enabled: 1, saved_filters_enabled: 1, parental_controls_enabled: 0, parental_pin: '',
  screen_time_limit_minutes: 0, bedtime_start: '', bedtime_end: '', daily_audio_plays_limit: 0, blocked_words: ''
});
ensureRow('appearance', {});
ensureRow('sound_settings', { pronunciation_enabled: 1, animal_sounds_enabled: 1, autoplay_audio: 0, default_volume: 80, fallback_language: 'en' });

/* ---------- helpers ---------- */
const J = (v, fallback) => { try { const p = JSON.parse(v); return p ?? fallback; } catch { return fallback; } };
const parseAnimal = (a) => a && ({
  ...a,
  translations: J(a.translations, {}),
  facts: J(a.facts, []),
  featured: !!a.featured,
});
const parseCategory = (c) => c && ({ ...c, translations: J(c.translations, {}) });

function nextSort(table, where, params) {
  const row = db.prepare(`SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM ${table} ${where ? 'WHERE ' + where : ''}`).get(...(params || []));
  return row.n;
}

module.exports = { db, dbFile, ROOT, J, parseAnimal, parseCategory, nextSort, ensureRow, applyDefaults };
