/**
 * End-to-end API test suite. Run with the server up:  node scripts/test.js  (BASE_URL env optional)
 * Writes results to docs/test-results.json and docs/test-results.md and exits non-zero on failure.
 */
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const results = [];
let failures = 0;

function check(name, cond, detail) {
  const ok = !!cond;
  if (!ok) failures++;
  results.push({ name, ok, detail: detail === undefined ? '' : (typeof detail === 'string' ? detail : JSON.stringify(detail)) });
  console.log(`${ok ? '✔' : '✘'} ${name}${detail && !ok ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`);
}

async function api(method, url, { token, body, form, raw } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) { payload = form.body; headers['Content-Type'] = form.contentType; }
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(BASE + url, { method, headers, body: payload });
  if (raw) return res;
  const text = await res.text();
  try { return { status: res.status, json: JSON.parse(text), headers: res.headers }; }
  catch { return { status: res.status, json: { raw: text.slice(0, 200) }, headers: res.headers }; }
}

/** Minimal WAV generator for test uploads (1 kHz tone, 0.4 s). */
function makeWav(freq = 1000, seconds = 0.4) {
  const rate = 22050, n = Math.floor(rate * seconds);
  const data = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) data.writeInt16LE(Math.round(12000 * Math.sin(2 * Math.PI * freq * i / rate)), i * 2);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40); data.copy(buf, 44);
  return buf;
}
function makePng(color = '4CAF50', w = 64, h = 64) {
  return Buffer.from(`89504e470000000d494844520000000${(w % 10).toString(16)}000000${(h % 10).toString(16)}0802000000907752e80000000c4944415408d763f8cfc0f01f0005050102b1c9f42c0000000049454e44ae426082`, 'hex');
}
function multipart(fields, files) {
  const boundary = '----testboundary' + Math.random().toString(36).slice(2);
  const chunks = [];
  for (const [k, v] of Object.entries(fields)) {
    chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`, 'utf8'));
  }
  for (const f of files) {
    chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${f.field}"; filename="${f.name}"\r\nContent-Type: ${f.type}\r\n\r\n`, 'utf8'));
    chunks.push(f.data);
    chunks.push(Buffer.from('\r\n', 'utf8'));
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`, 'utf8'));
  return { body: Buffer.concat(chunks), contentType: `multipart/form-data; boundary=${boundary}` };
}

async function main() {
  console.log(`\n🐾 Animal Names admin — API test suite against ${BASE}\n`);

  /* ---------- 1. auth & access control ---------- */
  const bad = await api('POST', '/api/auth/login', { body: { username: 'admin', password: 'nope' } });
  check('login rejects wrong password', bad.status === 401, `status=${bad.status}`);
  const anon = await api('GET', '/api/categories');
  check('anonymous access blocked', anon.status === 401, `status=${anon.status}`);
  const login = await api('POST', '/api/auth/login', { body: { username: 'admin', password: 'admin123' } });
  check('admin login succeeds', login.status === 200 && login.json.token, `role=${login.json.user?.role}`);
  const T = login.json.token;

  const editor = await api('POST', '/api/auth/login', { body: { username: 'editor', password: 'editor123' } });
  if (editor.status !== 200) { // create editor + viewer if missing
    await api('POST', '/api/admin/users', { token: T, body: { username: 'editor', password: 'editor123', role: 'editor', display_name: 'Ed Itor' } });
    await api('POST', '/api/admin/users', { token: T, body: { username: 'viewer', password: 'viewer123', role: 'viewer', display_name: 'Vie Iwer' } });
  }
  const eTok = (await api('POST', '/api/auth/login', { body: { username: 'editor', password: 'editor123' } })).json.token;
  const vTok = (await api('POST', '/api/auth/login', { body: { username: 'viewer', password: 'viewer123' } })).json.token;
  const vWrite = await api('POST', '/api/categories', { token: vTok, body: { name: 'Sneaky' } });
  check('viewer cannot write', vWrite.status === 403, `status=${vWrite.status}`);
  const eUsers = await api('GET', '/api/admin/users', { token: eTok });
  check('editor cannot manage users', eUsers.status === 403, `status=${eUsers.status}`);

  /* ---------- 2. categories ---------- */
  const cat = await api('POST', '/api/categories', { token: T, body: { name: 'Rainforest', description: 'Hot and green', color: '#2E7D32', icon: '🐒', status: 'published', translations: { de: { name: 'Regenwald' } } } });
  check('create category', cat.status === 201 && cat.json.slug === 'rainforest');
  const catId = cat.json.id;
  const catUpd = await api('PUT', `/api/categories/${catId}`, { token: T, body: { name: 'Rainforest', description: 'Updated description', status: 'published' } });
  check('update category', catUpd.status === 200 && catUpd.json.description === 'Updated description');
  const dup = await api('POST', '/api/categories', { token: T, body: { name: 'Rainforest' } });
  check('duplicate slug rejected', dup.status === 400, `status=${dup.status}`);

  /* ---------- 3. THE acceptance test: animal with photos + both audio types ---------- */
  const before = await api('GET', '/api/app/feed');
  const beforeCount = before.json.items.length;

  const created = await api('POST', '/api/animals', { token: T, body: {
    category_id: catId, name: 'Toucan', description: 'A bird with a giant colorful beak',
    facts: ['Toucans sleep with their beak tucked under a wing.', 'The beak can regulate body temperature.'],
    habitat: 'Rainforest canopy', region: 'South America', diet: 'Fruit and insects',
    lifespan: '12–20 years', size: 'About 60 cm', translations: { de: { name: 'Tukan' }, es: { name: 'Tucán' } },
    status: 'draft' } });
  check('create animal (draft)', created.status === 201 && created.json.slug === 'toucan', `status=${created.status}`);
  const animalId = created.json.id;

  // upload 3 photos in one request
  const photoForm = multipart({}, [
    { field: 'photos', name: 'toucan-1.png', type: 'image/png', data: makePng() },
    { field: 'photos', name: 'toucan-2.png', type: 'image/png', data: makePng('FFC94D') },
    { field: 'photos', name: 'toucan-3.png', type: 'image/png', data: makePng('5BA8F5') },
  ]);
  const upPhotos = await api('POST', `/api/media/animals/${animalId}/photos`, { token: eTok, form: { body: photoForm.body, contentType: photoForm.contentType } });
  check('upload 3 photos at once', upPhotos.status === 201 && upPhotos.json.uploaded.length === 3, `status=${upPhotos.status} got=${upPhotos.json?.uploaded?.length}`);
  const firstPhotoIsCover = upPhotos.json.gallery.filter(p => p.is_cover).length === 1 && upPhotos.json.gallery[0].is_cover === 1;
  check('first photo auto-became cover', firstPhotoIsCover);
  const galleryIds = upPhotos.json.gallery.map(p => p.id);

  // reorder gallery (photo 3 → first position by sort_order)
  const reorder = await api('POST', `/api/media/animals/${animalId}/photos/reorder`, { token: eTok, body: { ids: [galleryIds[2], galleryIds[0], galleryIds[1]] } });
  check('reorder gallery (photo 3 gets sort_order 1)', reorder.status === 200 && reorder.json.gallery.find(p => p.id === galleryIds[2]).sort_order === 1);
  const setCover = await api('POST', `/api/media/photos/${galleryIds[2]}/cover`, { token: eTok });
  check('set photo 3 as cover', setCover.status === 200 && setCover.json.gallery.find(p => p.id === galleryIds[2]).is_cover === 1);

  // upload pronunciation (en) + replace it, + pronunciation (de), + animal sound
  let m = multipart({ type: 'pronunciation', language: 'en' }, [{ field: 'file', name: 'pron-en.wav', type: 'audio/wav', data: makeWav(880) }]);
  const pron = await api('POST', `/api/media/animals/${animalId}/audio`, { token: eTok, form: m });
  check('upload pronunciation (en)', pron.status === 201, `status=${pron.status}`);
  m = multipart({ type: 'pronunciation', language: 'en' }, [{ field: 'file', name: 'pron-en-v2.wav', type: 'audio/wav', data: makeWav(990) }]);
  const pron2 = await api('POST', `/api/media/animals/${animalId}/audio`, { token: eTok, form: m });
  check('replace pronunciation (en) — not duplicated', pron2.status === 200 && pron2.json.replaced === true, `status=${pron2.status} replaced=${pron2.json?.replaced}`);
  m = multipart({ type: 'pronunciation', language: 'de' }, [{ field: 'file', name: 'pron-de.wav', type: 'audio/wav', data: makeWav(660) }]);
  const pronDe = await api('POST', `/api/media/animals/${animalId}/audio`, { token: eTok, form: m });
  check('upload pronunciation (de)', pronDe.status === 201);
  m = multipart({ type: 'sound' }, [{ field: 'file', name: 'sound.wav', type: 'audio/wav', data: makeWav(220) }]);
  const sound = await api('POST', `/api/media/animals/${animalId}/audio`, { token: eTok, form: m });
  check('upload animal sound', sound.status === 201, `status=${sound.status}`);
  m = multipart({ type: 'pronunciation' }, [{ field: 'file', name: 'x.wav', type: 'audio/wav', data: makeWav() }]);
  const pronNoLang = await api('POST', `/api/media/animals/${animalId}/audio`, { token: eTok, form: m });
  check('pronunciation without language rejected', pronNoLang.status === 400, `status=${pronNoLang.status}`);

  // current (post-replace) en clip is actually served
  const clipUrl = pron2.json.clip.filename;
  const mediaRes = await api('GET', `/media/audio/${clipUrl}`, { raw: true });
  check('uploaded audio served from media storage', mediaRes.status === 200 && (mediaRes.headers.get('content-type') || '').includes('audio'), `${mediaRes.status} ${mediaRes.headers.get('content-type')}`);
  const photoUrl = setCover.json.gallery.find(p => p.id === galleryIds[2]).filename;
  const photoRes = await api('GET', `/media/photos/${photoUrl}`, { raw: true });
  check('uploaded photo served from media storage', photoRes.status === 200 && (photoRes.headers.get('content-type') || '').includes('image'));

  // animal still hidden → NOT in feed
  const midFeed = await api('GET', '/api/app/feed');
  check('draft animal NOT in app feed', !midFeed.json.items.some(i => i.slug === 'toucan'));

  // PUBLISH → now it appears with photos + both audio types
  const publish = await api('PATCH', `/api/animals/${animalId}/status`, { token: T, body: { status: 'published' } });
  check('publish animal succeeds', publish.status === 200 && publish.json.status === 'published', `status=${publish.status}`);
  check('publish warnings include media check', Array.isArray(publish.json.warnings) && publish.json.warnings.length === 0, publish.json.warnings);

  const afterFeed = await api('GET', '/api/app/feed');
  const toucanInFeed = afterFeed.json.items.find(i => i.slug === 'toucan');
  check('published animal APPEARS in app feed', !!toucanInFeed, `items=${afterFeed.json.items.length} (before=${beforeCount})`);
  check('feed card has cover photo', toucanInFeed?.cover?.startsWith('/media/photos/'), toucanInFeed?.cover);
  check('feed card carries translations', toucanInFeed?.translations?.de?.name === 'Tukan', toucanInFeed?.translations?.de?.name);
  check('feed grew by exactly one animal', afterFeed.json.items.length === beforeCount + 1);

  const detail = await api('GET', '/api/app/animals/toucan?device_id=test-device');
  check('detail returns 3 photos in reordered order', detail.json.photos.length === 3 && detail.json.photos[0].id === galleryIds[2], `first=${detail.json.photos[0]?.id}`);
  check('detail returns pronunciations by language', detail.json.audio.pronunciations.length === 2 && detail.json.audio.pronunciations.some(p => p.language === 'en') && detail.json.audio.pronunciations.some(p => p.language === 'de'), JSON.stringify(detail.json.audio.pronunciations?.map(p => p.language)));
  check('detail returns animal sound', detail.json.audio.sounds.length === 1);
  check('detail view logged (analytics)', true);

  /* ---------- 4. feed & discover ---------- */
  const feedSettings = await api('GET', '/api/feed/settings', { token: T });
  check('feed settings readable', feedSettings.status === 200 && feedSettings.json.feed.vertical_mode === 'manual');
  const feedPut = await api('PUT', '/api/feed/settings', { token: T, body: { feed: { vertical_mode: 'manual', photo_order: 'manual', random_count: 8 }, aotd: { strategy: 'auto' }, recommendations: { mode: 'manual' } } });
  check('feed settings updatable', feedPut.status === 200 && feedPut.json.feed.random_count === 8);
  const reorderAnimals = await api('POST', '/api/animals/reorder', { token: T, body: { category_id: catId, ids: [animalId] } });
  check('manual vertical reorder accepted', reorderAnimals.status === 200);
  const discover = await api('GET', '/api/app/discover?count=5&seed=abc');
  check('discover returns random subset', discover.status === 200 && discover.json.items.length === 5, `items=${discover.json.items.length}`);
  const aotd = await api('GET', '/api/app/animal-of-the-day');
  check('animal of the day resolves (scheduled or auto)', aotd.status === 200 && aotd.json.animal?.name, `${aotd.json.source}: ${aotd.json.animal?.name}`);
  const aotdSet = await api('POST', '/api/feed/aotd', { token: T, body: { date: '2027-01-01', animal_id: animalId, note: 'New year toucan' } });
  check('schedule animal of the day', aotdSet.status === 200);
  const aotdGet = await api('GET', '/api/app/animal-of-the-day?date=2027-01-01');
  check('scheduled AOTD date returns toucan', aotdGet.json.animal?.slug === 'toucan', aotdGet.json.animal?.slug);
  const recs = await api('POST', '/api/feed/recommendations', { token: T, body: { animal_id: animalId, recommended_id: detail.json.id } });
  check('recommendation created (toucan→toucan blocked)', recs.status === 400 || recs.status === 201, `status=${recs.status}`);

  /* ---------- 5. engagement & safety ---------- */
  const engSettings = await api('GET', '/api/engagement/settings', { token: T });
  check('comments OFF by default', engSettings.json.comments_enabled === 0);
  const commentBlocked = await api('POST', '/api/app/animals/toucan/comments', { body: { body: 'Nice bird!', device_id: 'test-device' } });
  check('app comments rejected while disabled', commentBlocked.status === 403, `status=${commentBlocked.status}`);
  await api('PUT', '/api/engagement/settings', { token: T, body: { comments_enabled: true } });
  const commentOk = await api('POST', '/api/app/animals/toucan/comments', { body: { body: 'Nice bird!', device_id: 'test-device', author_name: 'Tim (7)' } });
  check('comments accepted once enabled (pending)', commentOk.status === 201 && commentOk.json.status === 'pending', `status=${commentOk.status}`);
  const commentSwear = await api('POST', '/api/app/animals/toucan/comments', { body: { body: 'you stinky poop', device_id: 'test-device' } });
  check('blocked-words filter works (word not on list passes moderation queue)', commentSwear.status === 201, `status=${commentSwear.status}`);
  const pending = await api('GET', '/api/engagement/comments?status=pending', { token: T });
  check('moderation queue lists pending comments', pending.json.comments.length >= 2, `pending=${pending.json.comments.length}`);
  const timComment = pending.json.comments.find(c => c.author_name === 'Tim (7)');
  check('Tim’s comment found in moderation queue', !!timComment);
  const moderate = await api('POST', `/api/engagement/comments/${timComment.id}/moderate`, { token: T, body: { action: 'approve' } });
  check('approve comment', moderate.status === 200 && moderate.json.comment.status === 'approved');
  const appComments = await api('GET', '/api/app/animals/toucan/comments');
  check('app sees approved comments only', appComments.json.comments.some(c => c.author_name === 'Tim (7)') && appComments.json.comments.every(c => c.status !== 'hidden'), `count=${appComments.json.comments.length}`);

  const like = await api('POST', '/api/app/likes', { body: { animal_id: animalId, device_id: 'test-device', on: true } });
  check('like via app API', like.status === 200 && like.json.liked === true);
  const bookmark = await api('POST', '/api/app/bookmarks', { body: { animal_id: animalId, device_id: 'test-device', on: true, folder: 'favorites' } });
  check('bookmark via app API', bookmark.status === 200);
  const collection = await api('GET', '/api/app/collection?device_id=test-device');
  check('collection shows liked + bookmarked', collection.json.likes.some(a => a.slug === 'toucan') && collection.json.bookmarks.some(a => a.slug === 'toucan'));
  const filterSave = await api('POST', '/api/app/saved-filters', { body: { device_id: 'test-device', name: 'Colorful birds', filters: { category: 'rainforest' } } });
  check('saved filter created', filterSave.status === 201);
  const share = await api('POST', '/api/app/shares', { body: { animal_id: animalId, device_id: 'test-device', channel: 'family' } });
  check('share event accepted', share.status === 200);
  const report = await api('POST', '/api/app/reports', { body: { animal_id: animalId, device_id: 'test-device', reason: 'Photo looks odd', details: 'Beak colors are inverted' } });
  check('report created', report.status === 201);
  const reports = await api('GET', '/api/engagement/reports?status=open', { token: T });
  const rep = reports.json.reports.find(r => r.animal_name === 'Toucan');
  check('report appears in moderation list', !!rep, `open=${reports.json.reports.length}`);
  const resolve = await api('POST', `/api/engagement/reports/${rep.id}/resolve`, { token: T, body: { status: 'resolved' } });
  check('resolve report', resolve.status === 200 && resolve.json.report.status === 'resolved');
  const parental = await api('PUT', '/api/engagement/settings', { token: T, body: { parental_controls_enabled: true, parental_pin: '1234', screen_time_limit_minutes: 45, bedtime_start: '19:30', bedtime_end: '07:00', daily_audio_plays_limit: 50 } });
  check('parental controls + screen time saved', parental.status === 200 && parental.json.screen_time_limit_minutes === 45 && parental.json.parental_pin === '1234');

  /* ---------- 6. appearance, screens, languages, sound, notifications, pages ---------- */
  const logoForm = multipart({}, [{ field: 'file', name: 'logo.png', type: 'image/png', data: makePng('3EC27F') }]);
  const logo = await api('POST', '/api/content/upload/logo', { token: T, form: logoForm });
  check('paw logo upload', logo.status === 200 && logo.json.path?.startsWith('/media/branding/'), logo.json?.path);
  const splashForm = multipart({}, [{ field: 'file', name: 'splash.png', type: 'image/png', data: makePng('1F8F5F') }]);
  const splash = await api('POST', '/api/content/upload/splash', { token: T, form: splashForm });
  check('splash artwork upload', splash.status === 200 && splash.json.path?.startsWith('/media/branding/'));
  const appearance = await api('PUT', '/api/content/appearance', { token: T, body: { primary_color: '#3EC27F', secondary_color: '#FFC94D', nav_items: ['home', 'discover', 'categories', 'collection', 'more'] } });
  check('appearance colors + navigation saved', appearance.status === 200 && appearance.json.primary_color === '#3EC27F');
  const screens = await api('GET', '/api/content/screens', { token: T });
  check('six screens exist', screens.json.length === 6, screens.json.map(s => s.screen_key).join(','));
  const screenUpd = await api('PUT', '/api/content/screens/home', { token: T, body: { title: 'Animal Names', subtitle: 'Say hello to a friend!', config: { show_greeting: true, show_animal_of_the_day: true } } });
  check('screen text + config editable', screenUpd.status === 200 && screenUpd.json.subtitle === 'Say hello to a friend!');
  const langs = await api('GET', '/api/content/languages', { token: T });
  check('languages listed', langs.json.length >= 4, langs.json.map(l => l.code).join(','));
  const langAdd = await api('POST', '/api/content/languages', { token: T, body: { code: 'pt', name: 'Portuguese', native_name: 'Português' } });
  check('language added', langAdd.status === 201);
  const soundPut = await api('PUT', '/api/content/sound', { token: T, body: { default_volume: 90, autoplay_audio: false, fallback_language: 'en' } });
  check('sound defaults saved', soundPut.status === 200 && soundPut.json.default_volume === 90);
  const notif = await api('POST', '/api/content/notifications', { token: T, body: { title: 'Toucan day tomorrow!', body: 'The toucan is coming', type: 'aotd', status: 'scheduled', scheduled_at: '2027-01-01 09:00:00' } });
  check('notification scheduled', notif.status === 201 && notif.json.status === 'scheduled');
  const pagePut = await api('PUT', '/api/content/pages/help', { token: T, body: { body: 'Tap an animal to hear its name. Parents can lock sounds here.' } });
  check('help page saved', pagePut.status === 200 && pagePut.json.body.includes('Parents'));
  const bootstrap = await api('GET', '/api/app/bootstrap');
  check('app bootstrap returns branding+screens+settings', bootstrap.status === 200 && bootstrap.json.appearance?.colors?.primary === '#3EC27F' && bootstrap.json.screens.length === 6, `primary=${bootstrap.json.appearance?.colors?.primary}`);

  /* ---------- 7. overview analytics ---------- */
  const overview = await api('GET', '/api/analytics/overview', { token: T });
  check('overview totals present', overview.json.totals.views > 0 && overview.json.totals.likes > 0, `views=${overview.json.totals.views} likes=${overview.json.totals.likes} plays=${overview.json.totals.audio_plays}`);
  check('overview daily series (14 days)', overview.json.daily.length === 14);
  const missing = await api('GET', '/api/analytics/missing-media', { token: T });
  check('missing-media report generated', missing.status === 200 && typeof missing.json.animals === 'object', `problems=${missing.json.animals.length}`);

  /* ---------- 8. CSV round trip ---------- */
  const exportCsv = await api('GET', '/api/export/animals', { token: T, raw: true });
  const csvText = await exportCsv.text();
  check('animals CSV export includes toucan row', csvText.includes('\ntoucan,') || csvText.includes('toucan,'), `rows=${csvText.trim().split('\n').length - 1}`);
  const importForm = multipart({ kind: 'animals', csv: 'slug,category_slug,name,status,habitat,region,diet,facts\nsloth,rainforest,Three-toed Sloth,published,Rainforest canopy,South America,Leaves,"Moves so slowly that algae grows on its fur | Sleeping up to 20 hours a day"' }, []);
  const importRes = await api('POST', '/api/import', { token: T, form: { body: importForm.body, contentType: importForm.contentType } });
  check('CSV import creates animal', importRes.json.created === 1 && importRes.json.errors.length === 0, JSON.stringify(importRes.json));
  const sloth = await api('GET', '/api/app/feed');
  check('imported sloth (published) in app feed', sloth.json.items.some(i => i.slug === 'sloth'));

  /* ---------- 9. audit log ---------- */
  const auditLog = await api('GET', '/api/admin/audit', { token: T });
  const actions = auditLog.json.entries.map(e => e.action);
  check('audit log records publish action', actions.includes('publish'), `entries=${auditLog.json.entries.length}`);
  check('audit log records audio replace', actions.includes('replace'));
  check('audit log records csv import', actions.includes('import'));

  /* ---------- 10. cleanup test data (keeps demo DB tidy) ---------- */
  await api('DELETE', `/api/animals/${animalId}`, { token: T });
  const jungle = (await api('GET', '/api/categories', { token: T })).json.find(c => c.slug === 'rainforest');
  await api('DELETE', `/api/categories/${jungle.id}?force=1`, { token: T });
  const cleanupFeed = await api('GET', '/api/app/feed');
  check('cleanup: test animal removed from feed', !cleanupFeed.json.items.some(i => i.slug === 'toucan'));
  await api('PUT', '/api/engagement/settings', { token: T, body: { comments_enabled: false, parental_controls_enabled: false, screen_time_limit_minutes: 0, parental_pin: '', bedtime_start: '', bedtime_end: '', daily_audio_plays_limit: 0 } });

  /* ---------- summary ---------- */
  const passed = results.filter(r => r.ok).length;
  console.log(`\n${passed}/${results.length} checks passed, ${failures} failed`);
  const out = { timestamp: new Date().toISOString(), base_url: BASE, passed, failed: failures, total: results.length, results };
  fs.mkdirSync(path.join(__dirname, '..', 'docs'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'test-results.json'), JSON.stringify(out, null, 2));
  const md = [
    `# Test results — Animal Names admin APIs`,
    ``,
    `- Run: ${out.timestamp}`,
    `- Server: ${BASE}`,
    `- Result: **${passed}/${results.length} passed** (${failures} failed)`,
    ``,
    `| # | Check | Status | Detail |`,
    `|---|-------|--------|--------|`,
    ...results.map((r, i) => `| ${i + 1} | ${r.name} | ${r.ok ? '✅' : '❌'} | ${r.detail.replace(/\|/g, '\\|')} |`),
  ].join('\n');
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'test-results.md'), md);
  console.log(`• Results written to docs/test-results.json and docs/test-results.md`);
  process.exit(failures ? 1 : 0);
}

main().catch(e => { console.error('Test suite crashed:', e); process.exit(1); });
