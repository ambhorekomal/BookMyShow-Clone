#!/usr/bin/env python3
"""
Selenium + concurrency test: 50 users trying to book the same seat at once.

1. Selenium opens the app, navigates to seat map, gets one available seat ID from the UI.
2. Runs 50 concurrent lock-seat API requests (different session IDs).
3. Asserts exactly 1 success, 49 failures (database-driven locking, no Redis).

Usage:
  pip install selenium webdriver-manager requests
  # Start backend (port 3001) and frontend (port 5173) first.
  python scripts/concurrent_booking_selenium.py

Env:
  FRONTEND_URL=http://localhost:5173  (default)
  BACKEND_URL=http://localhost:3001   (default)
"""

import os
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

import requests
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait
from webdriver_manager.chrome import ChromeDriverManager

FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:5173")
BACKEND_URL = os.environ.get("BACKEND_URL", "http://localhost:3001")
CONCURRENT_REQUESTS = 50


def get_seat_and_show_id_via_selenium():
    """Use Selenium to open the app, go to seat map, and return (show_id, seat_id) from the UI."""
    options = Options()
    options.add_argument("--headless")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--disable-gpu")

    driver = webdriver.Chrome(service=Service(ChromeDriverManager().install()), options=options)
    try:
        driver.get(FRONTEND_URL)
        wait = WebDriverWait(driver, 15)

        # Click first movie card (div with cursor-pointer that contains "Book Tickets")
        movie_card = wait.until(
            EC.element_to_be_clickable((By.CSS_SELECTOR, "div.cursor-pointer"))
        )
        driver.execute_script("arguments[0].click();", movie_card)
        time.sleep(1.5)

        # Click first show time button (in the shows grid)
        show_btn = wait.until(
            EC.element_to_be_clickable((By.CSS_SELECTOR, ".bg-slate-800 button.bg-slate-700"))
        )
        driver.execute_script("arguments[0].click();", show_btn)
        time.sleep(1.5)

        # Wait for seat map and get show_id
        container = wait.until(
            EC.presence_of_element_located((By.CSS_SELECTOR, "[data-page='seat-map']"))
        )
        show_id = (container.get_attribute("data-show-id") or "").strip()

        # First available seat button
        seat_btn = wait.until(
            EC.presence_of_element_located((By.CSS_SELECTOR, "button[data-seat-id][data-status='available']"))
        )
        seat_id = (seat_btn.get_attribute("data-seat-id") or "").strip()

        if not show_id or not seat_id:
            raise RuntimeError(f"Could not get show_id or seat_id from UI (show_id={show_id!r}, seat_id={seat_id!r})")
        return show_id, seat_id
    finally:
        driver.quit()


def get_seat_id_via_api():
    """Fallback: get first available seat and show from backend API (no browser)."""
    r = requests.get(f"{BACKEND_URL}/movies", timeout=10)
    r.raise_for_status()
    movies = r.json()
    if not movies:
        raise RuntimeError("No movies found")
    r = requests.get(f"{BACKEND_URL}/shows/{movies[0]['id']}", timeout=10)
    r.raise_for_status()
    shows = r.json()
    if not shows:
        raise RuntimeError("No shows found")
    show_id = shows[0]["id"]
    r = requests.get(f"{BACKEND_URL}/seats/{show_id}", timeout=10)
    r.raise_for_status()
    seats = r.json()
    avail = next((s for s in seats if s.get("status") == "available"), None)
    if not avail:
        raise RuntimeError("No available seat found")
    return show_id, avail["id"]


def try_lock_seat(seat_id: str, session_id: str, index: int) -> dict:
    """Single lock-seat API call. Returns dict with success, index, status."""
    try:
        resp = requests.post(
            f"{BACKEND_URL}/booking/lock-seat",
            json={"seatIds": [seat_id], "lockOwnerId": session_id, "sessionId": session_id},
            headers={"Content-Type": "application/json"},
            timeout=10,
        )
        return {
            "index": index,
            "success": resp.status_code == 200,
            "status": resp.status_code,
        }
    except Exception as e:
        return {"index": index, "success": False, "error": str(e)}


def main():
    import uuid

    print("Concurrent seat booking test (50 users, 1 seat)")
    print(f"  Frontend: {FRONTEND_URL}")
    print(f"  Backend:  {BACKEND_URL}")
    print()

    # Get seat ID: try Selenium first, then API
    try:
        print("Opening app in browser (headless) to get seat and show IDs...")
        show_id, seat_id = get_seat_and_show_id_via_selenium()
        print(f"  (from UI) show_id={show_id[:8]}... seat_id={seat_id[:8]}...")
    except Exception as e:
        print(f"  Selenium failed: {e}. Using API fallback.")
        show_id, seat_id = get_seat_id_via_api()
        print(f"  (from API) show_id={show_id[:8]}... seat_id={seat_id[:8]}...")

    print(f"\nSending {CONCURRENT_REQUESTS} concurrent lock requests for the same seat...")
    session_ids = [str(uuid.uuid4()) for _ in range(CONCURRENT_REQUESTS)]

    results = []
    with ThreadPoolExecutor(max_workers=CONCURRENT_REQUESTS) as executor:
        futures = {
            executor.submit(try_lock_seat, seat_id, sid, i): i
            for i, sid in enumerate(session_ids)
        }
        for future in as_completed(futures):
            results.append(future.result())

    succeeded = [r for r in results if r.get("success")]
    failed = [r for r in results if not r.get("success")]

    print(f"\nResults: {len(succeeded)} succeeded, {len(failed)} failed")

    if len(succeeded) == 1 and len(failed) == CONCURRENT_REQUESTS - 1:
        print("\n✓ PASS: Exactly 1 user locked the seat, 49 failed (concurrency safe).")
        return 0
    print("\n✗ FAIL: Expected 1 success and 49 failures.")
    if len(succeeded) > 1:
        print("  Multiple users locked the same seat — possible race condition.")
    return 1


if __name__ == "__main__":
    exit(main())
