/** Multer uploaders — media storage on disk (default: <project>/uploads, override with MEDIA_ROOT). */
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const MEDIA_ROOT = process.env.MEDIA_ROOT || path.join(ROOT, 'uploads');
const DIRS = {
  photos: path.join(MEDIA_ROOT, 'photos'),
  audio: path.join(MEDIA_ROOT, 'audio'),
  branding: path.join(MEDIA_ROOT, 'branding'),
};
for (const d of Object.values(DIRS)) fs.mkdirSync(d, { recursive: true });

function makeUploader(kind, { images = false, audio = false, maxMB = 12 } = {}) {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, DIRS[kind]),
    filename: (req, file, cb) => {
      const ext = (path.extname(file.originalname || '') || '').toLowerCase().slice(0, 8) || (images ? '.bin' : '.bin');
      cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`);
    },
  });
  const fileFilter = (req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    if (images && mime.startsWith('image/')) return cb(null, true);
    if (audio && mime.startsWith('audio/')) return cb(null, true);
    // accept by extension too (some clients send octet-stream)
    const ext = (path.extname(file.originalname || '')).toLowerCase();
    if (images && ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.avif'].includes(ext)) return cb(null, true);
    if (audio && ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.oga', '.opus', '.webm'].includes(ext)) return cb(null, true);
    cb(new Error(`Unsupported file type: ${mime || ext}. Expected ${images ? 'an image' : 'audio'}.`));
  };
  return multer({ storage, fileFilter, limits: { fileSize: maxMB * 1024 * 1024 } });
}

const uploadPhotos = makeUploader('photos', { images: true, maxMB: 12 });
const uploadAudio = makeUploader('audio', { audio: true, maxMB: 15 });
const uploadBranding = makeUploader('branding', { images: true, maxMB: 6 });
/** Memory storage — for CSV/text imports we only need the buffer, never a file on disk. */
const uploadMemory = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

/** Guess WAV duration without deps ( PCM header ); fallback 0. */
function wavDurationMs(file) {
  try {
    const buf = fs.readFileSync(file);
    if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF') return 0;
    const byteRate = buf.readUInt32LE(28);
    const dataIdx = buf.indexOf('data', 12, 'ascii');
    if (!byteRate || dataIdx < 0) return 0;
    const dataSize = buf.readUInt32LE(dataIdx + 4);
    return Math.round((dataSize / byteRate) * 1000);
  } catch { return 0; }
}

module.exports = { uploadPhotos, uploadAudio, uploadBranding, uploadMemory, DIRS, MEDIA_ROOT, wavDurationMs };
