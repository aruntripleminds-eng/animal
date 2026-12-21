/** Animals: CRUD, reorder, publish/hide, feature flag, full detail with media. */
const express = require('express');
const { db, parseAnimal } = require('./db');
const { requireAuth, requirePerm, requireWrite, audit, slugify, badRequest, notFound, str, int, bool } = require('./helpers');

const router = express.Router();
router.use(requireAuth, requirePerm('content'), requireWrite);

const PHOTO_SQL = `SELECT * FROM photos WHERE animal_id = ? ORDER BY is_cover DESC, sort_order ASC, id ASC`;
const AUDIO_SQL = `SELECT * FROM audio WHERE animal_id = ? ORDER BY type, language`;

function fullAnimal(id) {
  const a = db.prepare(`SELECT a.*, c.name AS category_name, c.slug AS category_slug
      FROM animals a JOIN categories c ON c.id = a.category_id WHERE a.id = ?`).get(id);
  if (!a) return null;
  const out = parseAnimal(a);
  out.photos = db.prepare(PHOTO_SQL).all(id);
  out.audio = db.prepare(AUDIO_SQL).all(id);
  out.like_count = db.prepare(`SELECT COUNT(*) n FROM likes WHERE animal_id=?`).get(id).n;
  out.bookmark_count = db.prepare(`SELECT COUNT(*) n FROM bookmarks WHERE animal_id=?`).get(id).n;
  return out;
}

router.get('/', (req, res) => {
  const { q, category_id, status, featured, missing_media } = req.query;
  let where = [], params = [];
  if (q) {
    where.push(`(a.name LIKE ? OR a.slug LIKE ? OR a.habitat LIKE ? OR a.region LIKE ? OR a.translations LIKE ?)`);
    const like = `%${q}%`; params.push(like, like, like, like, like);
  }
  if (category_id) { where.push(`a.category_id = ?`); params.push(int(category_id)); }
  if (status && status !== 'all') { where.push(`a.status = ?`); params.push(status); }
  if (featured === '1') { where.push(`a.featured = 1`); }
  if (missing_media === '1') {
    where.push(`(NOT EXISTS (SELECT 1 FROM photos p WHERE p.animal_id = a.id)
      OR NOT EXISTS (SELECT 1 FROM photos p WHERE p.animal_id = a.id AND p.is_cover = 1)
      OR NOT EXISTS (SELECT 1 FROM audio au WHERE au.animal_id = a.id AND au.type='pronunciation'))`);
  }
  let sql = `SELECT a.*, c.name AS category_name,
      (SELECT p.filename FROM photos p WHERE p.animal_id = a.id ORDER BY p.is_cover DESC, p.sort_order ASC LIMIT 1) AS cover_filename,
      (SELECT COUNT(*) FROM photos p WHERE p.animal_id = a.id) AS photo_count,
      (SELECT COUNT(*) FROM audio au WHERE au.animal_id = a.id) AS audio_count,
      (SELECT COUNT(*) FROM audio au WHERE au.animal_id = a.id AND au.type='pronunciation') AS pronunciation_count,
      (SELECT COUNT(*) FROM audio au WHERE au.animal_id = a.id AND au.type='sound') AS sound_count,
      (SELECT COUNT(*) FROM likes l WHERE l.animal_id = a.id) AS like_count
    FROM animals a JOIN categories c ON c.id = a.category_id`;
  if (where.length) sql += ' WHERE ' + where.join(' AND ');
  sql += ' ORDER BY c.sort_order ASC, a.sort_order ASC, a.id ASC';
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map(r => ({ ...parseAnimal(r), cover_url: r.cover_filename ? `/media/photos/${r.cover_filename}` : null })));
});

router.get('/:id', (req, res) => {
  const a = fullAnimal(req.params.id);
  if (!a) return notFound(res, 'Animal');
  res.json(a);
});

function validate(b, res, existingId) {
  if (!b.name || !String(b.name).trim()) { badRequest(res, 'name is required'); return false; }
  const cat = db.prepare(`SELECT id FROM categories WHERE id = ?`).get(int(b.category_id));
  if (!cat) { badRequest(res, 'category_id does not exist'); return false; }
  const slug = slugify(b.slug || b.name);
  const clash = db.prepare(`SELECT id FROM animals WHERE slug = ? AND id != ?`).get(slug, existingId || -1);
  if (clash) { badRequest(res, `slug "${slug}" is already used by another animal`); return false; }
  return slug;
}

router.post('/', (req, res) => {
  const b = req.body || {};
  const slug = validate(b, res);
  if (slug === false) return;
  const catId = int(b.category_id);
  const info = db.prepare(`INSERT INTO animals (category_id, slug, name, translations, description, facts, habitat, region, diet, lifespan, size, sort_order, status, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    catId, slug, str(b.name, 120),
    JSON.stringify(b.translations && typeof b.translations === 'object' ? b.translations : {}),
    str(b.description, 4000), JSON.stringify(Array.isArray(b.facts) ? b.facts.map(f => String(f).slice(0, 500)) : []),
    str(b.habitat, 300), str(b.region, 300), str(b.diet, 300), str(b.lifespan, 100), str(b.size, 100),
    db.prepare(`SELECT COALESCE(MAX(sort_order),-1)+1 n FROM animals WHERE category_id=?`).get(catId).n,
    ['published', 'hidden', 'draft'].includes(b.status) ? b.status : 'draft',
    bool(b.featured) ? 1 : 0);
  if (b.status === 'published') db.prepare(`UPDATE animals SET published_at = datetime('now') WHERE id=?`).run(info.lastInsertRowid);
  audit(req, 'create', 'animal', info.lastInsertRowid, { name: b.name, category_id: catId });
  res.status(201).json(fullAnimal(info.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const id = req.params.id;
  const existing = db.prepare(`SELECT * FROM animals WHERE id = ?`).get(id);
  if (!existing) return notFound(res, 'Animal');
  const b = req.body || {};
  const slug = validate(b, res, id);
  if (slug === false) return;
  db.prepare(`UPDATE animals SET category_id=?, slug=?, name=?, translations=?, description=?, facts=?, habitat=?, region=?, diet=?, lifespan=?, size=?, status=?, featured=?, updated_at=datetime('now') WHERE id=?`).run(
    int(b.category_id), slug, str(b.name, 120),
    JSON.stringify(b.translations && typeof b.translations === 'object' ? b.translations : existing.translations),
    b.description !== undefined ? str(b.description, 4000) : existing.description,
    b.facts !== undefined ? JSON.stringify(Array.isArray(b.facts) ? b.facts.map(f => String(f).slice(0, 500)) : existing.facts) : existing.facts,
    b.habitat !== undefined ? str(b.habitat, 300) : existing.habitat,
    b.region !== undefined ? str(b.region, 300) : existing.region,
    b.diet !== undefined ? str(b.diet, 300) : existing.diet,
    b.lifespan !== undefined ? str(b.lifespan, 100) : existing.lifespan,
    b.size !== undefined ? str(b.size, 100) : existing.size,
    ['published', 'hidden', 'draft'].includes(b.status) ? b.status : existing.status,
    b.featured !== undefined ? (bool(b.featured) ? 1 : 0) : existing.featured, id);
  if (b.status === 'published' && !existing.published_at) {
    db.prepare(`UPDATE animals SET published_at = datetime('now') WHERE id=?`).run(id);
  }
  audit(req, 'update', 'animal', id, { name: b.name });
  res.json(fullAnimal(id));
});

router.patch('/:id/status', (req, res) => {
  const id = req.params.id;
  const existing = db.prepare(`SELECT * FROM animals WHERE id = ?`).get(id);
  if (!existing) return notFound(res, 'Animal');
  const status = req.body?.status;
  if (!['published', 'hidden', 'draft'].includes(status)) return badRequest(res, 'status must be published | hidden | draft');
  const photos = db.prepare(`SELECT COUNT(*) n FROM photos WHERE animal_id=?`).get(id).n;
  const pronunciation = db.prepare(`SELECT COUNT(*) n FROM audio WHERE animal_id=? AND type='pronunciation'`).get(id).n;
  const warnings = [];
  if (status === 'published') {
    if (photos === 0) warnings.push('Animal has no photos yet — the feed will show a placeholder.');
    if (pronunciation === 0) warnings.push('No pronunciation audio for any language.');
  }
  db.prepare(`UPDATE animals SET status=?, published_at=CASE WHEN ?='published' AND published_at IS NULL THEN datetime('now') ELSE published_at END, updated_at=datetime('now') WHERE id=?`).run(status, status, id);
  audit(req, status === 'published' ? 'publish' : 'hide', 'animal', id, { from: existing.status, to: status });
  res.json({ ...fullAnimal(id), warnings });
});

router.patch('/:id/featured', (req, res) => {
  const id = req.params.id;
  const existing = db.prepare(`SELECT id, featured FROM animals WHERE id = ?`).get(id);
  if (!existing) return notFound(res, 'Animal');
  const featured = req.body?.featured === undefined ? (existing.featured ? 0 : 1) : (bool(req.body.featured) ? 1 : 0);
  db.prepare(`UPDATE animals SET featured=?, updated_at=datetime('now') WHERE id=?`).run(featured, id);
  audit(req, 'feature', 'animal', id, { featured: !!featured });
  res.json({ id: Number(id), featured: !!featured });
});

/** Reorder animals vertically within a category (manual feed order). */
router.post('/reorder', (req, res) => {
  const { category_id, ids } = req.body || {};
  if (!Array.isArray(ids) || !ids.length) return badRequest(res, 'ids array required');
  const stmt = db.prepare(`UPDATE animals SET sort_order = ?, updated_at=datetime('now') WHERE id = ? AND category_id = ?`);
  ids.forEach((id, i) => stmt.run(i + 1, Number(id), int(category_id)));
  audit(req, 'reorder', 'animal', null, { category_id, order: ids });
  res.json({ ok: true, order: ids });
});

router.delete('/:id', (req, res) => {
  const id = req.params.id;
  const existing = db.prepare(`SELECT * FROM animals WHERE id = ?`).get(id);
  if (!existing) return notFound(res, 'Animal');
  const media = db.prepare(`SELECT filename FROM photos WHERE animal_id=?`).all(id)
    .concat(db.prepare(`SELECT filename FROM audio WHERE animal_id=?`).all(id));
  db.prepare(`DELETE FROM animals WHERE id = ?`).run(id); // cascades photos/audio
  audit(req, 'delete', 'animal', id, { name: existing.name, removed_media: media.map(m => m.filename) });
  res.json({ ok: true, removed_media: media.map(m => m.filename) });
});

module.exports = router;
