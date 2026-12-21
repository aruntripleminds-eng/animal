/**
 * Seed script — demo content + generated media.
 *   node scripts/seed.js          # add demo data if the DB is empty
 *   node scripts/seed.js --fresh  # wipe DB + uploads, then seed from scratch
 * Photos are generated as SVG scenes, audio as WAV tones (placeholder media for demo).
 */
const path = require('path');
const fs = require('fs');
const { db, dbFile, ROOT } = require('../src/db');
const { hashPassword, slugify } = require('../src/helpers');

if (process.argv.includes('--fresh')) {
  const mediaRoot = process.env.MEDIA_ROOT || path.join(ROOT, 'uploads');
  for (const dir of ['photos', 'audio', 'branding']) {
    const d = path.join(mediaRoot, dir);
    fs.mkdirSync(d, { recursive: true });
    for (const f of fs.readdirSync(d)) fs.unlinkSync(path.join(d, f));
  }
  for (const f of ['animal_admin.db', 'animal_admin.db-wal', 'animal_admin.db-shm']) {
    const p = path.join(ROOT, 'data', f);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
  console.log('• Wiped database and media (fresh)');
  process.exit(0); // re-run without --fresh to actually seed
}

const MEDIA_ROOT = process.env.MEDIA_ROOT || path.join(ROOT, 'uploads');
const PHOTOS_DIR = path.join(MEDIA_ROOT, 'photos');
const AUDIO_DIR = path.join(MEDIA_ROOT, 'audio');
const BRAND_DIR = path.join(MEDIA_ROOT, 'branding');

/* ================= media generators ================= */
function svgPhoto(animal, index, emoji, colorA, colorB) {
  const W = 640, H = 480;
  const angle = [0, 45, 90][index % 3];
  const y = 120 + index * 40;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1" gradientTransform="rotate(${angle} 0.5 0.5)">
    <stop offset="0" stop-color="${colorA}"/><stop offset="1" stop-color="${colorB}"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <circle cx="90" cy="${y}" r="46" fill="#ffffff" opacity="0.35"/>
  <circle cx="${W - 110}" cy="${H - 110}" r="70" fill="#ffffff" opacity="0.22"/>
  <text x="${W / 2}" y="${H / 2 + 80}" font-size="180" text-anchor="middle">${emoji}</text>
  <text x="${W / 2}" y="60" font-family="sans-serif" font-size="34" font-weight="bold" fill="#fff" opacity="0.9" text-anchor="middle">${animal} — photo ${index + 1}</text>
</svg>`;
}

function writeWav(file, samples, rate = 22050) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(samples[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, buf);
}
const env = (i, n, attack = 0.02, release = 0.4) => {
  const t = i / n;
  return Math.min(1, t / attack) * Math.min(1, (1 - t) / release);
};
/** Pronunciation: 3 cheerful "syllables". Each language gets a base pitch. */
function pronWav(lang, name) {
  const rate = 22050, dur = 0.9, n = Math.floor(rate * dur);
  const base = { en: 440, de: 392, es: 494, fr: 466 }[lang] || 440;
  const out = new Float32Array(n);
  const syl = Math.max(2, Math.min(4, name.split(/[-\s]/).length + 1));
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const seg = Math.floor(t / (dur / syl));
    const pitch = base * [1, 1.25, 0.9, 1.1][seg % 4];
    out[i] = 0.5 * env(i, n) * Math.sin(2 * Math.PI * pitch * t) * (1 + 0.2 * Math.sin(2 * Math.PI * 6 * t));
  }
  return out;
}
/** Animal sound: growl / tweet / hiss style tone depending on species pitch. */
function soundWav(baseFreq, style) {
  const rate = 22050, dur = style === 'chirp' ? 0.5 : 0.8, n = Math.floor(rate * dur);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / rate, p = i / n;
    let v;
    if (style === 'chirp') v = Math.sin(2 * Math.PI * (baseFreq + 600 * p) * t);
    else if (style === 'hiss') v = (Math.random() * 2 - 1) * 0.4 + 0.3 * Math.sin(2 * Math.PI * baseFreq * 2 * t);
    else v = Math.sin(2 * Math.PI * baseFreq * (1 - 0.3 * p) * t) + 0.25 * (Math.random() * 2 - 1);
    out[i] = 0.55 * env(i, n, 0.05, 0.35) * v;
  }
  return out;
}

/* ================= demo content ================= */
const CATEGORIES = [
  { slug: 'farm', name: 'Farm Animals', icon: '🐮', color: '#F2B234', description: 'Friends who live on the farm', status: 'published' },
  { slug: 'safari', name: 'Safari Animals', icon: '🦁', color: '#E07B39', description: 'Big adventurers of the savanna', status: 'published' },
  { slug: 'pets', name: 'Pets', icon: '🐶', color: '#4CAF8D', description: 'Our best friends at home', status: 'published' },
  { slug: 'ocean', name: 'Ocean Animals', icon: '🐋', color: '#3D9BE9', description: 'Swimmers of the deep blue sea', status: 'published' },
  { slug: 'birds', name: 'Birds', icon: '🦜', color: '#9C6ADE', description: 'Feathered friends who fly', status: 'published' },
  { slug: 'bugs', name: 'Little Bugs', icon: '🦋', color: '#66BB6A', description: 'Tiny crawlers in the garden', status: 'published' },
];

const A = (cat, name, emoji, opts = {}) => ({ cat, name, emoji, ...opts });

const ANIMALS = [
  A('farm', 'Cow', '🐮', { de: 'Kuh', es: 'Vaca', habitat: 'Barns and green meadows', region: 'Worldwide farms', diet: 'Grass and hay', lifespan: '18–22 years', size: 'Up to 1.5 m tall', soundStyle: 'moo', facts: ['Cows have four stomachs to digest grass.', 'A cow can moo in an accent from her region!', 'Cows drink as much as a bathtub full of water every day.'] }),
  A('farm', 'Pig', '🐷', { de: 'Schwein', es: 'Cerdo', habitat: 'Barns and mud puddles', region: 'Worldwide farms', diet: 'Everything — pigs are omnivores', lifespan: '15–20 years', size: 'Up to 1 m tall', soundStyle: 'growl', facts: ['Pigs are as smart as three-year-old kids.', 'A pig’s snout is as sensitive as your fingertip.', 'Pigs love to cool off in mud — it works like sunscreen!'] }),
  A('farm', 'Horse', '🐴', { de: 'Pferd', es: 'Caballo', habitat: 'Stables and pastures', region: 'Worldwide', diet: 'Grass, hay and apples', lifespan: '25–30 years', size: 'Up to 1.8 m tall', soundStyle: 'whinny', facts: ['Horses can sleep standing up.', 'A baby horse is called a foal.', 'Horses can see almost all the way around their body.'] }),
  A('safari', 'Lion', '🦁', { de: 'Löwe', es: 'León', habitat: 'Grasslands and savannas', region: 'Africa', diet: 'Meat — lions are hunters', lifespan: '10–14 years', size: 'Up to 1.2 m tall', soundStyle: 'roar', facts: ['A lion’s roar can be heard 8 km away.', 'Lions are the only cats that live in big groups called prides.', 'Lion cubs love to play-fight to practice hunting.'] }),
  A('safari', 'Elephant', '🐘', { de: 'Elefant', es: 'Elefante', habitat: 'Savannas and forests', region: 'Africa and Asia', diet: 'Leaves, fruit and bark', lifespan: '60–70 years', size: 'Up to 3.3 m tall', soundStyle: 'growl', facts: ['Elephants talk with sounds too low for humans to hear.', 'An elephant’s trunk has 40,000 muscles.', 'Elephants can recognize themselves in a mirror.'] }),
  A('safari', 'Giraffe', '🦒', { de: 'Giraffe', es: 'Jirafa', habitat: 'Open savannas', region: 'Africa', diet: 'Acacia leaves', lifespan: '20–25 years', size: 'Up to 5.5 m tall', soundStyle: 'hum', facts: ['Giraffes are the tallest animals on land.', 'Each giraffe’s pattern is unique, like a fingerprint.', 'Giraffes need only 5–30 minutes of sleep a day.'] }),
  A('safari', 'Zebra', '🦓', { de: 'Zebra', es: 'Cebra', habitat: 'Grasslands', region: 'Africa', diet: 'Grass', lifespan: '20–25 years', size: 'Up to 1.5 m tall', soundStyle: 'whinny', facts: ['Zebras are black with white stripes, not white with black!', 'Stripes confuse biting flies.', 'A zebra family is called a harem.'] }),
  A('pets', 'Dog', '🐶', { de: 'Hund', es: 'Perro', habitat: 'Our homes', region: 'Everywhere people live', diet: 'Dog food and treats', lifespan: '10–13 years', size: '15 cm – 1 m tall', soundStyle: 'bark', facts: ['Dogs can smell 100,000 times better than people.', 'Every dog nose print is unique, like a fingerprint.', 'Dogs dream just like humans do.'] }),
  A('pets', 'Cat', '🐱', { de: 'Katze', es: 'Gato', habitat: 'Our homes and gardens', region: 'Everywhere people live', diet: 'Cat food and fish', lifespan: '12–18 years', size: 'About 25 cm tall', soundStyle: 'meow', facts: ['Cats purr at a frequency that helps bones heal.', 'A group of kittens is called a kindle.', 'Cats can rotate their ears 180 degrees.'] }),
  A('pets', 'Rabbit', '🐰', { de: 'Hase', es: 'Conejo', habitat: 'Burrows and meadows', region: 'Worldwide', diet: 'Carrots, greens and hay', lifespan: '8–12 years', size: 'About 20–50 cm long', soundStyle: 'chirp', facts: ['A happy rabbit does a twist in the air called a binky.', 'Rabbit teeth never stop growing.', 'Rabbits can turn their ears like satellite dishes.'] }),
  A('ocean', 'Dolphin', '🐬', { de: 'Delfin', es: 'Delfín', habitat: 'Warm oceans and bays', region: 'Oceans worldwide', diet: 'Fish and squid', lifespan: '20–45 years', size: '2–4 m long', soundStyle: 'chirp', facts: ['Dolphins call each other by special whistle names.', 'They sleep with half their brain awake.', 'Dolphins can jump 6 m above the water!'] }),
  A('ocean', 'Whale', '🐋', { de: 'Wal', es: 'Ballena', habitat: 'Deep oceans', region: 'Oceans worldwide', diet: 'Krill and small fish', lifespan: '70–90 years', size: 'Up to 30 m long', soundStyle: 'hum', facts: ['The blue whale’s heart is the size of a small car.', 'Whale songs can travel across whole oceans.', 'A baby whale gains 90 kg every day.'] }),
  A('ocean', 'Octopus', '🐙', { de: 'Krake', es: 'Pulpo', habitat: 'Coral reefs and rocky dens', region: 'Oceans worldwide', diet: 'Crabs and shellfish', lifespan: '1–2 years', size: '30 cm – 6 m long', soundStyle: 'hiss', facts: ['Octopuses have three hearts and blue blood.', 'They can squeeze through a hole as small as a coin.', 'Each arm can make its own decisions!'] }),
  A('birds', 'Parrot', '🦜', { de: 'Papagei', es: 'Loro', habitat: 'Rainforests', region: 'South America, Africa, Asia', diet: 'Seeds, fruit and nuts', lifespan: '40–80 years', size: '8–100 cm', soundStyle: 'chirp', facts: ['Some parrots live longer than humans!', 'Parrots use their beaks like a third foot to climb.', 'The African grey parrot can learn over 100 words.'] }),
  A('birds', 'Owl', '🦉', { de: 'Eule', es: 'Búho', habitat: 'Forests, barns and caves', region: 'Worldwide', diet: 'Mice and insects', lifespan: '5–25 years', size: '13–70 cm tall', soundStyle: 'hiss', facts: ['Owls turn their heads 270 degrees.', 'Their feathers make flight totally silent.', 'An owl’s eyes are fixed — that’s why it turns its head.'] }),
  A('birds', 'Penguin', '🐧', { de: 'Pinguin', es: 'Pingüino', habitat: 'Ice, coasts and cold seas', region: 'Antarctica and southern seas', diet: 'Fish and krill', lifespan: '15–20 years', size: '30–120 cm tall', soundStyle: 'chirp', facts: ['Penguins are birds that swim but cannot fly.', 'Emperor penguins can hold their breath for 20 minutes.', 'Penguin couples greet each other with a special song.'] }),
  A('bugs', 'Butterfly', '🦋', { de: 'Schmetterling', es: 'Mariposa', habitat: 'Gardens and meadows', region: 'Worldwide', diet: 'Nectar from flowers', lifespan: '2 weeks – 9 months', size: '3–30 cm wingspan', soundStyle: 'chirp', facts: ['Butterflies taste with their feet!', 'They start life as caterpillars and change in a chrysalis.', 'Monarchs fly 4,800 km during migration.'] }),
  A('bugs', 'Bee', '🐝', { de: 'Biene', es: 'Abeja', habitat: 'Hives, gardens and orchards', region: 'Worldwide', diet: 'Nectar and pollen', lifespan: '5 weeks – 5 years', size: 'About 1.5 cm', soundStyle: 'chirp', facts: ['Bees dance to tell friends where flowers are.', 'One bee makes only 1/12 of a teaspoon of honey in its life.', 'Bees have five eyes.'] }),
  A('bugs', 'Ladybug', '🐞', { de: 'Marienkäfer', es: 'Mariquita', habitat: 'Gardens and fields', region: 'Worldwide', diet: 'Aphids — garden pests', lifespan: 'About 1 year', size: 'About 1 cm', soundStyle: 'chirp', facts: ['Ladybugs eat up to 5,000 aphids in one year.', 'Their spots fade as they get older.', 'When scared, ladybugs play dead.'] }),
];

/* draft/hidden demos to exercise the filters */
const EXTRA = [
  { cat: 'safari', name: 'Meerkat', emoji: '🦫', status: 'draft', de: 'Erdmännchen', es: 'Suricata' },
  { cat: 'ocean', name: 'Seahorse', emoji: '🐠', status: 'hidden', de: 'Seepferdchen', es: 'Caballito de mar' },
];

const LANG_PITCH = { en: 440, de: 392, es: 494, fr: 466 };
const SOUND_PITCH = { moo: 160, growl: 95, whinny: 320, roar: 75, hum: 110, bark: 300, meow: 500, chirp: 700, hiss: 200 };

async function main() {
  const existing = db.prepare(`SELECT COUNT(*) n FROM animals`).get().n;
  if (existing > 0) { console.log(`• Database already has ${existing} animals — skipping seed (use --fresh to rebuild)`); return; }

  /* branding: paw logo + splash */
  const pawSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <g fill="#3EC27F"><ellipse cx="120" cy="150" rx="52" ry="44"/>
  <ellipse cx="72" cy="92" rx="22" ry="30"/><ellipse cx="120" cy="72" rx="22" ry="30"/>
  <ellipse cx="168" cy="92" rx="22" ry="30"/><ellipse cx="205" cy="132" rx="19" ry="25"/>
  <ellipse cx="35" cy="132" rx="19" ry="25"/></g></svg>`;
  fs.writeFileSync(path.join(BRAND_DIR, 'paw-logo.svg'), pawSvg);
  const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 720 1280">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3EC27F"/><stop offset="1" stop-color="#1F8F5F"/></linearGradient></defs>
  <rect width="720" height="1280" fill="url(#bg)"/>
  <text x="360" y="560" font-size="200" text-anchor="middle">🐾</text>
  <text x="360" y="700" font-family="sans-serif" font-size="64" font-weight="bold" fill="#fff" text-anchor="middle">Animal Names</text>
  <text x="360" y="770" font-family="sans-serif" font-size="34" fill="#fff" opacity="0.85" text-anchor="middle">Generator</text>
  <text x="360" y="1120" font-size="64" text-anchor="middle" opacity="0.9">🦁 🐬 🦋</text></svg>`;
  fs.writeFileSync(path.join(BRAND_DIR, 'splash.svg'), splashSvg);
  db.prepare(`UPDATE appearance SET logo_path='/media/branding/paw-logo.svg', splash_path='/media/branding/splash.svg' WHERE id=1`).run();

  /* categories */
  const catIds = {};
  CATEGORIES.forEach((c, i) => {
    const info = db.prepare(`INSERT INTO categories (slug, name, description, translations, color, icon, sort_order, status)
      VALUES (?,?,?,?,?,?,?,?)`).run(c.slug, c.name, c.description, JSON.stringify({ de: { name: c.name }, es: { name: c.name } }), c.color, c.icon, i + 1, c.status);
    catIds[c.slug] = info.lastInsertRowid;
  });

  /* animals + media */
  const photoIdsByAnimal = {};
  let n = 0;
  for (const a of [...ANIMALS.map(x => ({ ...x, status: 'published' })), ...EXTRA]) {
    const slug = slugify(a.name);
    const catId = catIds[a.cat];
    const translations = {
      de: { name: a.de, description: `${a.de} ist ein Tier aus der Kategorie ${a.cat}.`, facts: a.facts?.slice(0, 2) || [] },
      es: { name: a.es, description: `El ${a.es.toLowerCase()} es un animal de la categoría ${a.cat}.`, facts: a.facts?.slice(0, 2) || [] },
    };
    const info = db.prepare(`INSERT INTO animals (category_id, slug, name, translations, description, facts, habitat, region, diet, lifespan, size, sort_order, status, featured, published_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      catId, slug, a.name, JSON.stringify(translations),
      a.facts?.[0] || `Meet the ${a.name.toLowerCase()}!`, JSON.stringify(a.facts || []),
      a.habitat || '', a.region || '', a.diet || '', a.lifespan || '', a.size || '',
      n + 1, a.status || 'published', ['Dog', 'Lion', 'Dolphin'].includes(a.name) ? 1 : 0,
      a.status === 'published' ? new Date().toISOString() : null);
    const animalId = info.lastInsertRowid;

    /* 3 photos each */
    const catDef = CATEGORIES.find(c => c.slug === a.cat);
    const ids = [];
    for (let i = 0; i < 3; i++) {
      const fn = `seed-${slug}-${i + 1}.svg`;
      fs.writeFileSync(path.join(PHOTOS_DIR, fn), svgPhoto(a.name, i, a.emoji, catDef.color, '#ffffff'));
      const p = db.prepare(`INSERT INTO photos (animal_id, filename, original_name, caption, is_cover, sort_order, size) VALUES (?,?,?,?,?,?,?)`)
        .run(animalId, fn, `${a.name.toLowerCase()}-${i + 1}.svg`, `${a.name} photo ${i + 1}`, i === 0 ? 1 : 0, i + 1, fs.statSync(path.join(PHOTOS_DIR, fn)).size);
      ids.push(p.lastInsertRowid);
    }
    photoIdsByAnimal[animalId] = ids;

    /* pronunciations (en, de, es) + one animal sound */
    for (const lang of ['en', 'de', 'es']) {
      const fn = `seed-${slug}-pron-${lang}.wav`;
      writeWav(path.join(AUDIO_DIR, fn), pronWav(lang, a.de || a.name));
      db.prepare(`INSERT INTO audio (animal_id, type, language, filename, original_name, duration_ms, size) VALUES (?,?,?,?,?,?,?)`)
        .run(animalId, 'pronunciation', lang, fn, `${slug}-${lang}.wav`, 900, fs.statSync(path.join(AUDIO_DIR, fn)).size);
    }
    const sfn = `seed-${slug}-sound.wav`;
    writeWav(path.join(AUDIO_DIR, sfn), soundWav(SOUND_PITCH[a.soundStyle] || 300, a.soundStyle === 'chirp' ? 'chirp' : a.soundStyle === 'hiss' ? 'hiss' : 'growl'));
    db.prepare(`INSERT INTO audio (animal_id, type, language, filename, original_name, duration_ms, size) VALUES (?,?,?,?,?,?,?)`)
      .run(animalId, 'sound', '', sfn, `${slug}-sound.wav`, 800, fs.statSync(path.join(AUDIO_DIR, sfn)).size);
    n++;
  }
  console.log(`✔ Seeded ${CATEGORIES.length} categories and ${n} animals (3 SVG photos + 3 pronunciations + 1 sound each)`);

  /* category cover = first photo of its first animal */
  for (const [slug, id] of Object.entries(catIds)) {
    const firstAnimal = db.prepare(`SELECT id FROM animals WHERE category_id=? ORDER BY sort_order LIMIT 1`).get(id);
    const cover = db.prepare(`SELECT id FROM photos WHERE animal_id=? AND is_cover=1`).get(firstAnimal.id);
    db.prepare(`UPDATE categories SET cover_photo_id=? WHERE id=?`).run(cover.id, id);
  }

  /* Animal of the Day: today + tomorrow (fixed), day after → auto */
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const lion = db.prepare(`SELECT id FROM animals WHERE slug='lion'`).get();
  const dolphin = db.prepare(`SELECT id FROM animals WHERE slug='dolphin'`).get();
  db.prepare(`INSERT INTO aotd_schedule (date, animal_id, note) VALUES (?,?,?)`).run(today, lion.id, 'Launch week — king of the savanna');
  db.prepare(`INSERT INTO aotd_schedule (date, animal_id, note) VALUES (?,?,?)`).run(tomorrow, dolphin.id, 'Ocean day');

  /* recommendations for the lion (manual) */
  const zebra = db.prepare(`SELECT id FROM animals WHERE slug='zebra'`).get();
  const giraffe = db.prepare(`SELECT id FROM animals WHERE slug='giraffe'`).get();
  db.prepare(`INSERT INTO recommendations (animal_id, recommended_id, sort_order) VALUES (?,?,?)`).run(lion.id, giraffe.id, 1);
  db.prepare(`INSERT INTO recommendations (animal_id, recommended_id, sort_order) VALUES (?,?,?)`).run(lion.id, zebra.id, 2);

  /* engagement demo data */
  const devices = ['demo-kid-1', 'demo-kid-2', 'demo-kid-3'];
  const published = db.prepare(`SELECT id FROM animals WHERE status='published'`).all();
  for (const d of devices) {
    published.slice(0, 5).forEach(a => db.prepare(`INSERT OR IGNORE INTO likes (animal_id, device_id) VALUES (?,?)`).run(a.id, d));
    published.slice(2, 4).forEach(a => db.prepare(`INSERT OR IGNORE INTO bookmarks (animal_id, device_id, folder) VALUES (?,?,?)`).run(a.id, d, 'favorites'));
  }
  db.prepare(`INSERT INTO saved_filters (device_id, name, filters) VALUES (?,?,?)`).run('demo-kid-1', 'Cute ocean friends', JSON.stringify({ category: 'ocean', sort: 'likes' }));
  db.prepare(`INSERT INTO saved_filters (device_id, name, filters) VALUES (?,?,?)`).run('demo-kid-1', 'Safari giants', JSON.stringify({ category: 'safari' }));
  db.prepare(`INSERT INTO shares (animal_id, device_id, channel) VALUES (?,?,?)`).run(lion.id, 'demo-kid-1', 'whatsapp-family');

  const dog = db.prepare(`SELECT id FROM animals WHERE slug='dog'`).get();
  db.prepare(`INSERT INTO comments (animal_id, device_id, author_name, body, status) VALUES (?,?,?,?,?)`).run(dog.id, 'demo-kid-2', 'Mia (7)', 'I love dogs so much!! 🐶', 'approved');
  db.prepare(`INSERT INTO comments (animal_id, device_id, author_name, body, status) VALUES (?,?,?,?,?)`).run(dog.id, 'demo-kid-3', 'Ben (6)', 'My dog is called Bello', 'pending');
  db.prepare(`INSERT INTO comments (animal_id, device_id, author_name, body, status) VALUES (?,?,?,?,?)`).run(lion.id, 'demo-kid-1', 'Ana (8)', 'Lions are the best', 'pending');
  db.prepare(`INSERT INTO reports (animal_id, device_id, reason, details) VALUES (?,?,?,?)`).run(lion.id, 'demo-kid-3', 'Wrong photo', 'This looks like a tiger picture, not a lion');

  /* analytics: 14 days of views + audio plays */
  const evIns = db.prepare(`INSERT INTO analytics_events (type, animal_id, device_id, language, created_at) VALUES (?,?,?,?,?)`);
  for (let i = 13; i >= 0; i--) {
    const date = new Date(Date.now() - i * 86400000);
    const views = 4 + Math.floor(Math.random() * 14) + (13 - i);
    for (let v = 0; v < views; v++) {
      const a = published[Math.floor(Math.random() * published.length)];
      const ts = new Date(date); ts.setHours(8 + Math.floor(Math.random() * 12), Math.floor(Math.random() * 60));
      evIns.run('view', a.id, devices[v % 3], ['en', 'de', 'es'][v % 3], ts.toISOString().slice(0, 19).replace('T', ' '));
    }
    for (let v = 0; v < Math.floor(views / 2); v++) {
      const a = published[Math.floor(Math.random() * published.length)];
      const ts = new Date(date); ts.setHours(8 + Math.floor(Math.random() * 12), Math.floor(Math.random() * 60));
      evIns.run('audio_play', a.id, devices[v % 3], 'en', ts.toISOString().slice(0, 19).replace('T', ' '));
    }
  }

  /* notifications */
  db.prepare(`INSERT INTO notifications (title, body, type, scheduled_at, status) VALUES (?,?,?,?,?)`)
    .run('Meet Leo the Lion!', 'Leo is the Animal of the Day — come say hello!', 'aotd', null, 'sent');
  db.prepare(`INSERT INTO notifications (title, body, type, scheduled_at, status) VALUES (?,?,?,?,?)`)
    .run('New Ocean friends', '3 new sea animals just moved in', 'new_content', new Date(Date.now() + 172800000).toISOString().slice(0, 19).replace('T', ' '), 'scheduled');

  console.log(`✔ Demo engagement data, 14 days of analytics, AOTD schedule and notifications created`);
  console.log(`✔ Seeding complete → ${dbFile}`);
}

main();
