# Deployment layout

- `frontend/`: Expo mobile app. Build with EAS; it is not deployed as a Vercel website.
- Root Vite app: web frontend for Vercel (`npm install && npm run build`).
- `admin/`: existing admin dashboard. It currently has its own server and SQLite data model; migrate its CRUD routes to `backend/` before production so Neon is the single source of truth.
- `backend/`: Render-ready Express API and Neon schema.

## Backend

```bash
cd backend
npm install
set DATABASE_URL=your-neon-connection-string
npm run migrate
npm start
```

Render uses `backend/render.yaml`. Set `DATABASE_URL` in Render and set the deployed API URL in the mobile/web clients.

## Mobile

Copy `frontend/.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the Render API URL plus `/api/app`.
