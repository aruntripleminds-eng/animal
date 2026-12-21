/** Bulk CSV import/export for categories and animals. */
const express = require('express');
const { db } = require('./db');
const { requireAuth, requirePerm, requireWrite, audit, slugify, badRequest, str, int, bool } = require('./helpers');
const { uploadMemory } = require('./upload'); // buffer-only uploader: CSV is never written to media dirs

const router = express.Router();
// NOTE: mounted at '/api', so auth is applied per-route (a router.use() here would
// run for every /api/* request that flows through this router).
const guard = [requireAuth, requirePerm('csv'), requireWrite];

/* ---------- tiny RFC-4180-ish CSV parser ---------- */
function parseCSV(text) {
  const rows = []; let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(f => f !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some(f => f !== '')) rows.push(row);
  return rows;
}
const csvEscape = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCSV = (headers, rows) => [headers.join(','), ...rows.map(r => r.map(csvEscape).join(','))].join('\r\n') + '\r\n';

/* ---------- export ---------- */
router.get('/export/categories', guard, (req, res) => {
  const rows = db.prepare(`SELECT * FROM categories ORDER BY sort_order ASC`).all().map(c => {
    const t = JSON.parse(c.translations || '{}');
    return [c.slug, c.name, c.status, c.color, c.icon, c.description,
      Object.entries(t).map(([k, v]) => `${k}:${v.name || ''}|desc=${v.description || ''}`).join(' ~ ') || '',
      t ? JSON.stringify(t) : ''];
  });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="categories.csv"');
  res.send(toCSV(['slug', 'name', 'status', 'color', 'icon', 'description', 'translations_human', 'translations_json'], rows));
});

router.get('/export/animals', guard, (req, res) => {
  const rows = db.prepare(`SELECT a.*, c.slug AS category_slug FROM animals a JOIN categories c ON c.id=a.category_id ORDER BY c.sort_order, a.sort_order`).all().map(a => {
    const photos = db.prepare(`SELECT filename FROM photos WHERE animal_id=? ORDER BY is_cover DESC, sort_order ASC`).all(a.id).map(p => p.filename);
    const audio = db.prepare(`SELECT type, language, filename FROM audio WHERE animal_id=?`).all(a.id)
      .map(x => `${x.type === 'sound' ? 'sound' : 'pron:' + x.language}:${x.filename}`);
    return [a.slug, a.category_slug, a.name, a.status, a.featured ? '1' : '0', a.description,
      (JSON.parse(a.facts || '[]')).join(' | '), a.habitat, a.region, a.diet, a.lifespan, a.size,
      JSON.stringify(JSON.parse(a.translations || '{}')), photos.join(' | '), audio.join(' | ')];
  });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="animals.csv"');
  res.send(toCSV(['slug', 'category_slug', 'name', 'status', 'featured', 'description', 'facts',
    'habitat', 'region', 'diet', 'lifespan', 'size', 'translations_json', 'photo_files', 'audio_files'], rows));
});

router.get('/export/audit', guard, (req, res) => {
  const rows = db.prepare(`SELECT * FROM audit_logs ORDER BY id DESC LIMIT 5000`).all()
    .map(r => [r.id, r.created_at, r.username, r.action, r.entity_type, r.entity_id, r.details, r.ip]);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="audit_log.csv"');
  res.send(toCSV(['id', 'created_at', 'username', 'action', 'entity_type', 'entity_id', 'details', 'ip'], rows));
});

/* ---------- import: upsert by slug ---------- */
router.post('/import', guard, uploadMemory.single('file'), (req, res) => {
  const kind = req.body?.kind;
  if (!['categories', 'animals'].includes(kind)) return badRequest(res, 'kind must be categories | animals');
  const text = req.file ? req.file.buffer.toString('utf8').replace(/^\uFEFF/, '') : String(req.body?.csv || '');
  if (!text.trim()) return badRequest(res, 'Provide a CSV file (field "file") or pasted CSV in "csv"');
  const rows = parseCSV(text);
  if (rows.length < 2) return badRequest(res, 'CSV needs a header row and at least one data row');
  const headers = rows[0].map(h => h.trim().toLowerCase());
  const col = (name) => headers.indexOf(name);
  const result = { created: 0, updated: 0, errors: [], warnings: [] };

  const getCell = (r, name) => (col(name) >= 0 ? (r[col(name)] ?? '') : '');

  if (kind === 'categories') {
    const stmtUpd = db.prepare(`UPDATE categories SET name=?, description=?, translations=?, color=?, icon=?, status=?, updated_at=datetime('now') WHERE slug=?`);
    const stmtIns = db.prepare(`INSERT INTO categories (slug, name, description, translations, color, icon, sort_order, status) VALUES (?,?,?,?,?,?,?,?)`);
    const maxOrder = db.prepare(`SELECT COALESCE(MAX(sort_order),0) n FROM categories`).get().n;
    rows.slice(1).forEach((r, idx) => {
      try {
        const name = getCell(r, 'name').trim();
        if (!name) throw new Error('name is required');
        const slug = slugify(getCell(r, 'slug') || name);
        let translations = {};
        const tj = getCell(r, 'translations_json').trim();
        if (tj) { try { translations = JSON.parse(tj); } catch { throw new Error('translations_json is not valid JSON'); } }
        const status = ['published', 'hidden', 'draft'].includes(getCell(r, 'status')) ? getCell(r, 'status') : 'draft';
        const existing = db.prepare(`SELECT id FROM categories WHERE slug=?`).get(slug);
        if (existing) {
          stmtUpd.run(name, getCell(r, 'description'), JSON.stringify(translations), getCell(r, 'color') || '#4CAF50', getCell(r, 'icon') || '🐾', status, slug);
          result.updated++;
        } else {
          stmtIns.run(slug, name, getCell(r, 'description'), JSON.stringify(translations), getCell(r, 'color') || '#4CAF50', getCell(r, 'icon') || '🐾', maxOrder + idx + 1, status);
          result.created++;
        }
      } catch (e) { result.errors.push({ row: idx + 2, error: e.message }); }
    });
  } else {
    const stmtUpd = db.prepare(`UPDATE animals SET category_id=?, name=?, description=?, facts=?, habitat=?, region=?, diet=?, lifespan=?, size=?, translations=?, status=?, featured=?, updated_at=datetime('now') WHERE slug=?`);
    const stmtIns = db.prepare(`INSERT INTO animals (category_id, slug, name, description, facts, habitat, region, diet, lifespan, size, translations, status, featured, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    const catId = (cslug) => {
      const c = db.prepare(`SELECT id FROM categories WHERE slug=?`).get(cslug);
      if (!c) throw new Error(`category "${cslug}" not found (create it first)`);
      return c.id;
    };
    rows.slice(1).forEach((r, idx) => {
      try {
        const name = getCell(r, 'name').trim();
        const cslug = getCell(r, 'category_slug').trim();
        if (!name) throw new Error('name is required');
        if (!cslug) throw new Error('category_slug is required');
        const cat = catId(cslug);
        const slug = slugify(getCell(r, 'slug') || name);
        let translations = {}, facts = [];
        const tj = getCell(r, 'translations_json').trim();
        if (tj) { try { translations = JSON.parse(tj); } catch { throw new Error('translations_json is not valid JSON'); } }
        const fj = getCell(r, 'facts').trim();
        if (fj) facts = fj.split('|').map(s => s.trim()).filter(Boolean);
        const status = ['published', 'hidden', 'draft'].includes(getCell(r, 'status')) ? getCell(r, 'status') : 'draft';
        const existing = db.prepare(`SELECT id, category_id FROM animals WHERE slug=?`).get(slug);
        if (existing) {
          stmtUpd.run(cat, name, getCell(r, 'description'), JSON.stringify(facts), getCell(r, 'habitat'), getCell(r, 'region'),
            getCell(r, 'diet'), getCell(r, 'lifespan'), getCell(r, 'size'), JSON.stringify(translations), status, getCell(r, 'featured') === '1' ? 1 : 0, slug);
          result.updated++;
        } else {
          const order = db.prepare(`SELECT COALESCE(MAX(sort_order),0)+1 n FROM animals WHERE category_id=?`).get(cat).n;
          stmtIns.run(cat, slug, name, getCell(r, 'description'), JSON.stringify(facts), getCell(r, 'habitat'), getCell(r, 'region'),
            getCell(r, 'diet'), getCell(r, 'lifespan'), getCell(r, 'size'), JSON.stringify(translations), status,
            getCell(r, 'featured') === '1' ? 1 : 0, order);
          result.created++;
        }
        const photoFiles = getCell(r, 'photo_files').split('|').map(s => s.trim()).filter(Boolean);
        if (photoFiles.length) result.warnings.push({ row: idx + 2, msg: `Row "${slug}": photo_files listed (${photoFiles.length}) — CSV import links metadata only; upload actual images via Media.` });
      } catch (e) { result.errors.push({ row: idx + 2, error: e.message }); }
    });
  }
  audit(req, 'import', 'csv', kind, { created: result.created, updated: result.updated, errors: result.errors.length });
  res.json(result);
});

module.exports = router;
