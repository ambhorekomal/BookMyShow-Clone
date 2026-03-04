/**
 * Concurrency test: Simulates 50 concurrent users trying to book the same seat.
 * Expected: 1 booking succeeds, 49 fail (seat already locked).
 *
 * Usage:
 *   node scripts/concurrent-booking-test.js
 *
 * Set env BASE_URL (e.g. http://localhost:3001) and optionally SEAT_ID (uuid of a seat).
 * If SEAT_ID is not set, the script will fetch the first available seat from the first show.
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:3001';
const CONCURRENT_REQUESTS = 50;

function randomUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

async function getOneSeatId() {
  const moviesRes = await fetch(`${BASE_URL}/movies`);
  if (!moviesRes.ok) throw new Error('Failed to fetch movies');
  const movies = await moviesRes.json();
  if (!movies.length) throw new Error('No movies found');
  const showsRes = await fetch(`${BASE_URL}/shows/${movies[0].id}`);
  if (!showsRes.ok) throw new Error('Failed to fetch shows');
  const shows = await showsRes.json();
  if (!shows.length) throw new Error('No shows found');
  const seatsRes = await fetch(`${BASE_URL}/seats/${shows[0].id}`);
  if (!seatsRes.ok) throw new Error('Failed to fetch seats');
  const seats = await seatsRes.json();
  const available = seats.find((s) => s.status === 'available');
  if (!available) throw new Error('No available seat found for this show');
  return available.id;
}

async function tryLockSeat(seatId, lockOwnerId, requestIndex) {
  const start = Date.now();
  try {
    const res = await fetch(`${BASE_URL}/booking/lock-seat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        seatIds: [seatId],
        lockOwnerId,
        sessionId: lockOwnerId,
      }),
    });
    const data = await res.json().catch(() => ({}));
    const elapsed = Date.now() - start;
    return {
      index: requestIndex,
      success: res.ok,
      status: res.status,
      elapsed,
      data,
    };
  } catch (err) {
    return {
      index: requestIndex,
      success: false,
      error: err.message,
    };
  }
}

async function main() {
  const seatId = process.env.SEAT_ID || (await getOneSeatId());
  console.log('Target seat ID:', seatId);
  console.log('Sending', CONCURRENT_REQUESTS, 'concurrent lock requests...\n');

  const lockOwnerIds = Array.from({ length: CONCURRENT_REQUESTS }, () => randomUUID());
  const promises = lockOwnerIds.map((id, i) => tryLockSeat(seatId, id, i));
  const results = await Promise.all(promises);

  const succeeded = results.filter((r) => r.success);
  const failed = results.filter((r) => !r.success);

  console.log('Results:');
  console.log('  Succeeded:', succeeded.length);
  console.log('  Failed:', failed.length);

  if (succeeded.length === 1 && failed.length === 49) {
    console.log('\n✓ PASS: Exactly 1 booking succeeded, 49 failed (concurrency safe).');
  } else {
    console.log('\n✗ UNEXPECTED: Expected 1 success and 49 failures.');
    if (succeeded.length > 1) {
      console.log('  Multiple locks were acquired for the same seat - race condition possible.');
    }
  }

  process.exit(succeeded.length === 1 && failed.length === 49 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
