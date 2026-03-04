# Step-by-Step Setup Guide

Follow these steps in order to run the database, backend, and frontend.

**Using PostgreSQL only (no Supabase)?** See **[SETUP_POSTGRES_ONLY.md](SETUP_POSTGRES_ONLY.md)** for a full guide.

---

## Part 1: PostgreSQL (Database) Setup

You have two options: **Supabase** (cloud, no install) or **local PostgreSQL**.

### Option A: Use Supabase (Recommended – no local install)

1. **Create a Supabase project**
   - Go to [https://supabase.com](https://supabase.com) and sign in.
   - Click **New project**.
   - Choose organization, name the project (e.g. `bookmyshow`), set a database password (save it), pick a region, then click **Create new project**.
   - Wait until the project is ready (green status).

2. **Get your connection details**
   - In the project dashboard, go to **Settings** (gear) → **API**.
   - Note:
     - **Project URL** (e.g. `https://xxxx.supabase.co`)
     - **anon public** key
     - **service_role** key (keep secret)
   - Go to **Settings** → **Database**.
   - Under **Connection string**, choose **URI** and copy the connection string. It looks like:
     `postgresql://postgres.[ref]:[YOUR-PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres`
   - For the backend (direct connection), you can also use **Connection string** → **Direct connection** (port 5432) if you prefer.

3. **Run the migrations (create tables)**
   - In Supabase dashboard, go to **SQL Editor**.
   - Run each migration file **in this order**, one at a time (copy-paste the full content and click **Run**):

   **First:** `supabase/migrations/20260304165244_create_bookmyshow_schema.sql`  
   **Second:** `supabase/migrations/20260304165345_create_lock_seats_function.sql`  
   **Third:** `supabase/migrations/20260305000000_add_auth_and_transactions.sql`

   After each run you should see “Success. No rows returned” (or similar). That creates all tables and the seat-lock function.

4. **Check that the database is set up**
   - In Supabase, go to **Table Editor**.
   - You should see tables: `movies`, `theaters`, `shows`, `seats`, `bookings`, `profiles`, `transactions`.
   - Optionally run in SQL Editor:
     ```sql
     SELECT COUNT(*) FROM movies;
     SELECT COUNT(*) FROM seats;
     ```
     You should get numbers (e.g. sample data in `movies` and `seats` if the first migration had sample inserts).

---

### Option B: Use local PostgreSQL

1. **Install PostgreSQL**
   - **Windows:** Download from [https://www.postgresql.org/download/windows/](https://www.postgresql.org/download/windows/) and run the installer. Remember the password you set for the `postgres` user.
   - **macOS:** `brew install postgresql@15` then `brew services start postgresql@15`.
   - **Linux:** e.g. `sudo apt install postgresql postgresql-contrib` (Ubuntu/Debian).

2. **Create a database**
   - Open a terminal and connect (use your postgres password when asked):
     ```bash
     psql -U postgres
     ```
   - In `psql` run:
     ```sql
     CREATE DATABASE bookmyshow;
     \q
     ```

3. **Run the migrations**
   - From the `project` folder run (replace `postgres` and password if needed):
     ```bash
     psql -U postgres -d bookmyshow -f supabase/migrations/20260304165244_create_bookmyshow_schema.sql
     psql -U postgres -d bookmyshow -f supabase/migrations/20260304165345_create_lock_seats_function.sql
     psql -U postgres -d bookmyshow -f supabase/migrations/20260305000000_add_auth_and_transactions.sql
     ```
   - If you use **Option A (Supabase)** you don’t run these locally; you already ran them in the SQL Editor.

4. **Check the database**
   ```bash
   psql -U postgres -d bookmyshow -c "SELECT COUNT(*) FROM movies;"
   psql -U postgres -d bookmyshow -c "\dt"
   ```
   You should see row counts and a list of tables.

**Note:** If you use **local Postgres only**, the app uses Supabase Auth for login/signup. For a fully local setup you’d need to either keep using Supabase for auth or add a custom auth layer. The steps below assume you use **Supabase for auth and database** (Option A).

---

## Part 2: Backend Setup and Run

1. **Go to the backend folder**
   ```bash
   cd project/backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create and fill `.env`**
   - Copy the example file:
     ```bash
     cp .env.example .env
     ```
   - Edit `.env` and set (use your Supabase project values from Part 1):

   ```env
   PORT=3001
   DATABASE_URL=postgresql://postgres:[YOUR-DB-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres
   SUPABASE_URL=https://[YOUR-PROJECT-REF].supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-from-supabase-dashboard
   SUPABASE_JWT_SECRET=your-jwt-secret
   ```

   - **JWT secret:** In Supabase go to **Settings** → **API** → **JWT Settings** and copy the **JWT Secret** (used to verify tokens).

4. **Start the backend**
   ```bash
   npm run dev
   ```
   You should see: `Backend running on http://localhost:3001`.

5. **Check the backend**
   - Open a browser or use curl:
     ```bash
     curl http://localhost:3001/health
     ```
     You should get something like: `{"ok":true}`.
   - Test movies (no auth needed):
     ```bash
     curl http://localhost:3001/movies
     ```
     You should get a JSON array of movies (or `[]` if no data).

---

## Part 3: Frontend Setup and Run

1. **Go to the project root (where the frontend lives)**
   ```bash
   cd project
   ```
   (So you are in the folder that contains `package.json`, `src/`, `index.html`.)

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure `.env`**
   - You may already have a `.env` with Supabase keys. Ensure it has at least:
     ```env
     VITE_SUPABASE_URL=https://[YOUR-PROJECT-REF].supabase.co
     VITE_SUPABASE_ANON_KEY=your-anon-key-from-supabase-dashboard
     ```
   - To use the **backend** for booking and “My Bookings”, add:
     ```env
     VITE_API_URL=http://localhost:3001
     ```
   - If you skip `VITE_API_URL`, the app still runs but will use Supabase Edge Functions for lock/confirm (if you have them deployed).

4. **Start the frontend**
   ```bash
   npm run dev
   ```
   Vite will print something like: `Local: http://localhost:5173/`.

5. **Check the frontend**
   - Open **http://localhost:5173** in your browser.
   - You should see the app (e.g. “Now Showing” and movie list).
   - Try **Sign Up** → create an account → then **Login**.
   - Go to **Movies** → pick a movie → pick a show → select seats → proceed to payment and complete (simulated).

---

## Part 4: Quick Checklist

| Step | What to do | How to check |
|------|------------|--------------|
| 1. Postgres | Create Supabase project and run 3 migrations in SQL Editor (in order). | Table Editor shows `movies`, `theaters`, `shows`, `seats`, `bookings`, `profiles`, `transactions`. |
| 2. Backend `.env` | Set `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`. | — |
| 3. Run backend | `cd project/backend` → `npm install` → `npm run dev` | `curl http://localhost:3001/health` returns `{"ok":true}`. |
| 4. Frontend `.env` | Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and optionally `VITE_API_URL=http://localhost:3001`. | — |
| 5. Run frontend | `cd project` → `npm install` → `npm run dev` | Open http://localhost:5173 and see the app; sign up and book a ticket. |

---

## Make a user Admin

1. In Supabase go to **Table Editor** → **profiles**.
2. Find the row for your user (by `email`).
3. Set **role** to `admin` and save.
4. Log out and log in again in the app; you should see the **Admin** link in the header.

---

## Optional: Concurrency test (50 users, same seat)

1. Backend must be running and at least one seat must be **available** (run release-expired-locks or use a fresh show).
2. From the `project` folder:
   ```bash
   set BASE_URL=http://localhost:3001
   node scripts/concurrent-booking-test.js
   ```
   (On macOS/Linux use `export BASE_URL=http://localhost:3001`.)
3. Expected: **1 request succeeds, 49 fail.**

If anything in these steps fails, check that all env values match your Supabase project and that migrations were run in the correct order.
