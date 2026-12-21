/**
 * Public read/consume APIs for the mobile app (no admin auth; device-scoped writes).
 * The Flutter/React-Native client calls these under /api/app/*.
 */
const express = require('express');
const { db } = require('./db');
const { badRequest, notFound, str, int, bool, audit } = require('./helpers');

const router = express.Router();

const CARD_SQL = `SELECT a.id, a.slug, a.name, a.description, a.habitat, a.region, a.diet, a.translations, a.facts,
  a.category_id, c.name AS category_name, c.color AS category_color, c.icon AS category_icon, c.slug AS category_slug,
  (SELECT p.filename FROM photos p WHERE p.animal_id=a.id ORDER BY p.is_cover DESC, p.sort_order ASC LIMIT 1) AS cover_filename
  FROM animals a JOIN categories c ON c.id=a.category_id WHERE a.status='published'`;

function parseCard(r) {
  return {
    id: r.id, slug: r.slug, name: r.name,
    description: r.description, habitat: r.habitat, region: r.region, diet: r.diet,
    translations: JSON.parse(r.translations || '{}'), facts: JSON.parse(r.facts || '[]'),
    category: { id: r.category_id, name: r.category_name, slug: r.category_slug, color: r.category_color, icon: r.category_icon },
    cover: r.cover_filename ? `/media/photos/${r.cover_filename}` : null,
  };
}
function shuffleSeeded(rows, seedStr) {
  let s = 0; const str0 = String(seedStr);
  for (let i = 0; i < str0.length; i++) s = (s * 31 + str0.charCodeAt(i)) >>> 0;
  return rows.map(r => ({ r, k: (s = (s * 1103515245 + 12345) >>> 0) })).sort((x, y) => x.k - y.k).map(x => x.r);
}

/* ---------- bootstrap: everything the app needs at launch ---------- */
router.get('/bootstrap', (req, res) => {
  const appearance = db.prepare(`SELECT * FROM appearance WHERE id=1`).get();
  const feed = db.prepare(`SELECT vertical_mode, random_count, photo_order, discover_layout FROM feed_settings WHERE id=1`).get();
  const sound = db.prepare(`SELECT pronunciation_enabled, animal_sounds_enabled, autoplay_audio, default_volume, fallback_language FROM sound_settings WHERE id=1`).get();
  const eng = db.prepare(`SELECT comments_enabled, likes_enabled, bookmarks_enabled, sharing_enabled, saved_filters_enabled,
      parental_controls_enabled, screen_time_limit_minutes, bedtime_start, bedtime_end, daily_audio_plays_limit FROM engagement_settings WHERE id=1`).get();
  res.json({
    app_name: appearance.app_name,
    appearance: { logo: appearance.logo_path || null, splash: appearance.splash_path || null, colors: {
      primary: appearance.primary_color, secondary: appearance.secondary_color, accent: appearance.accent_color,
      background: appearance.background_color, text: appearance.text_color }, font_family: appearance.font_family,
      dark_mode_support: !!appearance.dark_mode_support },
    navigation: JSON.parse(appearance.nav_items || '[]'),
    screens: db.prepare(`SELECT screen_key, title, subtitle, enabled, layout, config FROM screens WHERE enabled=1 ORDER BY sort_order`).all()
      .map(s => ({ ...s, config: JSON.parse(s.config || '{}') })),
    languages: db.prepare(`SELECT code, name, native_name, is_default FROM languages WHERE enabled=1 ORDER BY is_default DESC, sort_order`).all(),
    default_language: db.prepare(`SELECT code FROM languages WHERE is_default=1`).get()?.code || 'en',
    feed, sound,
    engagement: { ...eng, comments_enabled: !!eng.comments_enabled, likes_enabled: !!eng.likes_enabled,
      bookmarks_enabled: !!eng.bookmarks_enabled, sharing_enabled: !!eng.sharing_enabled,
      saved_filters_enabled: !!eng.saved_filters_enabled, parental_controls_enabled: !!eng.parental_controls_enabled },
    pages: db.prepare(`SELECT slug, title, body FROM content_pages`).all(),
  });
});

/* ---------- feed (vertical order) ---------- */
router.get('/feed', (req, res) => {
  const f = db.prepare(`SELECT * FROM feed_settings WHERE id=1`).get();
  let rows = db.prepare(`${CARD_SQL}`).all().map(parseCard);
  if (f.vertical_mode === 'newest') rows.sort((a, b) => b.id - a.id);
  else if (f.vertical_mode === 'random') rows = shuffleSeeded(rows, req.query.seed || 'daily').slice(0, f.random_count);
  res.json({ mode: f.vertical_mode, items: rows });
});

/* ---------- discover (random selection / layout) ---------- */
router.get('/discover', (req, res) => {
  const f = db.prepare(`SELECT * FROM feed_settings WHERE id=1`).get();
  let rows = db.prepare(`${CARD_SQL}`).all();
  if (req.query.category) rows = rows.filter(r => r.category_slug === req.query.category);
  rows = shuffleSeeded(rows.map(parseCard), req.query.seed || req.query.device_id || 'discover');
  const count = Math.min(int(req.query.count, f.random_count) || f.random_count, 100);
  res.json({ layout: f.discover_layout, items: rows.slice(0, count) });
});

/* ---------- categories ---------- */
router.get('/categories', (req, res) => {
  const rows = db.prepare(`SELECT c.id, c.slug, c.name, c.description, c.translations, c.color, c.icon,
      (SELECT COUNT(*) FROM animals a WHERE a.category_id=c.id AND a.status='published') AS animal_count,
      (SELECT p.filename FROM photos p JOIN animals a ON a.id=p.animal_id
        WHERE a.category_id=c.id AND a.status='published' AND p.is_cover=1 ORDER BY p.sort_order LIMIT 1) AS cover_filename
    FROM categories c WHERE c.status='published' ORDER BY c.sort_order`).all();
  res.json(rows.map(c => ({ ...c, translations: JSON.parse(c.translations || '{}'),
    cover: c.cover_filename ? `/media/photos/${c.cover_filename}` : null })));
});

/* ---------- animal detail ---------- */
router.get('/animals/:slug', (req, res) => {
  const a = db.prepare(`${CARD_SQL.replace('WHERE a.status=\'published\'', 'WHERE a.slug = ? AND a.status=\'published\'')}`).get(req.params.slug);
  if (!a) return notFound(res, 'Animal');
  const f = db.prepare(`SELECT photo_order FROM feed_settings WHERE id=1`).get();
  let photos = db.prepare(`SELECT id, filename, caption, is_cover, sort_order FROM photos WHERE animal_id=?`).all(a.id);
  if (f.photo_order === 'newest') photos.sort((x, y) => y.id - x.id);
  else if (f.photo_order === 'random') photos = shuffleSeeded(photos, req.query.seed || a.slug);
  else photos.sort((x, y) => (y.is_cover - x.is_cover) || (x.sort_order - y.sort_order));
  const audio = db.prepare(`SELECT type, language, filename, duration_ms FROM audio WHERE animal_id=?`).all(a.id)
    .map(x => ({ ...x, url: `/media/audio/${x.filename}` }));
  db.prepare(`INSERT INTO analytics_events (type, animal_id, device_id, language) VALUES ('view', ?, ?, ?)`)
    .run(a.id, str(req.query.device_id, 60), str(req.query.lang, 8));
  res.json({ ...parseCard(a), photos: photos.map(p => ({ ...p, url: `/media/photos/${p.filename}` })),
    audio: { pronunciations: audio.filter(x => x.type === 'pronunciation'), sounds: audio.filter(x => x.type === 'sound') } });
});

/* ---------- recommendations ---------- */
router.get('/animals/:slug/recommendations', (req, res) => {
  const a = db.prepare(`SELECT id, category_id FROM animals WHERE slug=? AND status='published'`).get(req.params.slug);
  if (!a) return notFound(res, 'Animal');
  const cfg = db.prepare(`SELECT * FROM recommendation_settings WHERE id=1`).get();
  const cardFor = (row) => parseCard(db.prepare(`${CARD_SQL.replace("WHERE a.status='published'", 'WHERE a.id = ?')}`).get(row.id));
  if (cfg.mode === 'manual') {
    const rows = db.prepare(`SELECT recommended_id AS id FROM recommendations WHERE animal_id=? ORDER BY sort_order`).all(a.id).map(cardFor).filter(Boolean);
    return res.json({ mode: 'manual', items: rows });
  }
  let rows;
  if (cfg.mode === 'auto_same_category') {
    rows = db.prepare(`SELECT id FROM animals WHERE category_id=? AND status='published' AND id != ? ORDER BY sort_order LIMIT ?`)
      .all(a.category_id, a.id, cfg.auto_count);
  } else {
    rows = shuffleSeeded(db.prepare(`SELECT id FROM animals WHERE status='published' AND id != ?`).all(a.id), a.slug).slice(0, cfg.auto_count);
  }
  res.json({ mode: cfg.mode, items: rows.map(cardFor).filter(Boolean) });
});

/* ---------- animal of the day ---------- */
router.get('/animal-of-the-day', (req, res) => {
  const today = (req.query.date || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const settings = db.prepare(`SELECT * FROM aotd_settings WHERE id=1`).get();
  const entry = db.prepare(`SELECT animal_id FROM aotd_schedule WHERE date=?`).get(today);
  if (entry) {
    const a = db.prepare(`${CARD_SQL.replace("WHERE a.status='published'", 'WHERE a.id=? AND a.status=\'published\'')}`).get(entry.animal_id);
    if (a) return res.json({ date: today, source: 'scheduled', animal: parseCard(a) });
  }
  if (settings.strategy === 'manual_only') return res.json({ date: today, source: 'none', animal: null });
  let pool = db.prepare(`SELECT id FROM animals WHERE status='published'${settings.auto_source === 'featured' ? ' AND featured=1' : ''}`).all();
  if (!pool.length) return res.json({ date: today, source: 'none', animal: null });
  const picked = shuffleSeeded(pool, today)[0];
  const a = db.prepare(`${CARD_SQL.replace("WHERE a.status='published'", 'WHERE a.id=?')}`).get(picked.id);
  res.json({ date: today, source: 'auto', animal: parseCard(a) });
});

/* ---------- device events (analytics) ---------- */
router.post('/events', (req, res) => {
  const { type, animal_id, device_id, language } = req.body || {};
  if (!['view', 'audio_play', 'share', 'search'].includes(type)) return badRequest(res, 'type must be view | audio_play | share | search');
  const animal = animal_id ? db.prepare(`SELECT id FROM animals WHERE id=?`).get(int(animal_id)) : null;
  if (animal_id && !animal) return badRequest(res, 'animal_id does not exist');
  db.prepare(`INSERT INTO analytics_events (type, animal_id, device_id, language) VALUES (?,?,?,?)`)
    .run(type, animal?.id ?? null, str(device_id, 60) || 'unknown', str(language, 8));
  res.json({ ok: true });
});

/* ---------- likes / bookmarks / collection ---------- */
function gate(flag, res) {
  if (!flag) { res.status(403).json({ error: 'This feature is disabled by the administrator' }); return false; }
  return true;
}
router.post('/likes', (req, res) => {
  const s = db.prepare(`SELECT likes_enabled FROM engagement_settings WHERE id=1`).get();
  if (!gate(!!s.likes_enabled, res)) return;
  const { animal_id, device_id, on } = req.body || {};
  const animal = db.prepare(`SELECT id FROM animals WHERE id=? AND status='published'`).get(int(animal_id));
  if (!animal) return notFound(res, 'Animal');
  if (on === false) {
    db.prepare(`DELETE FROM likes WHERE animal_id=? AND device_id=?`).run(animal.id, str(device_id, 60) || 'unknown');
    return res.json({ ok: true, liked: false });
  }
  db.prepare(`INSERT OR IGNORE INTO likes (animal_id, device_id) VALUES (?,?)`).run(animal.id, str(device_id, 60) || 'unknown');
  res.json({ ok: true, liked: true });
});

router.post('/bookmarks', (req, res) => {
  const s = db.prepare(`SELECT bookmarks_enabled FROM engagement_settings WHERE id=1`).get();
  if (!gate(!!s.bookmarks_enabled, res)) return;
  const { animal_id, device_id, on, folder } = req.body || {};
  const animal = db.prepare(`SELECT id FROM animals WHERE id=? AND status='published'`).get(int(animal_id));
  if (!animal) return notFound(res, 'Animal');
  const dev = str(device_id, 60) || 'unknown';
  if (on === false) {
    db.prepare(`DELETE FROM bookmarks WHERE animal_id=? AND device_id=?`).run(animal.id, dev);
    return res.json({ ok: true, saved: false });
  }
  db.prepare(`INSERT INTO bookmarks (animal_id, device_id, folder) VALUES (?,?,?) ON CONFLICT(animal_id, device_id) DO UPDATE SET folder=excluded.folder`)
    .run(animal.id, dev, str(folder, 60) || 'saved');
  res.json({ ok: true, saved: true });
});

router.get('/collection', (req, res) => {
  const dev = str(req.query.device_id, 60);
  if (!dev) return badRequest(res, 'device_id required');
  const likes = db.prepare(`${CARD_SQL.replace("WHERE a.status='published'", "WHERE a.status='published' AND a.id IN (SELECT animal_id FROM likes WHERE device_id=?)")} ORDER BY a.name`).all(dev).map(parseCard);
  const bookmarks = db.prepare(`${CARD_SQL.replace("WHERE a.status='published'", "WHERE a.status='published' AND a.id IN (SELECT animal_id FROM bookmarks WHERE device_id=?)")} ORDER BY a.name`).all(dev).map(parseCard);
  res.json({ likes, bookmarks });
});

/* ---------- saved filters ---------- */
router.get('/saved-filters', (req, res) => {
  const dev = str(req.query.device_id, 60);
  if (!dev) return badRequest(res, 'device_id required');
  res.json(db.prepare(`SELECT id, name, filters FROM saved_filters WHERE device_id=? ORDER BY created_at DESC`).all(dev)
    .map(r => ({ ...r, filters: JSON.parse(r.filters || '{}') })));
});
router.post('/saved-filters', (req, res) => {
  const s = db.prepare(`SELECT saved_filters_enabled FROM engagement_settings WHERE id=1`).get();
  if (!gate(!!s.saved_filters_enabled, res)) return;
  const { device_id, name, filters } = req.body || {};
  if (!device_id || !name) return badRequest(res, 'device_id and name are required');
  const info = db.prepare(`INSERT INTO saved_filters (device_id, name, filters) VALUES (?,?,?)`)
    .run(str(device_id, 60), str(name, 80), JSON.stringify(filters && typeof filters === 'object' ? filters : {}));
  res.status(201).json({ ok: true, id: info.lastInsertRowid });
});
router.delete('/saved-filters/:id', (req, res) => {
  db.prepare(`DELETE FROM saved_filters WHERE id=? AND device_id=?`).run(req.params.id, str(req.query.device_id, 60));
  res.json({ ok: true });
});

/* ---------- sharing ---------- */
router.post('/shares', (req, res) => {
  const s = db.prepare(`SELECT sharing_enabled FROM engagement_settings WHERE id=1`).get();
  if (!gate(!!s.sharing_enabled, res)) return;
  const { animal_id, device_id, channel } = req.body || {};
  const animal = animal_id ? db.prepare(`SELECT id FROM animals WHERE id=?`).get(int(animal_id)) : null;
  db.prepare(`INSERT INTO shares (animal_id, device_id, channel) VALUES (?,?,?)`)
    .run(animal?.id ?? null, str(device_id, 60) || 'unknown', str(channel, 40) || 'generic');
  db.prepare(`INSERT INTO analytics_events (type, animal_id, device_id) VALUES ('share', ?, ?)`).run(animal?.id ?? null, str(device_id, 60) || 'unknown');
  res.json({ ok: true });
});

/* ---------- comments (OFF by default) ---------- */
router.get('/animals/:slug/comments', (req, res) => {
  const a = db.prepare(`SELECT id FROM animals WHERE slug=? AND status='published'`).get(req.params.slug);
  if (!a) return notFound(res, 'Animal');
  const s = db.prepare(`SELECT comments_enabled FROM engagement_settings WHERE id=1`).get();
  if (!s.comments_enabled) return res.json({ enabled: false, comments: [] });
  res.json({ enabled: true, comments: db.prepare(`SELECT id, author_name, body, created_at FROM comments WHERE animal_id=? AND status='approved' ORDER BY created_at DESC`).all(a.id) });
});
router.post('/animals/:slug/comments', (req, res) => {
  const s = db.prepare(`SELECT comments_enabled, comments_require_approval FROM engagement_settings WHERE id=1`).get();
  if (!s.comments_enabled) return res.status(403).json({ error: 'Comments are disabled by the administrator' });
  const a = db.prepare(`SELECT id FROM animals WHERE slug=? AND status='published'`).get(req.params.slug);
  if (!a) return notFound(res, 'Animal');
  const body = str(req.body?.body, 1000).trim();
  if (!body) return badRequest(res, 'Comment body is required');
  const blocked = String(db.prepare(`SELECT blocked_words FROM engagement_settings WHERE id=1`).get().blocked_words || '')
    .split(',').map(w => w.trim().toLowerCase()).filter(Boolean);
  if (blocked.some(w => body.toLowerCase().includes(w))) return res.status(400).json({ error: 'Comment was blocked by the word filter' });
  const status = s.comments_require_approval ? 'pending' : 'approved';
  const info = db.prepare(`INSERT INTO comments (animal_id, device_id, author_name, body, status) VALUES (?,?,?,?,?)`)
    .run(a.id, str(req.body?.device_id, 60) || 'unknown', str(req.body?.author_name, 40) || 'Kid', body, status);
  audit(req, 'comment_received', 'comment', info.lastInsertRowid, { animal_id: a.id, status });
  res.status(201).json({ ok: true, status, id: info.lastInsertRowid });
});

/* ---------- reports ---------- */
router.post('/reports', (req, res) => {
  const { animal_id, comment_id, device_id, reason, details } = req.body || {};
  if (!reason) return badRequest(res, 'reason is required');
  if (comment_id && !db.prepare(`SELECT id FROM comments WHERE id=?`).get(int(comment_id))) return badRequest(res, 'comment_id does not exist');
  if (!comment_id && animal_id && !db.prepare(`SELECT id FROM animals WHERE id=?`).get(int(animal_id))) return badRequest(res, 'animal_id does not exist');
  const info = db.prepare(`INSERT INTO reports (animal_id, comment_id, device_id, reason, details) VALUES (?,?,?,?,?)`)
    .run(animal_id ? int(animal_id) : null, comment_id ? int(comment_id) : null, str(device_id, 60) || 'unknown', str(reason, 120), str(details, 1000));
  audit(req, 'report_received', 'report', info.lastInsertRowid, { reason });
  res.status(201).json({ ok: true, id: info.lastInsertRowid });
});

module.exports = router;
