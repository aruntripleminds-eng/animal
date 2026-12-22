/** Animal Names Generator — admin dashboard + media + APIs for the kids mobile app. */
const express = require('express');
const path = require('path');
const fs = require('fs');
const { dbFile } = require('./src/db');
const { ensureDefaults } = require('./src/defaults');

ensureDefaults();

const app = express();
app.set('trust proxy', 1);

// The Expo/Vercel client reads the live admin API from the browser. Keep the
// allow-list explicit so admin mutations are never opened to arbitrary sites.
const allowedOrigins = new Set([
  'https://animal-vso6-ten.vercel.app',
  'https://animal-vso6-git-frontend-tarun-75fc.vercel.app',
  'http://localhost:8081',
  'http://localhost:19006',
  ...(process.env.FRONTEND_ORIGIN || '').split(',').map((origin) => origin.trim()).filter(Boolean),
]);
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true }));

/* ---------- media storage (static, cacheable) ---------- */
const { DIRS } = require('./src/upload');
const mediaOpts = { maxAge: '1h', fallthrough: false };
app.use('/media/photos', express.static(DIRS.photos, mediaOpts));
app.use('/media/audio', express.static(DIRS.audio, mediaOpts));
app.use('/media/branding', express.static(DIRS.branding, mediaOpts));

/* ---------- APIs ---------- */
app.use('/api/auth', require('./src/auth'));
app.use('/api/categories', require('./src/categories'));
app.use('/api/animals', require('./src/animals'));
app.use('/api/media', require('./src/media'));
app.use('/api/feed', require('./src/feed'));
app.use('/api/engagement', require('./src/engagement'));
app.use('/api/content', require('./src/appearance'));
app.use('/api/analytics', require('./src/analytics'));
app.use('/api/admin', require('./src/admin'));
app.use('/api', require('./src/csv')); // provides /api/import and /api/export/*
app.use('/api/app', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});
app.use('/api/app', require('./src/app'));

/* ---------- admin dashboard (single self-contained HTML) ---------- */
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir, { index: 'index.html' }));

/* ---------- 404 + errors ---------- */
app.use((req, res) => res.status(404).json({ error: `No route: ${req.method} ${req.path}` }));
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  const code = err.status || (err.message?.includes('Unsupported file type') ? 400 : 500);
  if (code >= 500) console.error(err);
  res.status(code).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🐾 Animal Names admin dashboard: http://localhost:${PORT}`);
  console.log(`   Database: ${dbFile}`);
  console.log(`   Admin UI: http://localhost:${PORT}/  |  App APIs: http://localhost:${PORT}/api/app/bootstrap`);
});
module.exports = app;
