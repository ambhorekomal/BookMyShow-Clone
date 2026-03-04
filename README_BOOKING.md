# BookMyShow-Style Movie Ticket Booking System

Full-stack app with **Admin** and **User** panels, seat locking with **database transactions** (no Redis), and payment simulation.

## Quick start (step-by-step)

**Full instructions:** see **[docs/SETUP_STEP_BY_STEP.md](docs/SETUP_STEP_BY_STEP.md)**.

1. **Database:** Create a Supabase project → SQL Editor → run the 3 migration files in `supabase/migrations/` in order.
2. **Backend:** `cd backend` → `npm install` → copy `.env.example` to `.env` and set Supabase keys → `npm run dev` (runs on http://localhost:3001).
3. **Frontend:** In project root → `npm install` → set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and optionally `VITE_API_URL=http://localhost:3001` in `.env` → `npm run dev` (opens http://localhost:5173).

## Features

- **Auth:** User signup/login (Supabase Auth), roles: `user` and `admin`
- **User:** Browse movies → select show → select seats → pay (simulated) → view booking history
- **Admin:** Add movies, create theaters, create shows, create seats, view bookings, cancel shows
- **Concurrency:** Seat locking via Postgres transactions and `SELECT FOR UPDATE`; 5-minute lock expiry; cron to release expired locks

## Project Structure

```
project/
├── backend/                 # Node.js API (Express + pg)
│   ├── src/
│   │   ├── controllers/
│   │   ├── services/        # Auth, Movie, Show, Seat, Booking, Payment
│   │   ├── routes/
│   │   ├── middleware/
│   │   └── config/
│   └── package.json
├── src/                     # React frontend (Vite + Tailwind)
│   ├── components/          # MovieList, ShowList, SeatMap, Payment, Confirmation, Layout
│   ├── context/             # AuthContext, BookingContext
│   ├── pages/               # Login, Signup, Admin, BookingHistory
│   └── lib/                 # supabase, api
├── supabase/migrations/      # Schema + lock_seats_atomic + profiles/transactions
├── scripts/
│   └── concurrent-booking-test.js   # 50 concurrent same-seat test
└── docs/
    ├── DATABASE_SCHEMA.md
    └── SEAT_LOCKING.md
```

## Setup

### 1. Database (Supabase)

- Apply migrations in order: `20260304165244_create_bookmyshow_schema.sql`, `20260304165345_create_lock_seats_function.sql`, `20260305000000_add_auth_and_transactions.sql`.
- To make a user admin, set `profiles.role = 'admin'` for that user's id.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
# Set DATABASE_URL (Supabase Postgres connection string), SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_JWT_SECRET
npm run dev
```

Runs at `http://localhost:3001` by default.

### 3. Frontend

```bash
cd ..
npm install
# In .env set VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY and optionally VITE_API_URL=http://localhost:3001
npm run dev
```

- If `VITE_API_URL` is set, lock/confirm and “My Bookings” use the backend API; otherwise they use Supabase Edge Functions (existing behavior).

## API Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /auth/signup | Sign up (via Supabase) |
| POST | /auth/login | Login |
| GET | /auth/me | Current user (requires auth) |
| GET | /movies | List movies |
| GET | /theaters | List theaters |
| GET | /shows/:movieId | Shows for movie |
| GET | /seats/:showId | Seats for show |
| POST | /booking/lock-seat | Lock seats (body: seatIds, lockOwnerId/sessionId) |
| POST | /booking/confirm | Confirm booking after payment |
| GET | /booking/my-bookings | User's bookings (requires auth) |
| POST | /payment/process | Simulate payment |
| POST | /admin/add-movie | Admin: add movie |
| POST | /admin/create-theater | Admin: create theater |
| POST | /admin/create-show | Admin: create show |
| POST | /admin/create-seats/:showId | Admin: create seats for show |
| GET | /admin/bookings | Admin: all bookings |
| DELETE | /admin/cancel-show/:showId | Admin: cancel show |
| POST | /cron/release-expired-locks | Release seats locked > 5 min |

## Concurrency Test (50 concurrent requests, same seat)

Expected: **1 request succeeds, 49 fail.**

```bash
# Backend must be running and DB has at least one show with an available seat.
cd project
BASE_URL=http://localhost:3001 node scripts/concurrent-booking-test.js
```

Optional: set `SEAT_ID=<uuid>` to target a specific seat; otherwise the script picks the first available seat from the first show.

## Seat Locking (no Redis)

- Locking uses **Postgres only**: transaction + `SELECT ... FOR UPDATE` in `lock_seats_atomic`.
- See `docs/SEAT_LOCKING.md` and comments in `backend/src/services/seatManagementService.js`.

## Database Schema

See `docs/DATABASE_SCHEMA.md`.
