import fs from 'node:fs/promises';
import path from 'node:path';
import 'dotenv/config';

const apiKey = process.env.FREESOUND_API_KEY;
if (!apiKey) throw new Error('Set FREESOUND_API_KEY before importing sounds.');
const output = path.resolve(process.env.AUDIO_OUTPUT_DIR || '../frontend/assets/audio');
const animals = (process.env.ANIMALS || 'lion,tiger,dog,cat,elephant,cow,horse,sheep,pig,chicken').split(',').map((x) => x.trim()).filter(Boolean);
await fs.mkdir(output, { recursive: true });

for (const animal of animals) {
  const search = await fetch(`https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(`${animal} animal call`)}&filter=license:%22Creative%20Commons%200%22&fields=id,name,license,previews&token=${apiKey}`);
  if (!search.ok) throw new Error(`Freesound search failed for ${animal}: ${search.status}`);
  const result = await search.json();
  const sound = result.results?.[0];
  if (!sound?.previews?.['preview-hq-mp3']) { console.warn(`No CC0 MP3 found for ${animal}`); continue; }
  const audio = await fetch(sound.previews['preview-hq-mp3']);
  if (!audio.ok) throw new Error(`Download failed for ${animal}: ${audio.status}`);
  await fs.writeFile(path.join(output, `${animal}.mp3`), Buffer.from(await audio.arrayBuffer()));
  console.log(`Imported ${animal} from Freesound #${sound.id} (${sound.license})`);
}
