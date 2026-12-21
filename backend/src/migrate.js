import { query, pool } from './db.js';

await query(`
CREATE TABLE IF NOT EXISTS users (id BIGSERIAL PRIMARY KEY, email TEXT UNIQUE NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS categories (id BIGSERIAL PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, sort_order INT NOT NULL DEFAULT 0, published BOOLEAN NOT NULL DEFAULT true);
CREATE TABLE IF NOT EXISTS animals (id BIGSERIAL PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, category_id BIGINT REFERENCES categories(id) ON DELETE SET NULL, description TEXT NOT NULL DEFAULT '', facts JSONB NOT NULL DEFAULT '[]', sound_file TEXT, cover_image TEXT, sort_order INT NOT NULL DEFAULT 0, published BOOLEAN NOT NULL DEFAULT false, updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS user_animals (user_id BIGINT REFERENCES users(id) ON DELETE CASCADE, animal_id BIGINT REFERENCES animals(id) ON DELETE CASCADE, kind TEXT NOT NULL CHECK(kind IN ('like','save')), created_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY(user_id, animal_id, kind));
CREATE TABLE IF NOT EXISTS comments (id BIGSERIAL PRIMARY KEY, user_id BIGINT REFERENCES users(id) ON DELETE CASCADE, animal_id BIGINT REFERENCES animals(id) ON DELETE CASCADE, body TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value JSONB NOT NULL);
`);
console.log('Neon schema ready');
await pool.end();
