import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import { query } from './db.js';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required. Configure it in Render or backend/.env.');
const app = express();
const allowedOrigins = [process.env.FRONTEND_ORIGIN, process.env.ADMIN_ORIGIN].filter(Boolean);
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : true }));
app.use(express.json({ limit: '2mb' }));
const port = Number(process.env.PORT || 10000);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function getUser(email) {
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) return null;
  const result = await query('INSERT INTO users(email) VALUES($1) ON CONFLICT(email) DO UPDATE SET email=EXCLUDED.email RETURNING id,email', [email.toLowerCase().trim()]);
  return result.rows[0];
}

app.get('/health', async (_req, res, next) => { try { await query('SELECT 1'); res.json({ ok: true, service: 'animal-names-backend', database: 'connected' }); } catch (e) { next(e); } });
app.get('/admin', (_req, res) => res.sendFile(path.join(__dirname, '../public/admin.html')));
app.get('/api/admin/categories', async (_req, res, next) => { try { const { rows } = await query('SELECT * FROM categories ORDER BY sort_order,name'); res.json({ categories: rows }); } catch (e) { next(e); } });
app.post('/api/admin/categories', async (req, res, next) => { try { const { slug, name, sort_order = 0, published = true } = req.body || {}; if (!slug || !name) return res.status(400).json({ error: 'slug and name are required' }); const { rows } = await query('INSERT INTO categories(slug,name,sort_order,published) VALUES($1,$2,$3,$4) RETURNING *', [slug, name, Number(sort_order), Boolean(published)]); res.status(201).json({ category: rows[0] }); } catch (e) { next(e); } });
app.patch('/api/admin/categories/:id', async (req, res, next) => { try { const { name, sort_order, published } = req.body || {}; const { rows } = await query('UPDATE categories SET name=COALESCE($1,name),sort_order=COALESCE($2,sort_order),published=COALESCE($3,published) WHERE id=$4 RETURNING *', [name, sort_order == null ? null : Number(sort_order), published == null ? null : Boolean(published), req.params.id]); if (!rows[0]) return res.status(404).json({ error: 'Category not found' }); res.json({ category: rows[0] }); } catch (e) { next(e); } });
app.delete('/api/admin/categories/:id', async (req, res, next) => { try { await query('DELETE FROM categories WHERE id=$1', [req.params.id]); res.status(204).end(); } catch (e) { next(e); } });
app.get('/api/admin/animals', async (_req, res, next) => { try { const { rows } = await query('SELECT a.*,c.name AS category_name FROM animals a LEFT JOIN categories c ON c.id=a.category_id ORDER BY a.sort_order,a.name'); res.json({ animals: rows }); } catch (e) { next(e); } });
app.post('/api/admin/animals', async (req, res, next) => { try { const b = req.body || {}; if (!b.slug || !b.name) return res.status(400).json({ error: 'slug and name are required' }); const { rows } = await query('INSERT INTO animals(slug,name,category_id,description,facts,sound_file,cover_image,sort_order,published) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *', [b.slug,b.name,b.category_id || null,b.description || '',JSON.stringify(b.facts || []),b.sound_file || null,b.cover_image || null,Number(b.sort_order || 0),Boolean(b.published)]); res.status(201).json({ animal: rows[0] }); } catch (e) { next(e); } });
app.patch('/api/admin/animals/:id', async (req, res, next) => { try { const b = req.body || {}; const { rows } = await query('UPDATE animals SET name=COALESCE($1,name),category_id=COALESCE($2,category_id),description=COALESCE($3,description),facts=COALESCE($4,facts),sound_file=COALESCE($5,sound_file),cover_image=COALESCE($6,cover_image),sort_order=COALESCE($7,sort_order),published=COALESCE($8,published),updated_at=now() WHERE id=$9 RETURNING *', [b.name || null,b.category_id || null,b.description || null,b.facts ? JSON.stringify(b.facts) : null,b.sound_file || null,b.cover_image || null,b.sort_order == null ? null : Number(b.sort_order),b.published == null ? null : Boolean(b.published),req.params.id]); if (!rows[0]) return res.status(404).json({ error: 'Animal not found' }); res.json({ animal: rows[0] }); } catch (e) { next(e); } });
app.delete('/api/admin/animals/:id', async (req, res, next) => { try { await query('DELETE FROM animals WHERE id=$1', [req.params.id]); res.status(204).end(); } catch (e) { next(e); } });
app.post('/api/app/session', async (req, res, next) => { try { const user = await getUser(req.body?.email); if (!user) return res.status(400).json({ error: 'Valid email is required' }); res.json({ user }); } catch (e) { next(e); } });
app.get('/api/app/feed', async (_req, res, next) => { try { const { rows } = await query(`SELECT a.*, c.slug AS category_slug, c.name AS category_name FROM animals a LEFT JOIN categories c ON c.id=a.category_id WHERE a.published=true ORDER BY a.sort_order,a.name`); res.json({ animals: rows }); } catch (e) { next(e); } });
app.get('/api/app/categories', async (_req, res, next) => { try { const { rows } = await query('SELECT * FROM categories WHERE published=true ORDER BY sort_order,name'); res.json({ categories: rows }); } catch (e) { next(e); } });
app.get('/api/app/animals/:slug', async (req, res, next) => { try { const { rows } = await query('SELECT a.*, c.slug AS category_slug, c.name AS category_name FROM animals a LEFT JOIN categories c ON c.id=a.category_id WHERE a.slug=$1 AND a.published=true', [req.params.slug]); if (!rows[0]) return res.status(404).json({ error: 'Animal not found' }); res.json({ animal: rows[0] }); } catch (e) { next(e); } });
app.post('/api/app/actions', async (req, res, next) => { try { const { email, animalId, kind, enabled = true } = req.body || {}; const user = await getUser(email); if (!user || !animalId || !['like','save'].includes(kind)) return res.status(400).json({ error: 'email, animalId and kind are required' }); if (enabled) await query('INSERT INTO user_animals(user_id,animal_id,kind) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [user.id, animalId, kind]); else await query('DELETE FROM user_animals WHERE user_id=$1 AND animal_id=$2 AND kind=$3', [user.id, animalId, kind]); res.json({ ok: true }); } catch (e) { next(e); } });
app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Internal server error' }); });
const server = app.listen(port, () => console.log(`Animal backend listening on ${port}`));
const shutdown = async (signal) => { console.log(`${signal}: shutting down`); server.close(async () => { const { pool } = await import('./db.js'); await pool.end(); process.exit(0); }); };
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
