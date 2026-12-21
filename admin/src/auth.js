/** Login / logout / me. */
const express = require('express');
const { db } = require('./db');
const { verifyPassword, createSession, destroySession, requireAuth, badRequest, audit } = require('./helpers');

const router = express.Router();

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return badRequest(res, 'username and password are required');
  const u = db.prepare(`SELECT * FROM admin_users WHERE username = ? AND active = 1`).get(String(username).trim().toLowerCase());
  if (!u || !verifyPassword(password, u.password_salt, u.password_hash)) {
    audit(req, 'login_failed', 'admin_user', username);
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  const token = createSession(u.id);
  db.prepare(`UPDATE admin_users SET last_login = datetime('now') WHERE id=?`).run(u.id);
  audit(req, 'login', 'admin_user', u.id, { username: u.username });
  res.json({ token, user: { id: u.id, username: u.username, display_name: u.display_name, role: u.role } });
});

router.post('/logout', requireAuth, (req, res) => {
  destroySession(req.user.token);
  audit(req, 'logout', 'admin_user', req.user.id);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: { id: req.user.id, username: req.user.username, display_name: req.user.display_name, role: req.user.role } });
});

module.exports = router;
