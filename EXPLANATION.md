# Project Explanation — In Simple Language

This document explains what this project does, how the frontend and backend work, each service’s job, and how we handle “50 people booking the same seat at once” without using Redis.

---

## What Is This Project?

It’s a **movie ticket booking app** (like a simple BookMyShow):

- **Users** can: sign up, log in, pick a movie → pick a show → pick seats → pay (fake payment) → see confirmation.
- **Admins** can: log in, add cities, theaters, movies, shows, create seats for shows, and see all bookings.
- **Concurrency:** When many people try to book the **same seat** at the same time, only **one** gets it; the rest get a clear “failed” — and we do this using only the **database**, no Redis.

---

## Frontend (What the User Sees)

The frontend is a **React** app. It talks to the backend with HTTP requests (and stores the login token in the browser).

### Main Pages and What They Do

| Page / Screen | What it does |
|---------------|----------------|
| **Home (Movies)** | Lists movies. User clicks a movie to go to shows. |
| **Shows** | Lists show times for that movie (theater, date, time, price). User picks one show to go to seat selection. |
| **Seat map** | Shows seats (available / booked / locked). User selects seats, can use “Select all available,” then clicks **Proceed to Payment**. |
| **Payment** | Fake card form (card number, expiry, CVV, name). User fills and clicks Pay. On success → confirmation; on failure → seats are released. |
| **Confirmation** | Shows booking code, movie, theater, seats, amount. |
| **Login / Signup** | Email + password. On signup you can choose role: **User** or **Admin**. |
| **Admin dashboard** | Only for admins. Tabs: Cities, Theaters, Movies, Shows, Seats, **Bookings**. Here admins see all paid bookings (code, movie, theater, seat, show time, user email, amount). Refresh button to load latest. |
| **Booking history** | For logged-in users: list of their past bookings. |

### How the Frontend Is Structured

- **App** wraps everything in **Auth** (who is logged in) and **Booking** (which movie/show/seats are selected, and which step we’re on: movies → shows → seats → payment → confirmation).
- **Layout** has the top bar: logo, links (Home, Admin if admin, Bookings, Login/Signup or Logout).
- Each step (movies, shows, seats, payment, confirmation) is a **component** that either calls the backend API or uses data from the booking context.

So in simple terms: **frontend = screens + forms + API calls + keeping “current step” and “selected movie/show/seats” in memory.**

---

## Backend (What Runs on the Server)

The backend is a **Node.js + Express** server. It reads and writes the **PostgreSQL** database and sends back JSON. It’s split into **routes**, **controllers**, and **services**.

### Routes (URLs the Backend Offers)

| URL / Area | Who can use | Purpose |
|------------|-------------|--------|
| `/auth/signup` | Anyone | Create account (user or admin). |
| `/auth/login` | Anyone | Log in, get a token. |
| `/auth/me` | Logged-in user | Get my profile. |
| `/movies` | Anyone | List movies. |
| `/theaters` | Anyone | List theaters. |
| `/shows/:movieId` | Anyone | List shows for a movie. |
| `/seats/:showId` | Anyone | List seats for a show (available/locked/booked). |
| `/booking/lock-seat` | Anyone | Lock selected seats for this user/session (so nobody else can take them for a few minutes). |
| `/booking/start-payment` | Anyone | Mark those seats as “partially reserved” (user is on payment step). |
| `/booking/release-seats` | Anyone | Release seats (e.g. payment failed or user cancelled). |
| `/booking/confirm` | Anyone | After payment success: mark seats as booked and create booking rows. |
| `/booking/my-bookings` | Logged-in user | List my bookings. |
| `/payment/process` | Anyone | Fake payment: check card format, then create a “transaction” record (success or decline for testing). |
| `/admin/*` | Admin only | Cities, theaters, movies, shows, seats, **bookings** (list all). |

There is also a **cron-style** endpoint: `POST /cron/release-expired-locks` — it releases seats that were locked or “partially reserved” but not paid before the lock time expired.

---

## Services (Backend Logic in Simple Words)

Think of each **service** as the “brain” for one area. Controllers just take the request and call the right service.

### 1. Auth service

- **Sign up:** Save email + hashed password + role (user/admin) in `users` table.
- **Login:** Find user by email, check password, give back a **JWT token**.
- **Me:** Using the token, return the current user’s info (no password).

So: **auth = who you are and proving it with a token.**

### 2. Movie service

- Get all movies from DB.
- (Admin can add movies via admin routes.)

**Movie service = list (and optionally create) movies.**

### 3. Theater service

- Get all theaters (name, location, city, etc.).
- (Admin can create theaters.)

**Theater service = list (and optionally create) theaters.**

### 4. City service

- Get all cities.
- (Admin can add cities.)

**City service = list (and optionally create) cities.**

### 5. Show service

- Get shows for a movie (with theater name, time, price).
- Get all shows (for admin).
- Create / cancel shows (admin).

**Show service = list/create/cancel shows (movie + theater + time + price).**

### 6. Seat management service (core for “50 requests”)

- **Get seats for a show:** List all seats and their status (available / locked / partially_reserved / booked).
- **Lock seats:** Call the database function `lock_seats_atomic` inside a transaction. That function uses **row-level locking** so only one request can “win” per seat.
- **Start payment:** In a transaction, check seats are still locked by this user, then set their status to **partially_reserved** (user is on payment page).
- **Release seats:** In a transaction, check seats are locked/partially_reserved by this user, then set them back to **available**.
- **Release expired locks:** Find seats that are locked or partially_reserved and past their expiry time, set them back to **available** (used by the cron endpoint).

**Seat service = “who has which seat, and in what state” — and it uses the DB to enforce that only one person can lock a seat.**

### 7. Booking service

- **Confirm booking:** In a transaction: check seats are still locked or partially_reserved by this user and not expired → set seats to **booked** → insert one row per seat in the **bookings** table (show, seat, user email, phone, booking code, amount, user_id if logged in).
- **My bookings:** For a user ID, return all their bookings (with movie, theater, show time, etc.).
- **All bookings (admin):** Return every booking with movie, theater, **seat number**, show date/time, user email, amount.

**Booking service = “save a booking after payment and list bookings for a user or for admin.”**

### 8. Payment service (fake gateway)

- **Process payment:** Check card number / expiry / CVV format. For testing, certain cards (e.g. ending in 2) are “declined”; others are “success.” On success, insert a row in **transactions** (user, amount, status, reference). No real money.

**Payment service = fake card check + recording a “transaction.”**

---

## Database (Main Tables, Simple Idea)

- **users** — Email, hashed password, role (user/admin).
- **movies** — Title, description, duration, poster, genre, etc.
- **theaters** — Name, location, city.
- **cities** — List of city names (for admin).
- **shows** — One row = one movie at one theater at one date/time (price, total_seats).
- **seats** — One row per seat per show: seat number, row, status (available / locked / partially_reserved / booked), who locked it, until when.
- **bookings** — One row per paid seat: show, seat, user email, phone, booking code, amount, user_id (if logged in).
- **transactions** — Fake payment records: amount, status, optional link to a booking.

So: **movies and theaters and shows describe what’s playing; seats say which chair is free/locked/booked; bookings are the confirmed, paid tickets.**

---

## The “50 Requests at Once” Problem and How We Solved It

### The problem

Imagine **50 people** click “Book this seat” at the **exact same time** for the **same seat**. We must ensure:

- Only **one** of them gets the seat.
- The other **49** get a clear “failed” (e.g. “seat already locked”).
- We **do not** use Redis or any external cache — only the **database**.

### How we solved it (in simple language)

1. **One source of truth:** The **seat row** in the database. Its **status** is either available, locked, partially_reserved, or booked. Whoever successfully changes that row “owns” the seat for that step.

2. **Row-level locking:** When we want to lock a seat, we don’t just read and then update. We run a **transaction** and inside it we use a special kind of read: **“SELECT … FOR UPDATE”**. That tells the database: “I’m going to update this row; block everyone else until I’m done.” So only one request at a time can “hold” that seat row.

3. **Atomic function:** The actual lock logic lives in a **PostgreSQL function** `lock_seats_atomic`. It:
   - Takes the seat IDs and a “session” (user or session ID).
   - For each seat, in one transaction: **SELECT … FOR UPDATE** (so only one transaction wins), then check if the seat is available (or locked but expired). If yes, update it to **locked** and set “locked by whom” and “until when.” If not, do nothing for that seat.
   - Return only the seats that were actually locked.

4. **What happens when 50 people hit at once:**
   - All 50 call the backend → all 50 run a transaction and call `lock_seats_atomic` for the **same** seat.
   - The database lets **one** transaction get the lock on that seat row; the other **49 wait**.
   - The first one updates the seat to **locked** and commits.
   - When the next one gets the lock, it sees the seat is already **locked** (and not expired), so it does **not** update it and the function returns “no seats could be locked.”
   - So we get **1 success** and **49 failures** — no double booking, and no Redis.

5. **Same idea elsewhere:** When we “start payment” (partially_reserved) or “release” or “confirm,” we again use transactions and **FOR UPDATE** where we need to change seat status, so only one request can change a given seat at a time.

So in one sentence: **We solved “50 requests at once” by letting the database serialize who can change each seat (using transactions and row-level locking), so only one person can lock/book a seat at a time.**

---

## Seat Lifecycle (Simple Flow)

A seat moves through these states:

1. **available** — Anyone can try to lock it.
2. **locked** — User selected it and clicked “Proceed to Payment.” Only that user (or session) can continue; lock expires after a few minutes if they don’t pay.
3. **partially_reserved** — User clicked Pay; we’re “holding” it while the fake payment runs. Still only that user can confirm or release.
4. **booked** — Payment done; a row was created in **bookings**. Seat is sold.

If payment fails or the user leaves, we **release** the seat (or the cron does when the lock expires): back to **available**.

So: **available → locked → partially_reserved → booked** (or back to **available** if we release or time out).

---

## After Payment: Why It Shows in Admin Bookings

When a user completes the fake payment:

1. Frontend calls **confirm** with the same seat IDs and session.
2. Backend **confirms**: in a transaction it checks seats are still locked/partially_reserved by that user, sets them to **booked**, and **inserts rows into the `bookings` table** (one per seat).
3. Admin goes to **Admin → Bookings** and the backend returns **all** rows from `bookings` (with movie, theater, seat number, show time, user email, amount).
4. So **every paid seat appears in Admin Bookings**. The admin can click **Refresh** to load the latest list.

---

## Summary Table

| Part | What it does in simple words |
|------|------------------------------|
| **Frontend** | Screens for movies → shows → seats → payment → confirmation; login/signup; admin panel; booking history. Calls backend API and keeps token + booking step in memory. |
| **Backend** | Receives API calls, uses **services** to read/write the DB, returns JSON. Enforces “only one person can lock a seat” using **transactions** and **row-level locking** in PostgreSQL. |
| **Auth** | Sign up, login, JWT token, “who am I.” |
| **Movies / Theaters / Cities / Shows** | List (and admin: create) movies, theaters, cities, shows. |
| **Seats** | List seats for a show; lock / partially_reserve / release / confirm using DB transactions and `lock_seats_atomic`. |
| **Booking** | After payment, write to `bookings`; list “my bookings” or “all bookings” (admin). |
| **Payment** | Fake card check and store a “transaction”; no real money. |
| **50 requests** | Handled in the **database**: one transaction at a time can change a seat (via **FOR UPDATE**), so only one user can lock/book that seat; the rest get a clear failure. No Redis. |

This is the full picture of what we built and how it works, in simple language.
