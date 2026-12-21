/** Admin access: users CRUD (roles), audit log viewer + CSV export. */
const express = require('express');
const { db } = require('./db');
const { requireAuth, requirePerm, requireWrite, audit, hashPassword, verifyPassword,
  badRequest, notFound, str, PERMISSIONS } = require('./helpers');

const router = express.Router();
router.use(requireAuth);

/* ---------- current user ---------- */
router.get('/me', (req, res) => {
  res.json({ user: { id: req.user.id, username: req.user.username, display_name: req.user.display_name, role: req.user.role } });
});

router.put('/me/password', requireWrite, (req, res) => {
  const { current, next } = req.body || {};
  const u = db.prepare(`SELECT * FROM admin_users WHERE id=?`).get(req.user.id);
  if (!current || !verifyPassword(current, u.password_salt, u.password_hash)) return badRequest(res, 'Current password is incorrect');
  if (!next || String(next).length < 8) return badRequest(res, 'New password must be at least 8 characters');
  const { salt, hash } = hashPassword(next);
  db.prepare(`UPDATE admin_users SET password_hash=?, password_salt=? WHERE id=?`).run(hash, salt, u.id);
  audit(req, 'change_password', 'admin_user', u.id);
  res.json({ ok: true });
});

/* ---------- users (admin only) ---------- */
router.get('/users', requirePerm('content'), (req, res) => {
  const me = req.user.role === 'admin';
  if (!me) return res.status(403).json({ error: 'Only admins can list users' });
  res.json(db.prepare(`SELECT id, username, display_name, email, role, active, created_at, last_login FROM admin_users ORDER BY id ASC`).all());
});

router.post('/users', (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Only admins can create users' });
  const b = req.body || {};
  const username = String(b.username || '').trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,40}$/.test(username)) return badRequest(res, 'username must be 3-40 chars of a-z 0-9 _ . -');
  if (db.prepare(`SELECT id FROM admin_users WHERE username=?`).get(username)) return badRequest(res, `User "${username}" already exists`);
  if (!b.password || String(b.password).length < 8) return badRequest(res, 'password must be at least 8 characters');
  if (!['admin', 'editor', 'viewer'].includes(b.role)) return badRequest(res, 'role must be admin | editor | viewer');
  const { salt, hash } = hashPassword(b.password);
  const info = db.prepare(`INSERT INTO admin_users (username, display_name, email, role, password_hash, password_salt) VALUES (?,?,?,?,?,?)`)
    .run(username, str(b.display_name, 80) || username, str(b.email, 120), b.role, hash, salt);
  audit(req, 'create', 'admin_user', info.lastInsertRowid, { username, role: b.role });
  res.status(201).json(db.prepare(`SELECT id, username, display_name, email, role, active, created_at FROM admin_users WHERE id=?`).get(info.lastInsertRowid));
});

router.put('/users/:id', (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Only admins can edit users' });
  const u = db.prepare(`SELECT * FROM admin_users WHERE id=?`).get(req.params.id);
  if (!u) return notFound(res, 'User');
  const b = req.body || {};
  if (b.role !== undefined && !['admin', 'editor', 'viewer'].includes(b.role)) return badRequest(res, 'role must be admin | editor | viewer');
  if (b.role && u.id === req.user.id && b.role !== 'admin') return badRequest(res, 'You cannot demote your own account');
  db.prepare(`UPDATE admin_users SET display_name=?, email=?, role=?, active=? WHERE id=?`).run(
    b.display_name !== undefined ? str(b.display_name, 80) : u.display_name,
    b.email !== undefined ? str(b.email, 120) : u.email,
    b.role ?? u.role,
    b.active === undefined ? u.active : (b.active ? 1 : 0), u.id);
  if (b.active === false || b.active === 0) db.prepare(`DELETE FROM sessions WHERE user_id=?`).run(u.id);
  audit(req, 'update', 'admin_user', u.id, { role: b.role, active: b.active });
  res.json(db.prepare(`SELECT id, username, display_name, email, role, active, created_at, last_login FROM admin_users WHERE id=?`).get(u.id));
});

router.put('/users/:id/password', (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Only admins can reset passwords' });
  const u = db.prepare(`SELECT * FROM admin_users WHERE id=?`).get(req.params.id);
  if (!u) return notFound(res, 'User');
  if (!req.body?.password || String(req.body.password).length < 8) return badRequest(res, 'password must be at least 8 characters');
  const { salt, hash } = hashPassword(req.body.password);
  db.prepare(`UPDATE admin_users SET password_hash=?, password_salt=? WHERE id=?`).run(hash, salt, u.id);
  db.prepare(`DELETE FROM sessions WHERE user_id=?`).run(u.id);
  audit(req, 'reset_password', 'admin_user', u.id);
  res.json({ ok: true });
});

router.delete('/users/:id', (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Only admins can delete users' });
  const u = db.prepare(`SELECT id, username FROM admin_users WHERE id=?`).get(req.params.id);
  if (!u) return notFound(res, 'User');
  if (u.id === req.user.id) return badRequest(res, 'You cannot delete your own account');
  db.prepare(`DELETE FROM admin_users WHERE id=?`).run(u.id);
  audit(req, 'delete', 'admin_user', u.id, { username: u.username });
  res.json({ ok: true });
});

router.get('/roles', (req, res) => res.json(PERMISSIONS));

/* ---------- audit log ---------- */
router.get('/audit', (req, res) => {
  const { q, action, entity } = req.query;
  let sql = `SELECT * FROM audit_logs`;
  const where = [], params = [];
  if (q) { where.push(`(username LIKE ? OR action LIKE ? OR entity_type LIKE ? OR details LIKE ?)`); const like = `%${q}%`; params.push(like, like, like, like); }
  if (action) { where.push(`action = ?`); params.push(action); }
  if (entity) { where.push(`entity_type = ?`); params.push(entity); }
  if (where.length) sql += ' WHERE ' + where.join(' AND ');
  sql += ' ORDER BY id DESC LIMIT 1000';
  const rows = db.prepare(sql).all(...params);
  const actions = db.prepare(`SELECT DISTINCT action FROM audit_logs ORDER BY action`).all().map(r => r.action);
  res.json({ entries: rows, distinct_actions: actions });
});

module.exports = router;
