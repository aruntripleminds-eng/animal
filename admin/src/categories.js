/** Categories: CRUD, reorder, publish/hide, cover, bulk counts. */
const express = require('express');
const { db, parseCategory, nextSort } = require('./db');
const { requireAuth, requirePerm, requireWrite, audit, slugify, badRequest, notFound, str, bool } = require('./helpers');

const router = express.Router();
router.use(requireAuth, requirePerm('content'), requireWrite);

const LIST_SQL = `
  SELECT c.*,
    (SELECT COUNT(*) FROM animals a WHERE a.category_id = c.id) AS animal_count,
    (SELECT COUNT(*) FROM animals a WHERE a.category_id = c.id AND a.status='published') AS published_count,
    (SELECT p.filename FROM photos p JOIN animals a ON a.id = p.animal_id
       WHERE a.category_id = c.id AND (p.id = c.cover_photo_id OR (c.cover_photo_id IS NULL AND p.is_cover=1))
       ORDER BY p.id = c.cover_photo_id DESC, p.sort_order ASC LIMIT 1) AS cover_filename
  FROM categories c`;

router.get('/', (req, res) => {
  const { q, status } = req.query;
  let sql = LIST_SQL, where = [], params = [];
  if (q) { where.push(`(c.name LIKE ? OR c.slug LIKE ? OR c.description LIKE ?)`); const like = `%${q}%`; params.push(like, like, like); }
  if (status && status !== 'all') { where.push(`c.status = ?`); params.push(status); }
  if (where.length) sql += ' WHERE ' + where.join(' AND ');
  sql += ' ORDER BY c.sort_order ASC, c.id ASC';
  res.json(db.prepare(sql).all(...params).map(parseCategory));
});

router.get('/:id', (req, res) => {
  const c = db.prepare(`${LIST_SQL} WHERE c.id = ?`).get(req.params.id);
  if (!c) return notFound(res, 'Category');
  res.json(parseCategory(c));
});

function validate(body, res, existingId) {
  if (!body.name || !String(body.name).trim()) { badRequest(res, 'name is required'); return false; }
  const slug = slugify(body.slug || body.name);
  const clash = db.prepare(`SELECT id FROM categories WHERE slug = ? AND id != ?`).get(slug, existingId || -1);
  if (clash) { badRequest(res, `slug "${slug}" is already used by another category`); return false; }
  return slug;
}

router.post('/', (req, res) => {
  const b = req.body || {};
  const slug = validate(b, res);
  if (slug === false) return;
  const info = db.prepare(`INSERT INTO categories (slug, name, description, translations, color, icon, cover_photo_id, sort_order, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    slug, str(b.name, 120), str(b.description, 1000),
    JSON.stringify(b.translations && typeof b.translations === 'object' ? b.translations : {}),
    str(b.color, 16) || '#4CAF50', str(b.icon, 8) || '🐾',
    b.cover_photo_id ? Number(b.cover_photo_id) : null,
    nextSort('categories'), ['published', 'hidden', 'draft'].includes(b.status) ? b.status : 'draft');
  audit(req, 'create', 'category', info.lastInsertRowid, { name: b.name });
  res.status(201).json(parseCategory(db.prepare(`${LIST_SQL} WHERE c.id = ?`).get(info.lastInsertRowid)));
});

router.put('/:id', (req, res) => {
  const id = req.params.id;
  const existing = db.prepare(`SELECT * FROM categories WHERE id = ?`).get(id);
  if (!existing) return notFound(res, 'Category');
  const b = req.body || {};
  const slug = validate(b, res, id);
  if (slug === false) return;
  db.prepare(`UPDATE categories SET slug=?, name=?, description=?, translations=?, color=?, icon=?, cover_photo_id=?, status=?, updated_at=datetime('now') WHERE id=?`).run(
    slug, str(b.name, 120), str(b.description, 1000),
    JSON.stringify(b.translations && typeof b.translations === 'object' ? b.translations : existing.translations),
    str(b.color, 16) || existing.color, str(b.icon, 8) || existing.icon,
    b.cover_photo_id !== undefined ? (b.cover_photo_id ? Number(b.cover_photo_id) : null) : existing.cover_photo_id,
    ['published', 'hidden', 'draft'].includes(b.status) ? b.status : existing.status, id);
  audit(req, 'update', 'category', id, { name: b.name });
  res.json(parseCategory(db.prepare(`${LIST_SQL} WHERE c.id = ?`).get(id)));
});

router.patch('/:id/status', (req, res) => {
  const id = req.params.id;
  const existing = db.prepare(`SELECT * FROM categories WHERE id = ?`).get(id);
  if (!existing) return notFound(res, 'Category');
  const status = req.body?.status;
  if (!['published', 'hidden', 'draft'].includes(status)) return badRequest(res, 'status must be published | hidden | draft');
  db.prepare(`UPDATE categories SET status=?, updated_at=datetime('now') WHERE id=?`).run(status, id);
  audit(req, status === 'published' ? 'publish' : 'hide', 'category', id, { from: existing.status, to: status });
  res.json(parseCategory(db.prepare(`${LIST_SQL} WHERE c.id = ?`).get(id)));
});

router.post('/reorder', (req, res) => {
  const ids = req.body?.ids;
  if (!Array.isArray(ids) || !ids.length) return badRequest(res, 'ids array required');
  const stmt = db.prepare(`UPDATE categories SET sort_order = ? WHERE id = ?`);
  ids.forEach((id, i) => stmt.run(i + 1, Number(id)));
  audit(req, 'reorder', 'category', null, { order: ids });
  res.json({ ok: true, order: ids });
});

router.delete('/:id', (req, res) => {
  const id = req.params.id;
  const existing = db.prepare(`SELECT * FROM categories WHERE id = ?`).get(id);
  if (!existing) return notFound(res, 'Category');
  const n = db.prepare(`SELECT COUNT(*) AS n FROM animals WHERE category_id = ?`).get(id).n;
  if (n > 0 && req.query.force !== '1') {
    return res.status(409).json({ error: `Category has ${n} animal(s). Retry with ?force=1 to delete them too.` });
  }
  const photos = db.prepare(`SELECT p.filename FROM photos p JOIN animals a ON a.id=p.animal_id WHERE a.category_id=?`).all(id);
  db.prepare(`DELETE FROM categories WHERE id = ?`).run(id); // cascades animals -> photos/audio
  audit(req, 'delete', 'category', id, { name: existing.name, cascaded_animals: n });
  res.json({ ok: true, deleted_animals: n, orphan_media: photos.map(p => p.filename) });
});

module.exports = router;
