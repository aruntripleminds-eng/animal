/** Shared helpers: auth, roles/permissions, audit log, validation. */
const crypto = require('crypto');
const { db } = require('./db');

/* ---------- password hashing (scrypt, no deps) ---------- */
function hashPassword(password, salt) {
  salt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return { salt, hash };
}
function verifyPassword(password, salt, expected) {
  const { hash } = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(expected));
}

/* ---------- tokens / sessions ---------- */
function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+7 days'))`).run(token, userId);
  return token;
}
function destroySession(token) {
  db.prepare(`DELETE FROM sessions WHERE token = ?`).run(token);
}
function cleanExpiredSessions() {
  db.prepare(`DELETE FROM sessions WHERE expires_at < datetime('now')`).run();
}

/* ---------- roles & permissions ---------- */
const PERMISSIONS = {
  admin: ['*'],
  editor: [
    'content', 'media', 'feed', 'engagement', 'appearance', 'screens',
    'languages', 'sound', 'notifications', 'pages', 'analytics', 'csv',
  ],
  viewer: ['analytics'],
};
function can(role, area) {
  const perms = PERMISSIONS[role] || [];
  return perms.includes('*') || perms.includes(area);
}
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : (req.query.token || '');
  cleanExpiredSessions();
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  const row = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.role, u.active, s.token
    FROM sessions s JOIN admin_users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at >= datetime('now')`).get(token);
  if (!row || !row.active) return res.status(401).json({ error: 'Session expired or invalid' });
  req.user = row;
  next();
}
function requirePerm(area) {
  return (req, res, next) => {
    if (!can(req.user.role, area)) {
      return res.status(403).json({ error: `Your role (${req.user.role}) lacks permission for ${area}` });
    }
    next();
  };
}
/* write-protection: viewers can only GET */
function requireWrite(req, res, next) {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.user.role === 'viewer') {
    return res.status(403).json({ error: 'Viewers have read-only access' });
  }
  next();
}

/* ---------- audit ---------- */
function audit(req, action, entityType, entityId, details) {
  try {
    db.prepare(`INSERT INTO audit_logs (user_id, username, action, entity_type, entity_id, details, ip)
                VALUES (?, ?, ?, ?, ?, ?, ?)`).run(
      req?.user?.id ?? null, req?.user?.username ?? 'system', action,
      entityType || '', String(entityId ?? ''), details ? JSON.stringify(details).slice(0, 2000) : '',
      req?.ip || '');
  } catch (e) { console.error('audit failed', e.message); }
}

/* ---------- misc ---------- */
function slugify(s) {
  return String(s).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim()
    .replace(/[\s_]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'item';
}
function badRequest(res, msg) { return res.status(400).json({ error: msg }); }
function notFound(res, what = 'Record') { return res.status(404).json({ error: `${what} not found` }); }
function str(v, max = 500) { return String(v ?? '').slice(0, max); }
function int(v, dflt = 0) { const n = parseInt(v, 10); return Number.isFinite(n) ? n : dflt; }
function bool(v) { return v === true || v === 1 || v === '1' || v === 'true'; }

function parseJSONField(req, res, field, fallback) {
  const v = req.body?.[field];
  if (v === undefined || v === null || v === '') return fallback;
  if (typeof v === 'object') return v;
  try { return JSON.parse(v); } catch { badRequest(res, `${field} must be valid JSON`); return undefined; }
}

module.exports = {
  hashPassword, verifyPassword, createSession, destroySession, cleanExpiredSessions,
  can, PERMISSIONS, requireAuth, requirePerm, requireWrite, audit,
  slugify, badRequest, notFound, str, int, bool, parseJSONField,
};
