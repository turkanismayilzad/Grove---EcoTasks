# 🌿 Grove

**Azerbaijan's first citizen-centered eco platform** — a gamified mobile web app that turns environmental action into a daily habit.

> Do tasks · Report problems · Resolve them · Earn rewards

This repo rebuilds the project **from scratch**. The original brief specified SQLite, but this version runs on **MongoDB** as requested.

---

## ✨ Features

- **🌿 Daily tasks** — 5 tasks selected deterministically each day from a pool of 15, verified by photo, earning ⭐ points + 🪙 coins. Monthly streak calendar.
- **🗺️ Eco problem map** — OpenStreetMap/Leaflet based. A citizen reports a problem (photo + GPS), someone else takes it on (claim), and resolves it with a photo. Statuses: 🔴 Open → 🟡 In progress → 🟢 Resolved. The solver earns **1000 ⭐ + 200 🪙**.
- **🍃 Social network** — posts, 🍃 likes ("leaf"), comments, following. Follow-request flow for private accounts.
- **🎡 Coin wheel** — 3 wheels (Green 500 / Blue 1,000 / Gold 10,000 🪙), weighted random selection, spin animation.
- **🏆 Leaderboard** — ranked by ⭐ points, tier system (Volunteer → Active → Expert → Legend), podium.
- **🔔 Notifications** — follow requests (accept/reject), new followers, problem claimed/resolved, unread badge.
- **🌐 Bilingual** — full Azerbaijani / English UI with a language toggle on the login and profile pages.

### ⭐ Points vs 🪙 Coins
| | ⭐ Points | 🪙 Coins |
|---|---|---|
| Purpose | Leaderboard | Wheel / rewards |
| Visible on profile | ✅ | ❌ (private) |
| Spendable | ❌ | ✅ |

---

## 🛠 Tech Stack

| Frontend | Backend | Database |
|----------|---------|----------|
| React 18 + TypeScript | Node.js + Express | **MongoDB** (Mongoose) |
| Vite | JWT Auth | |
| Tailwind CSS | REST API | |
| Leaflet.js | | |
| Zustand | | |

**Collections:** `users`, `taskcompletions`, `ecoproblems`, `posts`, `notifications`, `prizeredemptions`

```
Grove/
├── docker-compose.yml     # mongo + server + client
├── .env / .env.example
├── server/                # Express API
│   ├── Dockerfile
│   └── src/
│       ├── index.js       # entrypoint
│       ├── config/db.js   # MongoDB connection (with retry)
│       ├── models/        # Mongoose schemas
│       ├── routes/        # auth, tasks, problems, users, posts, notifications, wheel, leaderboard
│       ├── middleware/
│       ├── data/tasks.js  # 15 eco tasks + wheels
│       └── seed.js        # demo data
└── client/                # React SPA
    ├── Dockerfile         # Vite build → nginx
    ├── nginx.conf         # /api → server proxy
    └── src/
        ├── pages/         # Tasks, MapPage, Feed, Wheel, Leaderboard, Search, Profile, Notifications, Login
        ├── components/    # NavBar, Header, LangToggle
        ├── store/auth.ts  # Zustand
        └── lib/           # api.ts, i18n.ts
```

---

## 🚀 Run with Docker (recommended)

Everything, including MongoDB, comes up in containers:

```bash
# 1. Prepare the env file
cp .env.example .env        # change JWT_SECRET

# 2. Bring everything up (MongoDB is deployed)
docker compose up -d --build

# 3. Load demo data (eco problems + users)
docker compose exec server npm run seed
```

Then:
- **App:** http://localhost:8080
- **API:** http://localhost:4000/api/health
- **MongoDB:** `localhost:27017`

Demo login: `aygun` / `grove123` (others: `elvin`, `nigar`, `murad`, `lale` — all `grove123`).

Stop: `docker compose down` (data persists in the `mongo_data` volume) · full wipe: `docker compose down -v`.

---

## 💻 Local development (without Docker)

MongoDB must be running locally (or just `docker compose up -d mongo`).

```bash
# Backend
cd server
npm install
npm run seed      # optional demo data
npm run dev       # http://localhost:4000

# Frontend (separate terminal)
cd client
npm install
npm run dev       # http://localhost:5173  (/api → :4000 proxy)
```

> `server/.env` uses `mongodb://127.0.0.1:27017/grove` for local dev.

---

## 🔌 API overview

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` · `/login` | Sign up / log in (JWT) |
| GET/PATCH | `/api/auth/me` | My profile |
| GET | `/api/tasks/today` | Today's 5 tasks |
| POST | `/api/tasks/:id/complete` | Complete with a photo |
| GET/POST | `/api/problems` | Map problems |
| POST | `/api/problems/:id/claim` · `/resolve` | Claim / resolve |
| GET/POST | `/api/posts` | Feed |
| POST | `/api/posts/:id/leaf` · `/comment` | Like / comment |
| GET | `/api/users/search` · `/:username` | Search / profile |
| POST | `/api/users/:id/follow` · `/unfollow` | Follow |
| GET | `/api/notifications` | Notifications |
| GET/POST | `/api/wheel` · `/:wheel/spin` | Wheel |
| GET | `/api/leaderboard` | Ranking |

All `/api/*` routes (except auth) require an `Authorization: Bearer <token>` header.

---

## 🔐 Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `MONGODB_URI` | `mongodb://mongo:27017/grove` | MongoDB connection |
| `PORT` | `4000` | API port |
| `JWT_SECRET` | `grove-dev-secret-change-me` | ⚠️ Must be changed in production |
| `CORS_ORIGIN` | `*` | Allowed origin |

---

## 📝 Notes

- Task/problem/post photos are stored as base64 data URLs in MongoDB for simplicity — fine for a demo; for production, switch to object storage (S3/GridFS).
- Map tiles load from `openstreetmap.org` in the browser, so the viewing device needs internet access.

---

## 🗺 Future possibilities
School/class leaderboards · corporate module · heatmap analytics · municipality integration · React Native mobile app.
