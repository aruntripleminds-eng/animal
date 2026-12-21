/** Appearance (branding/colors/nav), the six app screens, languages, sound defaults, notifications, help & privacy pages. */
const express = require('express');
const fs = require('fs');
const path = require('path');
const { db } = require('./db');
const { requireAuth, requirePerm, requireWrite, audit, badRequest, notFound, str, int } = require('./helpers');
const { uploadBranding, DIRS } = require('./upload');

const router = express.Router();
const ROOT = path.join(__dirname, '..');

/* ================= APPEARANCE ================= */
router.get('/appearance', requireAuth, (req, res) => {
  res.json(db.prepare(`SELECT * FROM appearance WHERE id=1`).get());
});

router.put('/appearance', requireAuth, requirePerm('appearance'), requireWrite, (req, res) => {
  const a = db.prepare(`SELECT * FROM appearance WHERE id=1`).get();
  const b = req.body || {};
  const fields = {
    app_name: str(b.app_name, 80),
    logo_path: str(b.logo_path, 300), splash_path: str(b.splash_path, 300),
    primary_color: /^#[0-9a-fA-F]{3,8}$/.test(b.primary_color || '') ? b.primary_color : a.primary_color,
    secondary_color: /^#[0-9a-fA-F]{3,8}$/.test(b.secondary_color || '') ? b.secondary_color : a.secondary_color,
    accent_color: /^#[0-9a-fA-F]{3,8}$/.test(b.accent_color || '') ? b.accent_color : a.accent_color,
    background_color: /^#[0-9a-fA-F]{3,8}$/.test(b.background_color || '') ? b.background_color : a.background_color,
    text_color: /^#[0-9a-fA-F]{3,8}$/.test(b.text_color || '') ? b.text_color : a.text_color,
    font_family: str(b.font_family, 40),
    dark_mode_support: b.dark_mode_support === undefined ? a.dark_mode_support : (b.dark_mode_support ? 1 : 0),
  };
  fields.app_name = fields.app_name || a.app_name;
  fields.logo_path = b.logo_path !== undefined ? fields.logo_path : a.logo_path;
  fields.splash_path = b.splash_path !== undefined ? fields.splash_path : a.splash_path;
  fields.font_family = fields.font_family || a.font_family;
  let nav = a.nav_items;
  if (b.nav_items !== undefined) {
    if (!Array.isArray(b.nav_items) || b.nav_items.some(v => !['home', 'discover', 'categories', 'collection', 'more'].includes(v))) {
      return badRequest(res, 'nav_items must be an array from: home, discover, categories, collection, more');
    }
    nav = JSON.stringify(b.nav_items);
  }
  db.prepare(`UPDATE appearance SET app_name=?, logo_path=?, splash_path=?, primary_color=?, secondary_color=?, accent_color=?, background_color=?, text_color=?, font_family=?, dark_mode_support=?, nav_items=?, updated_at=datetime('now') WHERE id=1`)
    .run(fields.app_name, fields.logo_path, fields.splash_path, fields.primary_color, fields.secondary_color, fields.accent_color,
      fields.background_color, fields.text_color, fields.font_family, fields.dark_mode_support, nav);
  audit(req, 'update', 'appearance', 1, b);
  res.json(db.prepare(`SELECT * FROM appearance WHERE id=1`).get());
});

router.post('/upload/:what', requireAuth, requirePerm('appearance'), requireWrite, uploadBranding.single('file'), (req, res) => {
  const what = req.params.what;
  if (!['logo', 'splash'].includes(what)) return badRequest(res, 'what must be logo | splash');
  if (!req.file) return badRequest(res, 'No file received (field name must be "file")');
  const col = what === 'logo' ? 'logo_path' : 'splash_path';
  const prev = db.prepare(`SELECT ${col} AS v FROM appearance WHERE id=1`).get().v;
  if (prev && prev.startsWith('/media/branding/')) { try { fs.unlinkSync(path.join(DIRS.branding, path.basename(prev))); } catch {} }
  db.prepare(`UPDATE appearance SET ${col}=?, updated_at=datetime('now') WHERE id=1`).run(`/media/branding/${req.file.filename}`);
  audit(req, 'upload', what, 1, { filename: req.file.filename });
  res.json({ ok: true, path: `/media/branding/${req.file.filename}`, appearance: db.prepare(`SELECT * FROM appearance WHERE id=1`).get() });
});

router.delete('/upload/:what', requireAuth, requirePerm('appearance'), requireWrite, (req, res) => {
  const what = req.params.what;
  const col = what === 'logo' ? 'logo_path' : 'splash_path';
  const prev = db.prepare(`SELECT ${col} AS v FROM appearance WHERE id=1`).get().v;
  if (prev && prev.startsWith('/media/branding/')) { try { fs.unlinkSync(path.join(DIRS.branding, path.basename(prev))); } catch {} }
  db.prepare(`UPDATE appearance SET ${col}='', updated_at=datetime('now') WHERE id=1`).run();
  audit(req, 'delete', what, 1);
  res.json({ ok: true });
});

/* ================= THE SIX APP SCREENS ================= */
const SCREEN_KEYS = ['home', 'discover', 'categories', 'detail', 'collection', 'more'];

router.get('/screens', requireAuth, (req, res) => {
  res.json(SCREEN_KEYS.map(k => {
    let row = db.prepare(`SELECT * FROM screens WHERE screen_key=?`).get(k);
    return row;
  }).filter(Boolean));
});

function upsertScreen(key, b) {
  const existing = db.prepare(`SELECT * FROM screens WHERE screen_key=?`).get(key);
  if (!existing) return null;
  const layout = b.layout !== undefined ? str(b.layout, 40) : existing.layout;
  let config = existing.config;
  if (b.config !== undefined) {
    if (typeof b.config === 'string') { try { JSON.parse(b.config); } catch { return 'config must be valid JSON'; } }
    config = JSON.stringify(typeof b.config === 'object' ? b.config : JSON.parse(b.config));
  }
  db.prepare(`UPDATE screens SET title=?, subtitle=?, enabled=?, layout=?, config=? WHERE screen_key=?`).run(
    b.title !== undefined ? str(b.title, 120) : existing.title,
    b.subtitle !== undefined ? str(b.subtitle, 300) : existing.subtitle,
    b.enabled === undefined ? existing.enabled : (b.enabled ? 1 : 0),
    layout, config, key);
  return db.prepare(`SELECT * FROM screens WHERE screen_key=?`).get(key);
}

router.put('/screens/:key', requireAuth, requirePerm('screens'), requireWrite, (req, res) => {
  const key = req.params.key;
  if (!SCREEN_KEYS.includes(key)) return badRequest(res, `Unknown screen "${key}". Valid: ${SCREEN_KEYS.join(', ')}`);
  const row = upsertScreen(key, req.body || {});
  if (row === null) return notFound(res, 'Screen');
  if (row === 'config must be valid JSON') return badRequest(res, row);
  audit(req, 'update', 'screen', key, req.body);
  res.json(row);
});

/* ================= LANGUAGES ================= */
router.get('/languages', requireAuth, (req, res) => {
  res.json(db.prepare(`SELECT * FROM languages ORDER BY is_default DESC, sort_order ASC, code ASC`).all());
});

router.post('/languages', requireAuth, requirePerm('languages'), requireWrite, (req, res) => {
  const b = req.body || {};
  const code = String(b.code || '').trim().toLowerCase();
  if (!/^[a-z]{2,3}(-[a-z0-9-]+)?$/.test(code)) return badRequest(res, 'code must look like "en", "de" or "pt-br"');
  if (!b.name) return badRequest(res, 'name is required');
  if (db.prepare(`SELECT id FROM languages WHERE code=?`).get(code)) return badRequest(res, `Language ${code} already exists`);
  const order = db.prepare(`SELECT COALESCE(MAX(sort_order),-1)+1 n FROM languages`).get().n;
  const info = db.prepare(`INSERT INTO languages (code, name, native_name, enabled, is_default, sort_order) VALUES (?,?,?,?,?,?)`)
    .run(code, str(b.name, 60), str(b.native_name, 60), b.enabled === undefined ? 1 : (b.enabled ? 1 : 0), b.is_default ? 1 : 0, order);
  if (b.is_default) db.prepare(`UPDATE languages SET is_default=0 WHERE id != ?`).run(info.lastInsertRowid);
  audit(req, 'create', 'language', code, b);
  res.status(201).json(db.prepare(`SELECT * FROM languages WHERE id=?`).get(info.lastInsertRowid));
});

router.put('/languages/:id', requireAuth, requirePerm('languages'), requireWrite, (req, res) => {
  const l = db.prepare(`SELECT * FROM languages WHERE id=?`).get(req.params.id);
  if (!l) return notFound(res, 'Language');
  const b = req.body || {};
  db.prepare(`UPDATE languages SET name=?, native_name=?, enabled=? WHERE id=?`).run(
    b.name !== undefined ? str(b.name, 60) : l.name,
    b.native_name !== undefined ? str(b.native_name, 60) : l.native_name,
    b.enabled === undefined ? l.enabled : (b.enabled ? 1 : 0), l.id);
  if (b.is_default) {
    db.prepare(`UPDATE languages SET is_default=0`).run();
    db.prepare(`UPDATE languages SET is_default=1, enabled=1 WHERE id=?`).run(l.id);
  }
  audit(req, 'update', 'language', l.code, b);
  res.json(db.prepare(`SELECT * FROM languages WHERE id=?`).get(l.id));
});

router.delete('/languages/:id', requireAuth, requirePerm('languages'), requireWrite, (req, res) => {
  const l = db.prepare(`SELECT * FROM languages WHERE id=?`).get(req.params.id);
  if (!l) return notFound(res, 'Language');
  if (l.is_default) return badRequest(res, 'Cannot delete the default language — set another default first');
  db.prepare(`DELETE FROM languages WHERE id=?`).run(l.id);
  audit(req, 'delete', 'language', l.code);
  res.json({ ok: true });
});

/* ================= SOUND DEFAULTS ================= */
router.get('/sound', requireAuth, (req, res) => res.json(db.prepare(`SELECT * FROM sound_settings WHERE id=1`).get()));

router.put('/sound', requireAuth, requirePerm('sound'), requireWrite, (req, res) => {
  const s = db.prepare(`SELECT * FROM sound_settings WHERE id=1`).get();
  const b = req.body || {};
  const flags = ['pronunciation_enabled', 'animal_sounds_enabled', 'autoplay_audio'];
  const upd = {};
  for (const f of flags) if (b[f] !== undefined) upd[f] = b[f] ? 1 : 0;
  if (b.default_volume !== undefined) upd.default_volume = Math.max(0, Math.min(100, int(b.default_volume, 80)));
  if (b.fallback_language !== undefined) upd.fallback_language = str(b.fallback_language, 10).toLowerCase();
  const keys = Object.keys(upd);
  if (keys.length) db.prepare(`UPDATE sound_settings SET ${keys.map(k => `${k}=?`).join(', ')} WHERE id=1`).run(...keys.map(k => upd[k]));
  audit(req, 'update', 'sound_settings', 1, upd);
  res.json(db.prepare(`SELECT * FROM sound_settings WHERE id=1`).get());
});

/* ================= NOTIFICATIONS ================= */
router.get('/notifications', requireAuth, (req, res) => {
  res.json(db.prepare(`SELECT * FROM notifications ORDER BY created_at DESC LIMIT 200`).all());
});

router.post('/notifications', requireAuth, requirePerm('notifications'), requireWrite, (req, res) => {
  const b = req.body || {};
  if (!b.title) return badRequest(res, 'title is required');
  const status = ['draft', 'scheduled', 'sent', 'cancelled'].includes(b.status) ? b.status : 'draft';
  const info = db.prepare(`INSERT INTO notifications (title, body, type, scheduled_at, status) VALUES (?,?,?,?,?)`)
    .run(str(b.title, 120), str(b.body, 1000), str(b.type, 30) || 'general', b.scheduled_at || null, status);
  audit(req, 'create', 'notification', info.lastInsertRowid, { title: b.title });
  res.status(201).json(db.prepare(`SELECT * FROM notifications WHERE id=?`).get(info.lastInsertRowid));
});

router.put('/notifications/:id', requireAuth, requirePerm('notifications'), requireWrite, (req, res) => {
  const n = db.prepare(`SELECT * FROM notifications WHERE id=?`).get(req.params.id);
  if (!n) return notFound(res, 'Notification');
  const b = req.body || {};
  db.prepare(`UPDATE notifications SET title=?, body=?, type=?, scheduled_at=?, status=? WHERE id=?`).run(
    b.title !== undefined ? str(b.title, 120) : n.title,
    b.body !== undefined ? str(b.body, 1000) : n.body,
    b.type !== undefined ? str(b.type, 30) : n.type,
    b.scheduled_at !== undefined ? b.scheduled_at : n.scheduled_at,
    b.status !== undefined && ['draft', 'scheduled', 'sent', 'cancelled'].includes(b.status) ? b.status : n.status, n.id);
  audit(req, 'update', 'notification', n.id, b);
  res.json(db.prepare(`SELECT * FROM notifications WHERE id=?`).get(n.id));
});

router.delete('/notifications/:id', requireAuth, requirePerm('notifications'), requireWrite, (req, res) => {
  const info = db.prepare(`DELETE FROM notifications WHERE id=?`).run(req.params.id);
  if (!info.changes) return notFound(res, 'Notification');
  audit(req, 'delete', 'notification', req.params.id);
  res.json({ ok: true });
});

/* ================= HELP & PRIVACY PAGES ================= */
const PAGE_SLUGS = ['help', 'privacy'];
router.get('/pages', requireAuth, (req, res) => {
  res.json(PAGE_SLUGS.map(s => db.prepare(`SELECT * FROM content_pages WHERE slug=?`).get(s)).filter(Boolean));
});
router.put('/pages/:slug', requireAuth, requirePerm('pages'), requireWrite, (req, res) => {
  const slug = req.params.slug;
  if (!PAGE_SLUGS.includes(slug)) return badRequest(res, `Unknown page "${slug}". Valid: ${PAGE_SLUGS.join(', ')}`);
  const existing = db.prepare(`SELECT * FROM content_pages WHERE slug=?`).get(slug);
  const b = req.body || {};
  if (existing) {
    db.prepare(`UPDATE content_pages SET title=?, body=?, updated_at=datetime('now') WHERE slug=?`).run(
      b.title !== undefined ? str(b.title, 200) : existing.title,
      b.body !== undefined ? String(b.body).slice(0, 50000) : existing.body, slug);
  } else {
    db.prepare(`INSERT INTO content_pages (slug, title, body) VALUES (?,?,?)`).run(slug, str(b.title, 200) || slug, String(b.body || '').slice(0, 50000));
  }
  audit(req, 'update', 'page', slug);
  res.json(db.prepare(`SELECT * FROM content_pages WHERE slug=?`).get(slug));
});

module.exports = router;
