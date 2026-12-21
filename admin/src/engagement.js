/** Engagement & safety: likes, bookmarks, saved filters, shares, comments+moderation, reports, parental settings. */
const express = require('express');
const { db } = require('./db');
const { requireAuth, requirePerm, requireWrite, audit, badRequest, notFound, str, int } = require('./helpers');

const router = express.Router();
router.use(requireAuth, requirePerm('engagement'), requireWrite);

const settings = () => db.prepare(`SELECT * FROM engagement_settings WHERE id=1`).get();

router.get('/settings', (req, res) => res.json(settings()));

router.put('/settings', (req, res) => {
  const s = settings();
  const b = req.body || {};
  const numFields = ['screen_time_limit_minutes', 'daily_audio_plays_limit'];
  const textFields = ['parental_pin', 'bedtime_start', 'bedtime_end', 'blocked_words'];
  const flagFields = ['comments_enabled', 'comments_require_approval', 'likes_enabled', 'bookmarks_enabled',
    'sharing_enabled', 'saved_filters_enabled', 'parental_controls_enabled'];
  const upd = {};
  for (const f of flagFields) if (b[f] !== undefined) upd[f] = b[f] ? 1 : 0;
  for (const f of numFields) if (b[f] !== undefined) upd[f] = Math.max(0, Math.min(1440, int(b[f], 0)));
  for (const f of textFields) if (b[f] !== undefined) upd[f] = str(b[f], 300);
  const keys = Object.keys(upd);
  if (keys.length) db.prepare(`UPDATE engagement_settings SET ${keys.map(k => `${k}=?`).join(', ')} WHERE id=1`).run(...keys.map(k => upd[k]));
  audit(req, 'update', 'engagement_settings', 1, upd);
  res.json(settings());
});

/* ---------- moderation: comments ---------- */
router.get('/comments', (req, res) => {
  const { status = 'all', q } = req.query;
  let sql = `SELECT cm.*, a.name AS animal_name FROM comments cm JOIN animals a ON a.id=cm.animal_id`;
  const where = [], params = [];
  if (status !== 'all') { where.push('cm.status = ?'); params.push(status); }
  if (q) { where.push('(cm.body LIKE ? OR cm.author_name LIKE ? OR a.name LIKE ?)'); const like = `%${q}%`; params.push(like, like, like); }
  if (where.length) sql += ' WHERE ' + where.join(' AND ');
  sql += ' ORDER BY cm.created_at DESC, cm.id DESC LIMIT 500';
  const rows = db.prepare(sql).all(...params);
  const counts = {};
  for (const r of db.prepare(`SELECT status, COUNT(*) n FROM comments GROUP BY status`).all()) counts[r.status] = r.n;
  res.json({ comments: rows, counts, comments_enabled: !!settings().comments_enabled });
});

router.post('/comments/:id/moderate', (req, res) => {
  const c = db.prepare(`SELECT * FROM comments WHERE id=?`).get(req.params.id);
  if (!c) return notFound(res, 'Comment');
  const action = req.body?.action;
  const map = { approve: 'approved', hide: 'hidden', reject: 'rejected', reset: 'pending' };
  if (!map[action]) return badRequest(res, 'action must be approve | hide | reject | reset');
  db.prepare(`UPDATE comments SET status=?, moderated_by=?, moderated_at=datetime('now') WHERE id=?`).run(map[action], req.user.username, c.id);
  audit(req, `comment_${action}`, 'comment', c.id, { animal_id: c.animal_id });
  res.json({ ok: true, comment: db.prepare(`SELECT * FROM comments WHERE id=?`).get(c.id) });
});

router.delete('/comments/:id', (req, res) => {
  const c = db.prepare(`SELECT * FROM comments WHERE id=?`).get(req.params.id);
  if (!c) return notFound(res, 'Comment');
  db.prepare(`DELETE FROM comments WHERE id=?`).run(c.id);
  audit(req, 'delete', 'comment', c.id, { animal_id: c.animal_id });
  res.json({ ok: true });
});

/* ---------- reports ---------- */
router.get('/reports', (req, res) => {
  const { status = 'all' } = req.query;
  let sql = `SELECT r.*, a.name AS animal_name, cm.body AS comment_body FROM reports r
    LEFT JOIN animals a ON a.id=r.animal_id LEFT JOIN comments cm ON cm.id=r.comment_id`;
  const params = [];
  if (status !== 'all') { sql += ' WHERE r.status = ?'; params.push(status); }
  sql += ` ORDER BY CASE r.status WHEN 'open' THEN 0 ELSE 1 END, r.created_at DESC LIMIT 500`;
  const rows = db.prepare(sql).all(...params);
  const counts = {};
  for (const r of db.prepare(`SELECT status, COUNT(*) n FROM reports GROUP BY status`).all()) counts[r.status] = r.n;
  res.json({ reports: rows, counts });
});

router.post('/reports/:id/resolve', (req, res) => {
  const r = db.prepare(`SELECT * FROM reports WHERE id=?`).get(req.params.id);
  if (!r) return notFound(res, 'Report');
  const status = req.body?.status;
  if (!['resolved', 'dismissed', 'open'].includes(status)) return badRequest(res, 'status must be resolved | dismissed | open');
  db.prepare(`UPDATE reports SET status=?, resolved_by=?, resolved_at=datetime('now') WHERE id=?`).run(status, req.user.username, r.id);
  if (status === 'resolved' && r.comment_id && req.body?.remove_comment) {
    db.prepare(`UPDATE comments SET status='rejected', moderated_by=?, moderated_at=datetime('now') WHERE id=?`).run(req.user.username, r.comment_id);
  }
  audit(req, `report_${status}`, 'report', r.id, { remove_comment: !!req.body?.remove_comment });
  res.json({ ok: true, report: db.prepare(`SELECT * FROM reports WHERE id=?`).get(r.id) });
});

/* ---------- engagement data views ---------- */
router.get('/likes', (req, res) => {
  const { animal_id } = req.query;
  res.json(db.prepare(`SELECT l.*, a.name AS animal_name FROM likes l JOIN animals a ON a.id=l.animal_id
    ${animal_id ? 'WHERE l.animal_id=?' : ''} ORDER BY l.created_at DESC LIMIT 500`).all(...(animal_id ? [int(animal_id)] : [])));
});

router.get('/bookmarks', (req, res) => {
  const { device_id } = req.query;
  res.json(db.prepare(`SELECT b.*, a.name AS animal_name FROM bookmarks b JOIN animals a ON a.id=b.animal_id
    ${device_id ? 'WHERE b.device_id=?' : ''} ORDER BY b.created_at DESC LIMIT 500`).all(...(device_id ? [device_id] : [])));
});

router.get('/saved-filters', (req, res) => {
  res.json(db.prepare(`SELECT * FROM saved_filters ORDER BY created_at DESC LIMIT 500`).all());
});

router.get('/shares', (req, res) => {
  res.json(db.prepare(`SELECT s.*, a.name AS animal_name FROM shares s JOIN animals a ON a.id=s.animal_id
    ORDER BY s.created_at DESC LIMIT 500`).all());
});

router.get('/summary', (req, res) => {
  const one = (sql) => db.prepare(sql).get().n;
  res.json({
    likes: one(`SELECT COUNT(*) n FROM likes`),
    bookmarks: one(`SELECT COUNT(*) n FROM bookmarks`),
    saved_filters: one(`SELECT COUNT(*) n FROM saved_filters`),
    shares: one(`SELECT COUNT(*) n FROM shares`),
    comments_pending: one(`SELECT COUNT(*) n FROM comments WHERE status='pending'`),
    comments_total: one(`SELECT COUNT(*) n FROM comments`),
    reports_open: one(`SELECT COUNT(*) n FROM reports WHERE status='open'`),
    reports_total: one(`SELECT COUNT(*) n FROM reports`),
    settings: settings(),
  });
});

module.exports = router;
