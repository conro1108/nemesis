# Nemesis

Petty rivalry tracking app. Challenge friends to micro-competitions, log self-reported check-ins, trash talk with GIFs.

## Stack

- **Backend**: Go (Chi router), deployed on Render free tier
- **Frontend**: React + Vite + TypeScript + Tailwind CSS, deployed on Render static site
- **Database**: Supabase PostgreSQL (via pgx)
- **Cache**: Upstash Redis (leaderboard caching, rate limiting)
- **Auth**: Clerk (Google OAuth, JWT verification in Go backend)
- **GIFs**: GIPHY API (proxied through backend)

## Project Structure

```
backend/
  cmd/server/main.go     — entrypoint
  internal/
    api/                  — HTTP handlers
    db/                   — database & redis connection
    middleware/            — Clerk JWT auth middleware
    models/               — shared types
  migrations/             — SQL migration files
frontend/
  src/
    components/           — reusable UI components
    pages/                — route-level page components
    lib/                  — API client, utils
```

## Commands

- **Backend**: `cd backend && go run ./cmd/server/`
- **Frontend**: `cd frontend && npm run dev`
- **Migrations**: Run SQL files in `backend/migrations/` against Supabase SQL editor or `psql`

## Environment

- Backend env: `backend/.env` (see `backend/.env.example`)
- Frontend env: `frontend/.env.local` (see `frontend/.env.example`)
- Never commit `.env` or `.env.local` files
