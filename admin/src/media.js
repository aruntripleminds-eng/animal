/** Photo gallery + audio management (pronunciations per language, animal sounds). */
const express = require('express');
const path = require('path');
const fs = require('fs');
const { db } = require('./db');
const { requireAuth, requirePerm, requireWrite, audit, badRequest, notFound, str, int } = require('./helpers');
const { uploadPhotos, uploadAudio, DIRS, wavDurationMs } = require('./upload');

const router = express.Router();
router.use(requireAuth, requirePerm('media'), requireWrite);

const ROOT = path.join(__dirname, '..');
const removeFile = (kind, filename) => {
  try { fs.unlinkSync(path.join(DIRS[kind], path.basename(filename))); } catch {}
};

/* ================= PHOTOS ================= */

/** Upload 1..n photos for an animal. First-ever photo becomes the cover automatically. */
router.post('/animals/:id/photos', uploadPhotos.array('photos', 20), (req, res) => {
  const animal = db.prepare(`SELECT id FROM animals WHERE id = ?`).get(req.params.id);
  if (!animal) return notFound(res, 'Animal');
  const files = req.files || [];
  if (!files.length) return badRequest(res, 'No files received (field name must be "photos")');
  const start = db.prepare(`SELECT COALESCE(MAX(sort_order),-1)+1 n FROM photos WHERE animal_id=?`).get(animal.id).n;
  const hadCover = db.prepare(`SELECT COUNT(*) n FROM photos WHERE animal_id=? AND is_cover=1`).get(animal.id).n > 0;
  const ins = db.prepare(`INSERT INTO photos (animal_id, filename, original_name, caption, is_cover, sort_order, size) VALUES (?,?,?,?,?,?,?)`);
  const created = files.map((f, i) => {
    const isCover = !hadCover && i === 0;
    const info = ins.run(animal.id, f.filename, str(f.originalname, 200), str(req.body?.captions?.split('|')?.[i] ?? '', 200), isCover ? 1 : 0, start + i, f.size);
    return { id: info.lastInsertRowid, filename: f.filename, url: `/media/photos/${f.filename}`, is_cover: !!isCover };
  });
  audit(req, 'upload', 'photos', animal.id, { count: files.length, files: files.map(f => f.filename) });
  res.status(201).json({ ok: true, uploaded: created, gallery: db.prepare(`SELECT * FROM photos WHERE animal_id=? ORDER BY is_cover DESC, sort_order ASC`).all(animal.id) });
});

router.patch('/photos/:id', (req, res) => {
  const p = db.prepare(`SELECT * FROM photos WHERE id=?`).get(req.params.id);
  if (!p) return notFound(res, 'Photo');
  db.prepare(`UPDATE photos SET caption=? WHERE id=?`).run(req.body?.caption !== undefined ? str(req.body.caption, 200) : p.caption, p.id);
  audit(req, 'update', 'photo', p.id, { caption: req.body?.caption });
  res.json(db.prepare(`SELECT * FROM photos WHERE id=?`).get(p.id));
});

router.post('/photos/:id/cover', (req, res) => {
  const p = db.prepare(`SELECT * FROM photos WHERE id=?`).get(req.params.id);
  if (!p) return notFound(res, 'Photo');
  db.prepare(`UPDATE photos SET is_cover=0 WHERE animal_id=?`).run(p.animal_id);
  db.prepare(`UPDATE photos SET is_cover=1 WHERE id=?`).run(p.id);
  audit(req, 'set_cover', 'photo', p.id, { animal_id: p.animal_id });
  res.json({ ok: true, gallery: db.prepare(`SELECT * FROM photos WHERE animal_id=? ORDER BY is_cover DESC, sort_order ASC`).all(p.animal_id) });
});

/** Reorder the horizontal gallery. */
router.post('/animals/:id/photos/reorder', (req, res) => {
  const ids = req.body?.ids;
  if (!Array.isArray(ids) || !ids.length) return badRequest(res, 'ids array required');
  const animal = db.prepare(`SELECT id FROM animals WHERE id=?`).get(req.params.id);
  if (!animal) return notFound(res, 'Animal');
  const stmt = db.prepare(`UPDATE photos SET sort_order=? WHERE id=? AND animal_id=?`);
  ids.forEach((id, i) => stmt.run(i + 1, Number(id), animal.id));
  audit(req, 'reorder', 'photos', animal.id, { order: ids });
  res.json({ ok: true, gallery: db.prepare(`SELECT * FROM photos WHERE animal_id=? ORDER BY is_cover DESC, sort_order ASC`).all(animal.id) });
});

router.delete('/photos/:id', (req, res) => {
  const p = db.prepare(`SELECT * FROM photos WHERE id=?`).get(req.params.id);
  if (!p) return notFound(res, 'Photo');
  removeFile('photos', p.filename);
  db.prepare(`DELETE FROM photos WHERE id=?`).run(p.id);
  if (p.is_cover) { // promote the first remaining photo
    db.prepare(`UPDATE photos SET is_cover=1 WHERE id = (SELECT id FROM photos WHERE animal_id=? ORDER BY sort_order ASC LIMIT 1)`).run(p.animal_id);
  }
  audit(req, 'delete', 'photo', p.id, { filename: p.filename });
  res.json({ ok: true, gallery: db.prepare(`SELECT * FROM photos WHERE animal_id=? ORDER BY is_cover DESC, sort_order ASC`).all(p.animal_id) });
});

/* ================= AUDIO ================= */

/**
 * Upload/replace one audio clip.
 * Body: type=pronunciation|sound, language=en (required for pronunciation).
 * Replaces an existing clip of the same type+language ("upload, preview and replace").
 */
router.post('/animals/:id/audio', uploadAudio.single('file'), (req, res) => {
  const animal = db.prepare(`SELECT id FROM animals WHERE id = ?`).get(req.params.id);
  if (!animal) return notFound(res, 'Animal');
  if (!req.file) return badRequest(res, 'No file received (field name must be "file")');
  const type = req.body?.type;
  if (!['pronunciation', 'sound'].includes(type)) {
    removeFile('audio', req.file.filename);
    return badRequest(res, 'type must be "pronunciation" or "sound"');
  }
  const language = type === 'pronunciation' ? String(req.body?.language || '').trim().toLowerCase() : '';
  if (type === 'pronunciation' && !language) {
    removeFile('audio', req.file.filename);
    return badRequest(res, 'language is required for pronunciation clips');
  }
  const existing = db.prepare(`SELECT * FROM audio WHERE animal_id=? AND type=? AND language=?`).get(animal.id, type, language);
  if (existing) removeFile('audio', existing.filename);
  const dur = wavDurationMs(req.file.path);
  if (existing) {
    db.prepare(`UPDATE audio SET filename=?, original_name=?, duration_ms=?, size=?, created_at=datetime('now') WHERE id=?`)
      .run(req.file.filename, str(req.file.originalname, 200), dur, req.file.size, existing.id);
  } else {
    db.prepare(`INSERT INTO audio (animal_id, type, language, filename, original_name, duration_ms, size) VALUES (?,?,?,?,?,?,?)`)
      .run(animal.id, type, language, req.file.filename, str(req.file.originalname, 200), dur, req.file.size);
  }
  audit(req, existing ? 'replace' : 'upload', 'audio', animal.id, { type, language, filename: req.file.filename });
  res.status(existing ? 200 : 201).json({
    ok: true, replaced: !!existing, clip: db.prepare(`SELECT * FROM audio WHERE animal_id=? AND type=? AND language=?`).get(animal.id, type, language),
  });
});

router.delete('/audio/:id', (req, res) => {
  const a = db.prepare(`SELECT * FROM audio WHERE id=?`).get(req.params.id);
  if (!a) return notFound(res, 'Audio clip');
  removeFile('audio', a.filename);
  db.prepare(`DELETE FROM audio WHERE id=?`).run(a.id);
  audit(req, 'delete', 'audio', a.id, { type: a.type, language: a.language });
  res.json({ ok: true });
});

/* ================= MEDIA LIBRARY ================= */

router.get('/library', (req, res) => {
  const { kind = 'all', q } = req.query;
  const like = q ? `%${q}%` : null;
  let photos = [], audios = [];
  if (kind === 'all' || kind === 'photos') {
    photos = db.prepare(`SELECT p.*, a.name AS animal_name, a.slug AS animal_slug FROM photos p
      JOIN animals a ON a.id = p.animal_id
      ${like ? 'WHERE p.original_name LIKE ? OR a.name LIKE ?' : ''}
      ORDER BY p.created_at DESC LIMIT 500`).all(...(like ? [like, like] : []));
  }
  if (kind === 'all' || kind === 'audio') {
    audios = db.prepare(`SELECT au.*, a.name AS animal_name, a.slug AS animal_slug FROM audio au
      JOIN animals a ON a.id = au.animal_id
      ${like ? 'WHERE au.original_name LIKE ? OR a.name LIKE ?' : ''}
      ORDER BY au.created_at DESC LIMIT 500`).all(...(like ? [like, like] : []));
  }
  const usage = { photos: 0, audio: 0, branding: 0 };
  for (const k of Object.keys(usage)) {
    const dir = DIRS[k];
    usage[k] = fs.existsSync(dir) ? fs.readdirSync(dir).reduce((s, f) => s + (fs.statSync(path.join(dir, f)).size || 0), 0) : 0;
  }
  res.json({ photos, audio: audios, usage_bytes: usage });
});

module.exports = router;
