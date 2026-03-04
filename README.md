# BookMyShow-Style Booking (PostgreSQL Only — No Supabase)

This app uses **only PostgreSQL** and the **Node backend** for database and auth. Supabase is not used.

---

## Quick start: reset DB and run project

If you see **"column lock_expires_at does not exist"** or **"column description/theater_id does not exist"**, the database has old tables. Reset it, then run migrations and the app:

**Step 1 – Reset database** (PowerShell, from repo root; enter postgres password when asked):

```powershell
psql -U postgres -c "DROP DATABASE IF EXISTS bookmyshow;"
psql -U postgres -c "CREATE DATABASE bookmyshow;"
```

**Step 2 – Run migrations** (from repo root):

```powershell
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260304000000_postgres_roles.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260304165244_create_bookmyshow_schema.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260304165345_create_lock_seats_function.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260305100000_postgres_users_only.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260306000000_add_cities.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260306100000_add_partially_reserved_seats.sql
```

**Step 3 – Start backend** (new terminal):

```powershell
cd project\backend
npm install
```
Create `backend\.env` with:
```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/bookmyshow
JWT_SECRET=your-secret-key
```
Then: `npm run dev`

**Step 4 – Start frontend** (another terminal):

```powershell
cd project
npm install
```
Ensure `project\.env` has: `VITE_API_URL=http://localhost:3001`  
Then: `npm run dev`

Open **http://localhost:5173** and sign up / use the app.

**Roles:** New signups get the **User** role (you’ll see a “User” badge in the header). Only **Admin** users see the Admin panel. To make your account admin, run in psql (use your email):

```powershell
$env:PGPASSWORD="postgres"; psql -U postgres -d bookmyshow -c "UPDATE users SET role = 'admin' WHERE email = 'your@email.com';"
```
Then log out and log in again; you’ll see the “Admin” badge and the Admin link.

---

## Common errors and fixes

### 1. “No such file or directory” when running migrations

You're running `psql` from the **wrong folder**. The migration files are inside the **`project`** folder.

**Fix:** Open a terminal, go into the project folder, then run the migration:

```powershell
cd project
psql -U postgres -d bookmyshow -f supabase/migrations/20260304000000_postgres_roles.sql
psql -U postgres -d bookmyshow -f supabase/migrations/20260304165244_create_bookmyshow_schema.sql
psql -U postgres -d bookmyshow -f supabase/migrations/20260304165345_create_lock_seats_function.sql
psql -U postgres -d bookmyshow -f supabase/migrations/20260305100000_postgres_users_only.sql
psql -U postgres -d bookmyshow -f supabase/migrations/20260306000000_add_cities.sql
psql -U postgres -d bookmyshow -f supabase/migrations/20260306100000_add_partially_reserved_seats.sql
```

If you prefer to stay in the **repo root** (parent of `project`), use the `project/` prefix:

```powershell
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260304000000_postgres_roles.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260304165244_create_bookmyshow_schema.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260304165345_create_lock_seats_function.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260305100000_postgres_users_only.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260306000000_add_cities.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260306100000_add_partially_reserved_seats.sql
```

### 2. “column lock_expires_at / description / theater_id does not exist”

The database already had tables from an older schema. **Fix:** Do Quick start Step 1 and 2 above (drop DB, recreate, run all 6 migrations). Do not run `20260305000000_add_auth_and_transactions.sql`.

### 3. “VITE_API_URL is not set” or blank screen / failed requests in the app

The frontend needs the backend URL in `.env`. Supabase URL/keys are **not** used.

**Fix:** In the **`project`** folder, create or edit `.env` and set:

```env
VITE_API_URL=http://localhost:3001
```

Remove or ignore any `VITE_SUPABASE_*` variables; they are not used. Restart the frontend (`npm run dev`) after changing `.env`.

---

## Full setup (PostgreSQL only)

1. **PostgreSQL:** Install, create database `bookmyshow`.
2. **Migrations:** Run all 6 migration files above (from `project` or with `project/` prefix). Do **not** run `20260305000000_add_auth_and_transactions.sql` (Supabase-only).
3. **Backend:** `cd backend`, `npm install`, set `.env` with `DATABASE_URL` and `JWT_SECRET`, then `npm run dev`.
4. **Frontend:** In `project`, set `.env` with `VITE_API_URL=http://localhost:3001`, then `npm run dev`.

Detailed steps: **[docs/SETUP_POSTGRES_ONLY.md](docs/SETUP_POSTGRES_ONLY.md)**

---

## Concurrency and seat locking (no Redis)

Seat locking is **database-driven** using PostgreSQL transactions and row-level locking (`SELECT ... FOR UPDATE`). When 50 users try to book the same seat:

1. Each request runs in a transaction and calls the atomic lock function.
2. Only one transaction gets the row lock; the others block.
3. The first marks the seat as `locked` (then `partially_reserved` when paying); the rest see it no longer available and fail.

**Seat lifecycle:** `available` → `locked` (user selected) → `partially_reserved` (user is paying) → `booked` (payment success). On payment failure or expiry, seats go back to `available`.

**Test 50 concurrent requests (API only):** From repo root, with backend running:

```powershell
node project/scripts/concurrent-booking-test.js
```

**Test 50 concurrent requests (Selenium automation):** Uses a browser to open the app, navigate to the seat map, then fires 50 concurrent lock requests. Backend and frontend must be running.

```powershell
cd project
pip install -r scripts/requirements-selenium.txt
python scripts/concurrent_booking_selenium.py
```

Set `FRONTEND_URL=http://localhost:5173` and `BACKEND_URL=http://localhost:3001` if needed. Expected: **1 success, 49 failures**.

---

## Fake payment gateway

The app uses a **fake** payment gateway (no real charges). On the payment step you enter:

- **Card number:** 13–19 digits. Use any number; cards ending in **2** are declined (for testing).
- **Expiry:** MM/YY  
- **CVV:** 3 or 4 digits  
- **Name on card:** Any text  

Example success: `4111111111111111`, `12/28`, `123`. Example decline: `4000000000000002`.

---

## Reaching the payment gateway

1. **Select seats** on the seat map (click seats or use **"Select all available"** to select every available seat).
2. A bar appears at the bottom with **"Proceed to Payment"**.
3. Click **"Proceed to Payment"** to lock the seats and open the **payment** step (fake card form).
4. Enter card details and click **Pay** to complete the booking.

---

## After paying: seat appears in Admin Bookings

When a user completes payment:

1. The backend **confirms the booking** (seats → `booked`, rows inserted into `bookings`).
2. **Admin** can see it under **Admin Dashboard → Bookings**.
3. The table shows: booking code, movie, theater, **seat**, show date/time, user email, amount.
4. Use **Refresh** on the Bookings tab to load the latest list after someone pays.

---

## 50 requests at once — what’s implemented

**Goal:** When many users try to book the **same seat** at the same time, only **one** should succeed; the rest must get a clear failure (no double-booking, no Redis).

**How it works (no Redis):**

1. **Row-level locking**  
   The `lock_seats_atomic` PostgreSQL function uses `SELECT ... FOR UPDATE` on the `seats` rows. The first request that gets the lock can update the seat to `locked`; others wait for the lock, then see the seat is no longer available and fail.

2. **Transactions**  
   Lock, start-payment (partially_reserved), release, and confirm all run inside DB transactions (`BEGIN` … `COMMIT`/`ROLLBACK`). So either the whole operation succeeds or nothing is committed.

3. **Seat lifecycle**  
   `available` → `locked` (user selected) → `partially_reserved` (user paying) → `booked` (payment done). Only one user can hold the lock for a given seat; the rest get “seat already locked/booked” type errors.

**How to test “50 at once”:**

- **API-only:** Run `node project/scripts/concurrent-booking-test.js` (backend only). It picks one available seat, then sends **50 concurrent** `POST /booking/lock-seat` requests with **50 different** session IDs. **Expected:** 1 success, 49 failures.
- **Selenium:** Run `python scripts/concurrent_booking_selenium.py` (backend + frontend). A headless browser opens the app, goes to the seat map, reads one seat ID from the UI, then the script sends 50 concurrent lock requests. **Expected:** again 1 success, 49 failures.

So “50 requests at once” is implemented by: **DB transactions + `SELECT FOR UPDATE`** in Postgres; no Redis or other external lock store.


how to run 
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260304000000_postgres_roles.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260304165244_create_bookmyshow_schema.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260304165345_create_lock_seats_function.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260305100000_postgres_users_only.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260306000000_add_cities.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260306100000_add_partially_reserved_seats.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260306200000_fix_lock_seats_ambiguous_seat_number.sql

cd c:\Users\ASUS\Downloads\project-bolt-sb1-hdnpdz6t\project\backend
npm install
npm run dev

cd c:\Users\ASUS\Downloads\project-bolt-sb1-hdnpdz6t\project
npm install
npm run dev