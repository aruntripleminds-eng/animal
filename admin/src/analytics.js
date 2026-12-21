/** Overview analytics: views, likes, saves, audio plays, shares + missing-media report. */
const express = require('express');
const { db } = require('./db');
const { requireAuth, requirePerm } = require('./helpers');

const router = express.Router();
router.use(requireAuth, requirePerm('analytics'));

const count = (sql, ...p) => db.prepare(sql).get(...p).n;

router.get('/overview', (req, res) => {
  const totals = {
    views: count(`SELECT COUNT(*) n FROM analytics_events WHERE type='view'`),
    audio_plays: count(`SELECT COUNT(*) n FROM analytics_events WHERE type='audio_play'`),
    shares: count(`SELECT COUNT(*) n FROM analytics_events WHERE type='share'`),
    searches: count(`SELECT COUNT(*) n FROM analytics_events WHERE type='search'`),
    likes: count(`SELECT COUNT(*) n FROM likes`),
    bookmarks: count(`SELECT COUNT(*) n FROM bookmarks`),
    comments: count(`SELECT COUNT(*) n FROM comments`),
    reports_open: count(`SELECT COUNT(*) n FROM reports WHERE status='open'`),
  };
  const content = {
    categories: count(`SELECT COUNT(*) n FROM categories`),
    categories_published: count(`SELECT COUNT(*) n FROM categories WHERE status='published'`),
    animals: count(`SELECT COUNT(*) n FROM animals`),
    animals_published: count(`SELECT COUNT(*) n FROM animals WHERE status='published'`),
    photos: count(`SELECT COUNT(*) n FROM photos`),
    audio_clips: count(`SELECT COUNT(*) n FROM audio`),
    languages: count(`SELECT COUNT(*) n FROM languages WHERE enabled=1`),
  };
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    days.push({
      date: d,
      views: count(`SELECT COUNT(*) n FROM analytics_events WHERE type='view' AND date(created_at)=?`, d),
      audio_plays: count(`SELECT COUNT(*) n FROM analytics_events WHERE type='audio_play' AND date(created_at)=?`, d),
      likes: count(`SELECT COUNT(*) n FROM likes WHERE date(created_at)=?`, d),
    });
  }
  const topViewed = db.prepare(`SELECT a.id, a.name, c.name AS category_name, COUNT(e.id) AS views
    FROM animals a LEFT JOIN analytics_events e ON e.animal_id=a.id AND e.type='view'
    JOIN categories c ON c.id=a.category_id
    WHERE a.status='published'
    GROUP BY a.id ORDER BY views DESC, a.name ASC LIMIT 5`).all();
  const topLiked = db.prepare(`SELECT a.id, a.name, COUNT(l.id) AS likes FROM animals a
    LEFT JOIN likes l ON l.animal_id=a.id WHERE a.status='published'
    GROUP BY a.id ORDER BY likes DESC, a.name ASC LIMIT 5`).all();
  const topAudio = db.prepare(`SELECT a.id, a.name, COUNT(e.id) AS plays FROM animals a
    LEFT JOIN analytics_events e ON e.animal_id=a.id AND e.type='audio_play'
    WHERE a.status='published' GROUP BY a.id ORDER BY plays DESC, a.name ASC LIMIT 5`).all();
  res.json({ totals, content, daily: days, top: { viewed: topViewed, liked: topLiked, audio: topAudio } });
});

/** Missing media: published animals without photos/cover/pronunciation in the default language, plus orphan settings. */
router.get('/missing-media', (req, res) => {
  const defLang = db.prepare(`SELECT code FROM languages WHERE is_default=1`).get()?.code || 'en';
  const rows = db.prepare(`SELECT a.id, a.slug, a.name, a.status, c.name AS category_name,
      (SELECT COUNT(*) FROM photos p WHERE p.animal_id=a.id) AS photo_count,
      (SELECT COUNT(*) FROM photos p WHERE p.animal_id=a.id AND p.is_cover=1) AS cover_count,
      (SELECT COUNT(*) FROM audio au WHERE au.animal_id=a.id AND au.type='pronunciation') AS pronunciation_count,
      (SELECT COUNT(*) FROM audio au WHERE au.animal_id=a.id AND au.type='pronunciation' AND au.language=?) AS pronunciation_default,
      (SELECT COUNT(*) FROM audio au WHERE au.animal_id=a.id AND au.type='sound') AS sound_count
    FROM animals a JOIN categories c ON c.id=a.category_id
    WHERE a.status='published'`).all(defLang);
  const problems = rows.map(r => {
    const missing = [];
    if (r.photo_count === 0) missing.push('no photos');
    if (r.cover_count === 0) missing.push('no cover photo set');
    if (r.pronunciation_count === 0) missing.push('no pronunciation audio (any language)');
    else if (r.pronunciation_default === 0) missing.push(`no pronunciation audio in default language "${defLang}"`);
    if (r.sound_count === 0) missing.push('no animal sound');
    return { ...r, problems: missing };
  }).filter(r => r.problems.length);
  const orphanFiles = [];
  const onDisk = (dir) => { try { return fs_readdir(dir); } catch { return []; } };
  function fs_readdir(dir) { return require('fs').readdirSync(dir); }
  const photoFiles = new Set(db.prepare(`SELECT filename FROM photos`).all().map(r => r.filename));
  const audioFiles = new Set(db.prepare(`SELECT filename FROM audio`).all().map(r => r.filename));
  const { DIRS } = require('./upload');
  for (const f of onDisk(DIRS.photos)) if (!photoFiles.has(f)) orphanFiles.push({ kind: 'photos', filename: f });
  for (const f of onDisk(DIRS.audio)) if (!audioFiles.has(f)) orphanFiles.push({ kind: 'audio', filename: f });
  res.json({ default_language: defLang, animals: problems, orphan_files: orphanFiles });
});

module.exports = router;
