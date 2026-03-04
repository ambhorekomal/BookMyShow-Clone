# Seat Locking Algorithm (Concurrency Control)

Concurrency is handled **without Redis**, using **database transactions and row-level locking** only.

## Lifecycle

```
available  →  locked  →  booked
              (5 min TTL)
```

- **available**: Seat can be locked by any user.
- **locked**: Seat is held for a user/session; must complete payment before `lock_expires_at` (e.g. 5 minutes).
- **booked**: Payment completed; seat is sold.

## Algorithm (in code)

When a user selects a seat and clicks "Proceed to Payment":

1. **BEGIN TRANSACTION**
2. **SELECT** seat rows **FOR UPDATE** (row-level lock). Other transactions blocking on the same row wait.
3. For each seat:
   - If `status = 'available'` OR (`status = 'locked'` AND `lock_expires_at < NOW()`):
     - **UPDATE** seat SET `status = 'locked'`, `locked_by = <user/session id>`, `locked_at = NOW()`, `lock_expires_at = NOW() + 5 min`
   - Else:
     - Do not update; seat is already booked or locked by someone else.
4. **COMMIT** — release row locks.

So when 50 concurrent requests try to lock the **same** seat:

- Only one transaction acquires the row lock first and updates the row to `locked`.
- The other 49 eventually get the lock, see `status = 'locked'` (and not expired for them), and do not update. The RPC returns an error so the API responds with "Seat already booked" or similar.
- **Result: 1 success, 49 failures.**

## Where it’s implemented

- **Postgres:** `lock_seats_atomic(seat_ids, session_id, locked_at_time, lock_expires_at_time)` in `supabase/migrations/20260304165345_create_lock_seats_function.sql` uses `SELECT ... FOR UPDATE` and updates only when status is available or lock expired.
- **Backend:** `backend/src/services/seatManagementService.js` runs this RPC inside a transaction (`BEGIN` / `COMMIT` / `ROLLBACK`) so the function’s locks are committed atomically.

## Lock expiry

If the user does not complete payment within 5 minutes:

- A **cron job** (or scheduled call) hits `POST /cron/release-expired-locks`, which runs `releaseExpiredLocks()` and sets seats with `status = 'locked'` and `lock_expires_at < NOW()` back to `available`, clearing `locked_by`, `locked_at`, `lock_expires_at`.

## Payment success / failure

- **Payment succeeds:** Booking service updates seat to `status = 'booked'` and clears lock fields; transaction and booking records are created.
- **Payment fails:** Seat remains `locked` until either the user retries (same lock) or the lock expires and the cron releases it.
