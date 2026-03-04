# Database Schema

## Tables

### profiles
| Column     | Type      | Description                    |
|-----------|-----------|--------------------------------|
| id        | uuid (PK) | References auth.users(id)      |
| email     | text      | User email                     |
| full_name | text      | Display name                   |
| role      | text      | 'user' \| 'admin'              |
| created_at| timestamptz |                            |
| updated_at| timestamptz |                            |

### movies
| Column            | Type      |
|-------------------|-----------|
| id                | uuid (PK) |
| title             | text      |
| description       | text      |
| duration_minutes  | integer   |
| poster_url        | text      |
| genre             | text      |
| rating            | text      |
| language          | text      |
| created_at        | timestamptz |

### theaters
| Column        | Type      |
|---------------|-----------|
| id            | uuid (PK) |
| name          | text      |
| location      | text      |
| city          | text      |
| total_screens | integer   |
| created_at    | timestamptz |

### shows
| Column        | Type      |
|---------------|-----------|
| id            | uuid (PK) |
| movie_id      | uuid (FK movies) |
| theater_id    | uuid (FK theaters) |
| screen_number | integer   |
| show_date     | date      |
| show_time     | time      |
| price         | decimal   |
| total_seats   | integer   |
| created_at    | timestamptz |

### seats
| Column         | Type      | Description                          |
|----------------|-----------|--------------------------------------|
| id             | uuid (PK) |                                      |
| show_id        | uuid (FK shows) |                              |
| seat_number    | text      | e.g. A1, B2                          |
| row_label      | text      | A, B, C…                             |
| seat_index     | integer   | Position in row                     |
| status         | text      | **'available' \| 'locked' \| 'booked'** |
| locked_by      | uuid      | User/session who locked              |
| locked_at      | timestamptz | When locked                       |
| lock_expires_at| timestamptz | Expiry (e.g. 5 min)               |
| created_at     | timestamptz |                                    |

**Seat lifecycle:** available → locked → booked. Locks expire after 5 minutes if not confirmed.

### bookings
| Column         | Type      |
|----------------|-----------|
| id             | uuid (PK) |
| show_id        | uuid (FK shows) |
| seat_id        | uuid (FK seats) |
| user_email     | text      |
| user_phone     | text      |
| user_id        | uuid (FK auth.users, nullable) |
| booking_code   | text (unique) |
| payment_status | text      |
| amount_paid    | decimal   |
| booked_at      | timestamptz |
| created_at     | timestamptz |

### transactions
| Column            | Type      |
|-------------------|-----------|
| id                | uuid (PK) |
| booking_id        | uuid (FK bookings, nullable) |
| user_id           | uuid (FK auth.users, nullable) |
| amount            | decimal   |
| status            | text      |
| payment_reference | text      |
| created_at        | timestamptz |
