import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { query } from './db.js';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required. Configure it in Render or backend/.env.');
const app = express();
const allowedOrigins = [process.env.FRONTEND_ORIGIN, process.env.ADMIN_ORIGIN].filter(Boolean);
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : true }));
app.use(express.json({ limit: '2mb' }));
const port = Number(process.env.PORT || 10000);

async function getUser(email) {
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) return null;
  const result = await query('INSERT INTO users(email) VALUES($1) ON CONFLICT(email) DO UPDATE SET email=EXCLUDED.email RETURNING id,email', [email.toLowerCase().trim()]);
  return result.rows[0];
}

app.get('/health', async (_req, res, next) => { try { await query('SELECT 1'); res.json({ ok: true, service: 'animal-names-backend', database: 'connected' }); } catch (e) { next(e); } });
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
