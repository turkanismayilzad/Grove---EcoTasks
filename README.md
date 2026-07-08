# 🌿 Grove

**Azərbaycanın ilk vətandaş-mərkəzli ekoloji platforması** — ekoloji davranışları gündəlik vərdişə çevirən oyunlaşdırılmış mobil veb tətbiq.

> Tapşırıq et · Problem bil · Həll et · Mükafat qazan

Bu repo layihəni **sıfırdan** yenidən qurur. Orijinal təqdimat SQLite göstərir, lakin bu versiya tələb olunduğu kimi **MongoDB** üzərində işləyir.

---

## ✨ Funksiyalar

- **🌿 Gündəlik tapşırıqlar** — 15 tapşırıqdan gün əsasında determinstik seçilən 5 tapşırıq, foto təsdiqi ilə, ⭐ xal + 🪙 coin qazandırır. Aylıq davamiyyət təqvimi.
- **🗺️ Ekoloji problem xəritəsi** — OpenStreetMap/Leaflet əsaslı. Vətandaş problem bildirir (foto + GPS), başqası öz üzərinə götürür (claim), foto ilə həll edir. Statuslar: 🔴 Açıq → 🟡 İcrada → 🟢 Həll edildi. Həll edən **1000 ⭐ + 200 🪙** qazanır.
- **🍃 Sosial şəbəkə** — paylaşım, 🍃 bəyənmə, şərh, izləmə. Gizli profillər üçün izləmə istəyi mexanizmi.
- **🎡 Coin çarxı** — 3 çarx (Yaşıl 500 / Mavi 1000 / Qızıl 10.000 🪙), ağırlıqlı təsadüfi seçim, spin animasiyası.
- **🏆 Liderlik cədvəli** — ⭐ xala görə sıralama, tier sistemi (Könüllü → Aktiv → Ekspert → Əfsanə), podium.
- **🔔 Bildirişlər** — izləmə istəyi (qəbul/rədd), yeni izləyici, problem icraya götürüldü/həll edildi, oxunmamış badge.

### ⭐ Xal vs 🪙 Coin
| | ⭐ Xal | 🪙 Coin |
|---|---|---|
| Məqsəd | Liderlik | Çarx / hədiyyə |
| Profilə görünür | ✅ | ❌ (gizli) |
| Xərclənir | ❌ | ✅ |

---

## 🛠 Texnoloji Arxitektura

| Frontend | Backend | Baza |
|----------|---------|------|
| React 18 + TypeScript | Node.js + Express | **MongoDB** (Mongoose) |
| Vite | JWT Auth | |
| Tailwind CSS | REST API | |
| Leaflet.js | | |
| Zustand | | |

**Kolleksiyalar:** `users`, `taskcompletions`, `ecoproblems`, `posts`, `notifications`, `prizeredemptions`

```
Grove/
├── docker-compose.yml     # mongo + server + client
├── .env / .env.example
├── server/                # Express API
│   ├── Dockerfile
│   └── src/
│       ├── index.js       # entrypoint
│       ├── config/db.js   # MongoDB bağlantısı (retry ilə)
│       ├── models/        # Mongoose sxemləri
│       ├── routes/        # auth, tasks, problems, users, posts, notifications, wheel, leaderboard
│       ├── middleware/
│       ├── data/tasks.js  # 15 eko tapşırıq + çarxlar
│       └── seed.js        # demo verilənlər
└── client/                # React SPA
    ├── Dockerfile         # Vite build → nginx
    ├── nginx.conf         # /api → server proxy
    └── src/
        ├── pages/         # Tasks, MapPage, Feed, Wheel, Leaderboard, Search, Profile, Notifications, Login
        ├── components/    # NavBar, Header
        ├── store/auth.ts  # Zustand
        └── lib/api.ts
```

---

## 🚀 Docker ilə işə salmaq (tövsiyə olunur)

MongoDB də daxil olmaqla hər şey konteynerlərdə qalxır:

```bash
# 1. Env faylını hazırla
cp .env.example .env        # JWT_SECRET-i dəyiş

# 2. Hər şeyi qaldır (MongoDB deploy edilir)
docker compose up -d --build

# 3. Demo verilənləri yüklə (eko problemlər + istifadəçilər)
docker compose exec server npm run seed
```

Sonra:
- **Tətbiq:** http://localhost:8080
- **API:** http://localhost:4000/api/health
- **MongoDB:** `localhost:27017`

Demo giriş: `aygun` / `grove123` (digərləri: `elvin`, `nigar`, `murad`, `lale` — hamısı `grove123`).

Dayandırmaq: `docker compose down` (verilənlər `mongo_data` volume-da qalır) · tam təmizləmə: `docker compose down -v`.

---

## 💻 Lokal inkişaf (Docker olmadan)

MongoDB lokal işləməlidir (və ya sadəcə `docker compose up -d mongo`).

```bash
# Backend
cd server
npm install
npm run seed      # opsional demo data
npm run dev       # http://localhost:4000

# Frontend (ayrı terminal)
cd client
npm install
npm run dev       # http://localhost:5173  (/api → :4000 proxy)
```

> `server/.env` lokal üçün `mongodb://127.0.0.1:27017/grove` işlədir.

---

## 🔌 API xülasəsi

| Metod | Yol | Təsvir |
|-------|-----|--------|
| POST | `/api/auth/register` · `/login` | Qeydiyyat / giriş (JWT) |
| GET/PATCH | `/api/auth/me` | Öz profilim |
| GET | `/api/tasks/today` | Bugünkü 5 tapşırıq |
| POST | `/api/tasks/:id/complete` | Foto ilə tamamla |
| GET/POST | `/api/problems` | Xəritə problemləri |
| POST | `/api/problems/:id/claim` · `/resolve` | Götür / həll et |
| GET/POST | `/api/posts` | Lent |
| POST | `/api/posts/:id/leaf` · `/comment` | Bəyən / şərh |
| GET | `/api/users/search` · `/:username` | Axtar / profil |
| POST | `/api/users/:id/follow` · `/unfollow` | İzlə |
| GET | `/api/notifications` | Bildirişlər |
| GET/POST | `/api/wheel` · `/:wheel/spin` | Çarx |
| GET | `/api/leaderboard` | Reytinq |

Bütün `/api/*` yolları (auth istisna) `Authorization: Bearer <token>` tələb edir.

---

## 🔐 Environment dəyişənləri

| Dəyişən | Default | Təsvir |
|---------|---------|--------|
| `MONGODB_URI` | `mongodb://mongo:27017/grove` | MongoDB bağlantısı |
| `PORT` | `4000` | API portu |
| `JWT_SECRET` | `grove-dev-secret-change-me` | ⚠️ İstehsalda mütləq dəyiş |
| `CORS_ORIGIN` | `*` | İcazəli origin |

---

## 🗺 Gələcək imkanlar
Məktəb/sinif reytinqi · korporativ modul · heatmap analitikası · bələdiyyə inteqrasiyası · React Native native tətbiq.
