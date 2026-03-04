# Setup with PostgreSQL Only (No Supabase)

This project can run with **plain PostgreSQL** as the database. Auth is handled by the backend (JWT + bcrypt); no Supabase.

---

## 1. Install and run PostgreSQL

**Windows:** Download from [postgresql.org/download/windows](https://www.postgresql.org/download/windows/) and install. Remember the password for the `postgres` user.

**macOS:** `brew install postgresql@15` then `brew services start postgresql@15`

**Linux (Ubuntu/Debian):** `sudo apt install postgresql postgresql-contrib`

Create a database:

```bash
psql -U postgres -c "CREATE DATABASE bookmyshow;"
```

---

## 2. Run migrations (in order)

From the `project` folder, run these SQL files **in this order** against the `bookmyshow` database.

Run these from the **project** folder (so that `supabase/migrations/` exists in the current directory):

```bash
cd project
```

**1) Create roles (for RLS policies used in the schema):**
```bash
psql -U postgres -d bookmyshow -f supabase/migrations/20260304000000_postgres_roles.sql
```

**2) Base schema (movies, theaters, shows, seats, bookings):**
```bash
psql -U postgres -d bookmyshow -f supabase/migrations/20260304165244_create_bookmyshow_schema.sql
```

**3) Seat locking function:**
```bash
psql -U postgres -d bookmyshow -f supabase/migrations/20260304165345_create_lock_seats_function.sql
```

**4) Users and transactions (Postgres-only, no Supabase):**
```bash
psql -U postgres -d bookmyshow -f supabase/migrations/20260305100000_postgres_users_only.sql
```

**5) Cities table (admin):**
```bash
psql -U postgres -d bookmyshow -f supabase/migrations/20260306000000_add_cities.sql
```

**6) Partially reserved seat status (payment flow):**
```bash
psql -U postgres -d bookmyshow -f supabase/migrations/20260306100000_add_partially_reserved_seats.sql
```

If you run from the **repo root** (parent of `project`), use the `project/` prefix:
```bash
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260304000000_postgres_roles.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260304165244_create_bookmyshow_schema.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260304165345_create_lock_seats_function.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260305100000_postgres_users_only.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260306000000_add_cities.sql
psql -U postgres -d bookmyshow -f project/supabase/migrations/20260306100000_add_partially_reserved_seats.sql
```

**Do not run** `20260305000000_add_auth_and_transactions.sql` (that one is for Supabase and references `auth.users`).

Verify tables:
```bash
psql -U postgres -d bookmyshow -c "\dt"
```
You should see: `movies`, `theaters`, `shows`, `seats`, `bookings`, `users`, `transactions`.

---

## 3. Create an admin user (optional)

Connect to the database and insert a user with a bcrypt-hashed password. You can generate a hash in Node:

```bash
cd backend && node -e "const bcrypt = require('bcryptjs'); console.log(bcrypt.hashSync('your-admin-password', 10));"
```

Then in psql:
```sql
INSERT INTO users (email, password_hash, full_name, role)
VALUES ('admin@example.com', '<paste-hash-here>', 'Admin', 'admin');
```

Or use the backend signup API first, then promote the user:
```sql
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```

---

## 4. Backend

```bash
cd project/backend
npm install
cp .env.example .env
```

Edit `.env`:
```env
PORT=3001
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/bookmyshow
JWT_SECRET=your-long-random-secret-change-in-production
```

Start the backend:
```bash
npm run dev
```

Check: `curl http://localhost:3001/health` → `{"ok":true}`

---

## 5. Frontend

```bash
cd project
npm install
```

Create or edit `.env` in the **project** folder (same level as `package.json`):
```env
VITE_API_URL=http://localhost:3001
```

Start the frontend:
```bash
npm run dev
```

Open http://localhost:5173 — you can Sign up, Log in, and book tickets. All data and auth go through the backend and PostgreSQL.

---

## Summary

| Step | Action |
|------|--------|
| 1 | Install Postgres, create database `bookmyshow` |
| 2 | Run 4 migrations in order (roles → schema → lock function → postgres_users_only) |
| 3 | (Optional) Create admin user in `users` table |
| 4 | Backend: set `DATABASE_URL` and `JWT_SECRET` in `.env`, then `npm run dev` |
| 5 | Frontend: set `VITE_API_URL=http://localhost:3001` in `.env`, then `npm run dev` |

No Supabase account or keys are required.
