# 🐾 Animal Names Generator — Admin Dashboard, APIs & Media Storage

Complete back-office for the **Animal Names Generator** kids' mobile app:
a responsive web admin dashboard, a SQLite database, media storage on disk and
REST APIs for both the admin UI and the six screens of the mobile app.
Admins manage categories, animals, photos, audio, feed order, engagement,
safety, branding and settings — **no code needed**.

```
┌────────────────────────────┐        ┌──────────────────────────────┐
│  Admin dashboard (single   │  HTTP  │  Node.js + Express server    │
│  self-contained HTML file) │ ─────► │  ├─ /api/*   admin JSON APIs │
│  public/index.html         │        │  ├─ /api/app/* mobile APIs   │
└────────────────────────────┘        │  ├─ /media/* uploaded files  │
                                      │  └─ SQLite (node:sqlite)     │
┌────────────────────────────┐        │      data/animal_admin.db    │
│  Mobile app (Flutter/RN/…) │ ─────► │  uploads/ photos·audio·brand │
└────────────────────────────┘        └──────────────────────────────┘
```

## Requirements

- **Node.js ≥ 22.5** (uses the built-in `node:sqlite` — no native compile, no DB server)
- npm (installs `express` + `multer` only)

## Setup

```bash
cd animal-admin
npm install          # installs express + multer
npm run seed         # optional: demo content (6 categories, 21 animals,
                     #   63 photos, 84 audio clips, engagement + analytics data)
npm start            # → http://localhost:3000
```

Open **http://localhost:3000** and sign in:

| Username | Password  | Role  |
|----------|-----------|-------|
| `admin`  | `admin123`| admin (full access — **change it** under *Users & Roles → My password*) |

`npm test` also creates `editor` / `viewer` accounts (passwords `editor123` / `viewer123`) for role testing.

Environment variables (all optional):

| Var | Default | Purpose |
|-----|---------|---------|
| `PORT` | `3000` | HTTP port |
| `DATABASE_URL` | `file:<project>/data/animal_admin.db` | SQLite location (`file:` prefix) |
| `ADMIN_PASSWORD` | `admin123` | First-run admin password |

Reset everything (database + media) and reseed: `npm run reset` → then `npm run seed`.

## Test results

```bash
npm start &        # server must be running
npm test           # 77 API checks → docs/test-results.json + docs/test-results.md
```

**Latest run: 77/77 passed** — see [docs/test-results.md](docs/test-results.md).
The suite covers the full acceptance flow: *create an animal → upload 3 photos
(gallery reorder + cover) → upload pronunciation (en) → **replace** it → add
pronunciation (de) + animal sound → verify the draft is NOT in the app feed →
publish → verify it IS in the app feed with cover, translations, 3 photos,
pronunciations by language and the animal sound*, plus roles/permissions,
moderation, parental settings, CSV round-trip, AOTD scheduling, recommendations,
branding, screens, notifications, analytics and audit logging.

UI screenshots: [docs/screenshots/](docs/screenshots) — dashboard, animals table,
animal editor (photos + audio), and the live in-app phone preview (home feed +
detail screen), including a 375 px mobile-layout check.

## What each screen of the admin does

| Admin screen | Manages | App effect |
|---|---|---|
| **Dashboard** | Views, likes, saves, audio plays, shares, 14-day trend, top lists, **missing-media report** | — |
| **Categories** | CRUD, reorder, publish/hide, covers, colors, icons, translations, CSV import/export | `/api/app/categories` |
| **Animals** | CRUD, vertical feed order (↑↓), publish/hide, featured ⭐, facts, habitat, region, diet, lifespan, size, translations, CSV import/export | `/api/app/feed`, `/api/app/animals/:slug` |
| **Media library** | All photos + audio, storage usage, per-animal quick links | `/media/*` |
| **Animal editor → Photos & Audio** | Multi-photo upload, cover selection, gallery reorder, pronunciation upload/**replace** per language, animal sound upload/replace | detail screen gallery + audio |
| **Feed & Discover** | Vertical mode (manual/random/newest), random count, photo order, discover layout, effective-feed preview, **Animal of the Day** schedule + auto strategy, **recommendations** (manual pairs / auto) | `/api/app/feed`, `/api/app/discover`, `/api/app/animal-of-the-day`, `/api/app/animals/:slug/recommendations` |
| **Engagement & Safety** | Feature toggles (**comments OFF by default**), blocked words, moderation queue (approve/hide/reject/delete), reports (resolve/dismiss), likes/bookmarks/saved-filters/shares views, parental PIN, screen-time limit, bedtime window, daily audio limit | `/api/app/likes|bookmarks|comments|reports|saved-filters|shares`, bootstrap flags |
| **Appearance & Branding** | Paw logo + splash artwork upload/replace, 5 brand colors (live preview), font, dark-mode flag, bottom-nav items & order | `/api/app/bootstrap` |
| **App Screens** | Title/subtitle/enabled + layout options for the **six screens** (Home, Discover, Categories, Detail, My Animals, More) with per-screen phone preview | `bootstrap.screens` |
| **Languages & Sound** | Add/enable languages, default language, pronunciation/animal-sound toggles, autoplay, volume, fallback language | `bootstrap.languages`, `bootstrap.sound` |
| **Notifications** | Draft/schedule/cancel/send-status messages | `notifications` table (see integration notes) |
| **Help & Privacy** | Edit the help & privacy pages shown in-app | `bootstrap.pages` |
| **Users & Roles** | Admin/editor/viewer accounts, role matrix, password reset, deactivation (revokes sessions), personal password change | — |
| **Audit log** | Every write action (who/what/when/details), search + CSV export | — |

Every button in the dashboard calls a real API — nothing is mocked.

## API map

Admin (Bearer token from `POST /api/auth/login`):
`/api/auth` · `/api/categories` · `/api/animals` · `/api/media` (photos, audio, library) ·
`/api/feed` (settings, preview, AOTD, recommendations) · `/api/engagement` (settings, comments,
reports, likes, bookmarks, saved-filters, shares, summary) · `/api/content` (appearance, screens,
languages, sound, notifications, pages) · `/api/analytics` (overview, missing-media) ·
`/api/admin` (users, roles, audit) · `/api/import` + `/api/export` (CSV).

Mobile app (no auth — see integration notes):
`GET /api/app/bootstrap` · `GET /api/app/feed` · `GET /api/app/discover` ·
`GET /api/app/categories` · `GET /api/app/animals/:slug` (+ `/recommendations`) ·
`GET /api/app/animal-of-the-day?date=` · `POST /api/app/events` (view/audio_play/share/search) ·
`POST /api/app/likes|bookmarks|shares|reports|saved-filters` · `GET /api/app/collection?device_id=` ·
`GET|POST /api/app/animals/:slug/comments` (403 while disabled — the default).

## Project layout

```
animal-admin/
├── server.js            # Express wiring, static /media + dashboard
├── src/
│   ├── db.js            # schema (26 tables) on node:sqlite
│   ├── helpers.js       # auth, roles/permissions, audit, validation
│   ├── defaults.js      # first-run admin, languages, six screens, pages
│   ├── auth.js categories.js animals.js media.js feed.js
│   ├── engagement.js appearance.js analytics.js admin.js csv.js
│   ├── upload.js        # multer storage (photos/audio/branding)
│   └── app.js           # public mobile-app APIs
├── public/index.html    # the whole dashboard (single self-contained file, no build step)
├── scripts/seed.js      # demo data + generated SVG photos & WAV audio
├── scripts/test.js      # 77-check API test suite
├── data/animal_admin.db # SQLite database (seeded demo content)
├── uploads/             # media storage: photos/ audio/ branding/
└── docs/                # test-results.md/.json + UI screenshots
```

## CSV formats

*Export* first to get exact headers (`⬇ Export CSV` buttons or `GET /api/export/animals|categories|audit`).
*Import* (⚠ Upload/Import CSV) upserts by `slug`: animals require `name` + `category_slug`;
`facts` are separated by `|`; pass translations as JSON in `translations_json`.
`photo_files`/`audio_files` columns in the animals export are informational — upload real media through the UI/API.

## ⚠️ Remaining mobile integration work (flagged)

The backend and APIs are done and tested; the mobile app team still needs to:

1. **Build the app screens against `/api/app/*`** — the endpoints are stable and
   documented; `/api/app/bootstrap` returns everything the app needs at launch
   (branding, navigation, six-screen texts/layout, languages, feed/sound/engagement flags, pages).
2. **Device identity** — app APIs are device-scoped by a client-generated
   `device_id`. For production, add signed device tokens or app attestation on
   those routes (server trusts `device_id` as-is today).
3. **Push delivery** — notifications are stored/scheduled in the DB
   (`/api/content/notifications`); a worker should pick up `status='scheduled'`
   rows and deliver via FCM/APNs, then mark them `sent`.
4. **Offline & caching** — decide caching for `/media/*` (current cache header: 1 h);
   media URLs are stable but replaced audio changes filenames.
5. **Screen-time & bedtime enforcement** — the server stores limits and returns
   them in `bootstrap.engagement`; enforcement happens client-side (kid devices
   are offline-first). The parental PIN is stored hashed-in-DB as plain text for
   simplicity — move it server-side verification before enabling parental purchases.
6. **Live-data hooks** — comments/reports/likes arrive via app APIs and appear in
   the dashboard in real time (badges refresh every 30 s); consider a WebSocket
   channel if the moderation team needs instant push.
7. **Media pipeline** — server stores originals as-is (no resizing/transcoding);
   add an image variant pipeline (thumbnails, audio compression) if devices need
   smaller payloads.
8. **Comments default OFF** — as required; enable via Engagement & Safety and
   staff the moderation queue before launch.

## Security notes

- Passwords hashed with scrypt + per-user salt; sessions are random 256-bit
  tokens with 7-day expiry, revoked on password change/deactivation.
- Role matrix enforced server-side per route (viewer = read-only, editor = no user management).
- Uploads restricted by MIME/extension and size (12 MB images, 15 MB audio).
- All mutating admin actions are written to the audit log with user, IP and details.
