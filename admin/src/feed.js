/** Feed & Discover: vertical order mode, photo order, random count, Animal-of-the-Day schedule, recommendations. */
const express = require('express');
const { db } = require('./db');
const { requireAuth, requirePerm, requireWrite, audit, badRequest, notFound, str, int } = require('./helpers');

const router = express.Router();
router.use(requireAuth, requirePerm('feed'), requireWrite);

const FEED_SQL = `SELECT a.id, a.slug, a.name, a.status, a.featured, a.sort_order, c.name AS category_name, c.id AS category_id,
  (SELECT p.filename FROM photos p WHERE p.animal_id=a.id ORDER BY p.is_cover DESC, p.sort_order ASC LIMIT 1) AS cover_filename
  FROM animals a JOIN categories c ON c.id=a.category_id`;

router.get('/settings', (req, res) => {
  res.json({
    feed: db.prepare(`SELECT * FROM feed_settings WHERE id=1`).get(),
    aotd: db.prepare(`SELECT * FROM aotd_settings WHERE id=1`).get(),
    recommendations: db.prepare(`SELECT * FROM recommendation_settings WHERE id=1`).get(),
  });
});

router.put('/settings', (req, res) => {
  const b = req.body || {};
  const f = db.prepare(`SELECT * FROM feed_settings WHERE id=1`).get();
  if (b.feed) {
    if (b.feed.vertical_mode !== undefined && !['manual', 'random', 'newest'].includes(b.feed.vertical_mode)) return badRequest(res, 'feed.vertical_mode must be manual | random | newest');
    if (b.feed.photo_order !== undefined && !['manual', 'newest', 'random'].includes(b.feed.photo_order)) return badRequest(res, 'feed.photo_order must be manual | newest | random');
    db.prepare(`UPDATE feed_settings SET vertical_mode=?, random_count=?, photo_order=?, discover_layout=?, updated_at=datetime('now') WHERE id=1`).run(
      b.feed.vertical_mode ?? f.vertical_mode,
      Math.max(1, Math.min(100, int(b.feed.random_count, f.random_count))),
      b.feed.photo_order ?? f.photo_order,
      str(b.feed.discover_layout, 30) || f.discover_layout);
  }
  const a = db.prepare(`SELECT * FROM aotd_settings WHERE id=1`).get();
  if (b.aotd) {
    if (b.aotd.strategy !== undefined && !['auto', 'manual_only'].includes(b.aotd.strategy)) return badRequest(res, 'aotd.strategy must be auto | manual_only');
    if (b.aotd.auto_source !== undefined && !['all_published', 'featured'].includes(b.aotd.auto_source)) return badRequest(res, 'aotd.auto_source must be all_published | featured');
    db.prepare(`UPDATE aotd_settings SET strategy=?, auto_source=? WHERE id=1`).run(b.aotd.strategy ?? a.strategy, b.aotd.auto_source ?? a.auto_source);
  }
  const r = db.prepare(`SELECT * FROM recommendation_settings WHERE id=1`).get();
  if (b.recommendations) {
    if (b.recommendations.mode !== undefined && !['manual', 'auto_same_category', 'auto_random'].includes(b.recommendations.mode)) return badRequest(res, 'recommendations.mode must be manual | auto_same_category | auto_random');
    db.prepare(`UPDATE recommendation_settings SET mode=?, auto_count=? WHERE id=1`).run(
      b.recommendations.mode ?? r.mode, Math.max(1, Math.min(10, int(b.recommendations.auto_count, r.auto_count))));
  }
  audit(req, 'update', 'feed_settings', 1, b);
  res.json({
    feed: db.prepare(`SELECT * FROM feed_settings WHERE id=1`).get(),
    aotd: db.prepare(`SELECT * FROM aotd_settings WHERE id=1`).get(),
    recommendations: db.prepare(`SELECT * FROM recommendation_settings WHERE id=1`).get(),
  });
});

/** Current effective vertical order preview (what the app feed will show). */
router.get('/preview', (req, res) => {
  const f = db.prepare(`SELECT * FROM feed_settings WHERE id=1`).get();
  let rows = db.prepare(`${FEED_SQL} WHERE a.status='published'`).all();
  if (f.vertical_mode === 'newest') rows = rows.sort((x, y) => y.id - x.id);
  else if (f.vertical_mode === 'random') {
    const seed = int(req.query.seed, Date.now() % 100000);
    let s = seed;
    rows = rows.map(r => ({ r, k: (s = (s * 9301 + 49297) % 233280) })).sort((x, y) => x.k - y.k).map(x => x.r).slice(0, f.random_count);
  }
  res.json({ mode: f.vertical_mode, animals: rows });
});

/* ---------- Animal of the Day schedule ---------- */
router.get('/aotd', (req, res) => {
  const rows = db.prepare(`SELECT s.*, a.name AS animal_name, a.slug AS animal_slug, c.name AS category_name,
    (SELECT p.filename FROM photos p WHERE p.animal_id=a.id ORDER BY p.is_cover DESC, p.sort_order ASC LIMIT 1) AS cover_filename
    FROM aotd_schedule s JOIN animals a ON a.id=s.animal_id JOIN categories c ON c.id=a.category_id
    ORDER BY s.date ASC`).all();
  res.json({ schedule: rows, settings: db.prepare(`SELECT * FROM aotd_settings WHERE id=1`).get() });
});

router.post('/aotd', (req, res) => {
  const { date, animal_id, note } = req.body || {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return badRequest(res, 'date must be YYYY-MM-DD');
  const animal = db.prepare(`SELECT id, name FROM animals WHERE id=?`).get(int(animal_id));
  if (!animal) return badRequest(res, 'animal_id does not exist');
  const existing = db.prepare(`SELECT id FROM aotd_schedule WHERE date=?`).get(date);
  if (existing) {
    db.prepare(`UPDATE aotd_schedule SET animal_id=?, note=? WHERE date=?`).run(animal.id, str(note, 200), date);
  } else {
    db.prepare(`INSERT INTO aotd_schedule (date, animal_id, note) VALUES (?,?,?)`).run(date, animal.id, str(note, 200));
  }
  audit(req, existing ? 'update' : 'create', 'aotd_schedule', date, { animal_id: animal.id, animal: animal.name });
  res.json({ ok: true, date, animal: animal.name });
});

router.delete('/aotd/:date', (req, res) => {
  const info = db.prepare(`DELETE FROM aotd_schedule WHERE date=?`).run(req.params.date);
  if (!info.changes) return notFound(res, 'Schedule entry');
  audit(req, 'delete', 'aotd_schedule', req.params.date);
  res.json({ ok: true });
});

/* ---------- Recommendations ---------- */
router.get('/recommendations', (req, res) => {
  const rows = db.prepare(`SELECT r.*, a.name AS animal_name, rec.name AS recommended_name, rec.slug AS recommended_slug, c2.name AS recommended_category
    FROM recommendations r
    JOIN animals a ON a.id = r.animal_id
    JOIN animals rec ON rec.id = r.recommended_id
    JOIN categories c2 ON c2.id = rec.category_id
    ORDER BY r.animal_id, r.sort_order`).all();
  res.json({ settings: db.prepare(`SELECT * FROM recommendation_settings WHERE id=1`).get(), manual: rows });
});

router.post('/recommendations', (req, res) => {
  const { animal_id, recommended_id } = req.body || {};
  if (int(animal_id) === int(recommended_id)) return badRequest(res, 'An animal cannot recommend itself');
  for (const id of [animal_id, recommended_id]) {
    if (!db.prepare(`SELECT id FROM animals WHERE id=?`).get(int(id))) return badRequest(res, `animal ${id} does not exist`);
  }
  const order = db.prepare(`SELECT COALESCE(MAX(sort_order),-1)+1 n FROM recommendations WHERE animal_id=?`).get(int(animal_id)).n;
  const info = db.prepare(`INSERT OR IGNORE INTO recommendations (animal_id, recommended_id, sort_order) VALUES (?,?,?)`).run(int(animal_id), int(recommended_id), order);
  audit(req, 'create', 'recommendation', `${animal_id}->${recommended_id}`);
  res.status(info.changes ? 201 : 200).json({ ok: true, created: !!info.changes });
});

router.delete('/recommendations/:id', (req, res) => {
  const info = db.prepare(`DELETE FROM recommendations WHERE id=?`).run(req.params.id);
  if (!info.changes) return notFound(res, 'Recommendation');
  audit(req, 'delete', 'recommendation', req.params.id);
  res.json({ ok: true });
});

router.post('/recommendations/reorder', (req, res) => {
  const { ids } = req.body || {};
  if (!Array.isArray(ids) || !ids.length) return badRequest(res, 'ids array required');
  const stmt = db.prepare(`UPDATE recommendations SET sort_order=? WHERE id=?`);
  ids.forEach((id, i) => stmt.run(i + 1, Number(id)));
  audit(req, 'reorder', 'recommendation', null, { order: ids });
  res.json({ ok: true });
});

module.exports = router;
