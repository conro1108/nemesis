# Nemesis

Track petty rivalries with friends. Create competitions, self-report check-ins, climb leaderboards, and trash talk with GIFs.

## Tech Stack

| Layer | Tech | What it does |
|-------|------|-------------|
| **Frontend** | React + TypeScript + Vite | Single-page app with Tailwind CSS |
| **Backend** | Go (Chi router) | REST API server |
| **Database** | PostgreSQL (Supabase) | Persistent storage |
| **Cache** | Redis (Upstash) | Leaderboard caching |
| **Auth** | Clerk | Google OAuth, JWT verification |
| **GIFs** | GIPHY API | Trash talk GIF search |

## Project Structure

```
nemesis/
├── backend/
│   ├── cmd/server/main.go          # Entrypoint — starts the HTTP server
│   ├── internal/
│   │   ├── api/                    # HTTP handlers (one file per resource)
│   │   │   ├── handler.go          # Shared handler struct + JSON helpers
│   │   │   ├── users.go            # User sync, profile, search
│   │   │   ├── rivalries.go        # CRUD for rivalries + invite system
│   │   │   ├── competitions.go     # Competitions + check-ins + leaderboards
│   │   │   └── trashtalk.go        # Trash talk feed + GIPHY proxy
│   │   ├── db/                     # Database + Redis connection setup
│   │   ├── middleware/             # Clerk JWT auth middleware
│   │   └── models/                 # Shared Go types (request/response structs)
│   └── migrations/                 # SQL schema files
├── frontend/
│   ├── src/
│   │   ├── components/Layout.tsx   # App shell — nav bar, user sync
│   │   ├── pages/                  # One file per route
│   │   │   ├── Dashboard.tsx       # Rivalry list + create
│   │   │   ├── RivalryDetail.tsx   # Competitions + trash talk tabs
│   │   │   ├── CompetitionDetail.tsx # Leaderboard + check-in form
│   │   │   ├── Profile.tsx         # User stats + rivalry history
│   │   │   └── JoinRivalry.tsx     # Invite link landing page
│   │   └── lib/
│   │       ├── api.ts              # Fetch wrapper with auth token injection
│   │       ├── hooks.ts            # useApi() hook
│   │       └── types.ts            # TypeScript interfaces matching Go models
│   └── index.html
├── render.yaml                     # Render deployment blueprint
└── AGENTS.md                       # AI assistant context
```

## Getting Started

### Prerequisites

- **Go 1.22+** — [install guide](https://go.dev/doc/install)
- **Node.js 20+** — [install guide](https://nodejs.org/)
- **Accounts** (all have free tiers):
  - [Supabase](https://supabase.com) — PostgreSQL database
  - [Clerk](https://clerk.com) — authentication
  - [Upstash](https://upstash.com) — Redis
  - [GIPHY](https://developers.giphy.com) — GIF API (optional)

### 1. Clone and install

```bash
git clone https://github.com/conro1108/nemesis.git
cd nemesis

# Backend deps
cd backend && go mod download && cd ..

# Frontend deps
cd frontend && npm install && cd ..
```

### 2. Set up the database

1. Create a Supabase project
2. Go to SQL Editor and run the contents of `backend/migrations/001_initial.sql`
3. Copy your database connection string from Settings > Database

### 3. Configure environment

```bash
# Backend
cp backend/.env.example backend/.env
# Fill in: DATABASE_URL, UPSTASH_REDIS_URL, UPSTASH_REDIS_TOKEN,
#          CLERK_SECRET_KEY, GIPHY_API_KEY

# Frontend
cp frontend/.env.example frontend/.env.local
# Fill in: VITE_CLERK_PUBLISHABLE_KEY, VITE_API_URL
```

### 4. Run it

Open two terminals:

```bash
# Terminal 1: Backend (runs on :8080)
cd backend && go run ./cmd/server/

# Terminal 2: Frontend (runs on :5173)
cd frontend && npm run dev
```

Visit `http://localhost:5173` and sign in with Google.

## How Things Connect

Here's the flow for a typical action (e.g., logging a check-in):

```
Browser (React)
  → useApi().post('/api/competitions/123/check-in', { value: 5 })
  → Clerk injects JWT token in Authorization header
  → Go backend receives request
  → middleware/auth.go verifies JWT, extracts user ID
  → api/competitions.go CheckIn() handler:
      1. Looks up internal user ID from Clerk ID
      2. Verifies user is a member of the rivalry
      3. INSERTs into check_ins table (PostgreSQL)
      4. Invalidates Redis leaderboard cache
      5. Returns the new check-in as JSON
  → React receives response
  → React Query invalidates cached data → UI re-renders
```

## Contributing

### Adding a new API endpoint

1. **Define the types** in `backend/internal/models/models.go` (request + response structs)
2. **Write the handler** in the appropriate file under `backend/internal/api/`
   - Handlers are methods on the `Handler` struct (gives you `h.db` and `h.redis`)
   - Use `h.getUserID(r)` to get the current user's internal ID
   - Use `writeJSON()` and `writeError()` for responses
   - Use `decodeJSON()` to parse request bodies
3. **Register the route** in `backend/cmd/server/main.go`

### Adding a new frontend page

1. **Create the component** in `frontend/src/pages/YourPage.tsx`
2. **Add the route** in `frontend/src/App.tsx`
3. **Fetch data** using React Query + the `useApi()` hook:
   ```tsx
   const api = useApi()
   const { data } = useQuery({
     queryKey: ['your-key'],
     queryFn: () => api.get<YourType>('/api/your-endpoint'),
   })
   ```
4. **Mutate data** with `useMutation`:
   ```tsx
   const mutation = useMutation({
     mutationFn: (body: RequestType) =>
       api.post<ResponseType>('/api/your-endpoint', body),
     onSuccess: () => queryClient.invalidateQueries({ queryKey: ['your-key'] }),
   })
   ```

### Key patterns to follow

- **Go**: Handlers validate input, check membership, then do one DB operation. Keep it simple.
- **React**: Each page fetches its own data with `useQuery`. Mutations invalidate the relevant queries.
- **Styling**: Tailwind CSS with dark theme. Cards use `bg-gray-900` + `border-gray-800`. Accent color is pink-500/red-500 gradient.
- **Auth**: Every API call goes through `useApi()` which auto-injects the Clerk JWT. Backend middleware handles verification.

### Common tasks

| Task | Command |
|------|---------|
| Run backend | `cd backend && go run ./cmd/server/` |
| Run frontend | `cd frontend && npm run dev` |
| Build frontend | `cd frontend && npm run build` |
| Type-check frontend | `cd frontend && npx tsc --noEmit` |
| Build backend binary | `cd backend && go build ./cmd/server/` |
| Add a Go dependency | `cd backend && go get <package>` |
| Add a frontend dependency | `cd frontend && npm install <package>` |

## Deployment

The `render.yaml` blueprint deploys both services to Render:

- **nemesis-api**: Docker-based Go web service (free tier)
- **nemesis-app**: Static site serving the React build (free tier)

To deploy, connect the GitHub repo to Render and use the blueprint. Set the environment variables in the Render dashboard.

## API Reference

All endpoints require a Clerk JWT in the `Authorization: Bearer <token>` header.

### Users
- `POST /api/users/sync` — Create/update user from Clerk profile
- `GET /api/users/me` — Current user
- `GET /api/users/:id` — User profile
- `GET /api/users/search?q=` — Search users

### Rivalries
- `POST /api/rivalries` — Create rivalry `{ name }`
- `GET /api/rivalries` — List your rivalries
- `GET /api/rivalries/:id` — Rivalry detail with members
- `POST /api/rivalries/:id/join` — Join `{ invite_code }`
- `GET /api/rivalries/:id/invite-link` — Get invite code
- `DELETE /api/rivalries/:id` — Delete (creator only)

### Competitions
- `POST /api/rivalries/:id/competitions` — Create `{ name, unit, description?, end_date?, ongoing }`
- `GET /api/rivalries/:id/competitions` — List with standings
- `GET /api/competitions/:id` — Detail with leaderboard
- `POST /api/competitions/:id/check-in` — Log `{ value, note? }`
- `GET /api/competitions/:id/check-ins` — Check-in history

### Trash Talk
- `GET /api/rivalries/:id/trash-talk?limit=&offset=` — Feed
- `POST /api/rivalries/:id/trash-talk` — Post `{ message?, giphy_url? }`

### GIPHY
- `GET /api/giphy/search?q=` — Search GIFs (proxied)

### Health
- `GET /health` — `{"status":"ok"}`
