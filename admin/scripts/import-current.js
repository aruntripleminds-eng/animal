// Imports the real Expo content into the admin SQLite schema. This is idempotent and
// intentionally replaces the demo seed so the dashboard reflects the shipped app.
const fs = require('fs'); const path = require('path'); const ts = require('typescript');
const { db, ROOT } = require('../src/db');
const source = path.resolve(ROOT, '../frontend/src/data/animalsData.ts');
const code = ts.transpileModule(fs.readFileSync(source, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const moduleExports = {}; const localRequire = (p) => p.includes('assets') ? p : require(p);
new Function('exports', 'require', code)(moduleExports, localRequire);
const { ANIMALS, CATEGORIES } = moduleExports;
const mediaRoot = path.join(ROOT, 'uploads'); const photoDir = path.join(mediaRoot, 'photos'); const audioDir = path.join(mediaRoot, 'audio');
fs.mkdirSync(photoDir, { recursive: true }); fs.mkdirSync(audioDir, { recursive: true });
const frontendAssets = path.resolve(ROOT, '../frontend/assets');
const slug = (x) => String(x).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const copyMatching = (dir, outDir, terms) => fs.readdirSync(dir).filter(f => terms.some(t => f.toLowerCase().includes(t))).map(f => { const out = path.join(outDir, f); fs.copyFileSync(path.join(dir, f), out); return f; });
db.exec('DELETE FROM audio; DELETE FROM photos; DELETE FROM animals; DELETE FROM categories;');
const catIds = new Map();
for (const [i, c] of CATEGORIES.entries()) { const id = db.prepare('INSERT INTO categories(slug,name,description,translations,color,icon,sort_order,status) VALUES(?,?,?,?,?,?,?,?)').run(c.id, c.name, c.subtitle || '', JSON.stringify({}), c.accentColor || '#3EC27F', c.icon || '🐾', i, 'published').lastInsertRowid; catIds.set(c.id, id); }
for (const [i, a] of ANIMALS.entries()) {
  const id = db.prepare('INSERT INTO animals(category_id,slug,name,translations,description,facts,habitat,region,diet,lifespan,size,sort_order,status,featured,published_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(catIds.get(a.categoryId), a.id, a.name, JSON.stringify(a.translations || {}), a.description || '', JSON.stringify(a.funFacts || []), a.habitat || '', a.region || '', a.diet || '', a.lifespan || '', '', i, 'published', 0, new Date().toISOString()).lastInsertRowid;
  const terms = [slug(a.id), slug(a.name)];
  const images = copyMatching(path.join(frontendAssets, 'images'), photoDir, terms).slice(0, 3);
  images.forEach((file, n) => db.prepare('INSERT INTO photos(animal_id,filename,original_name,is_cover,sort_order,size) VALUES(?,?,?,?,?,?)').run(id,file,file,n===0?1:0,n+1,fs.statSync(path.join(photoDir,file)).size));
  const audio = copyMatching(path.join(frontendAssets, 'audio'), audioDir, terms);
  audio.forEach(file => db.prepare('INSERT INTO audio(animal_id,type,language,filename,original_name,duration_ms,size) VALUES(?,?,?,?,?,?,?)').run(id,'sound','',file,file,0,fs.statSync(path.join(audioDir,file)).size));
}
console.log(`Imported ${CATEGORIES.length} categories and ${ANIMALS.length} current Expo animals into admin database`);
