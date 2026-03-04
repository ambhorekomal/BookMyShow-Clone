/*
  # Postgres-only: Users table and transactions (no Supabase auth.users)

  Use this migration when using **plain PostgreSQL** instead of Supabase.
  Run after: 20260304165244_create_bookmyshow_schema.sql, 20260304165345_create_lock_seats_function.sql

  - users: id, email, password_hash, full_name, role ('user' | 'admin')
  - transactions: payment records, user_id references users
  - bookings: add user_id references users (nullable)
*/

-- Users table (replaces Supabase auth.users + profiles for this app)
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  full_name text,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at timestamptz DEFAULT now()
);

-- Transactions table for payment simulation
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid REFERENCES bookings(id) ON DELETE SET NULL,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  amount decimal(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  payment_reference text,
  created_at timestamptz DEFAULT now()
);

-- Add user_id to bookings (nullable; set when user is logged in)
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES users(id) ON DELETE SET NULL;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_booking ON transactions(booking_id);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);

-- Optional: create first admin user (change email and password before running)
-- INSERT INTO users (email, password_hash, full_name, role)
-- VALUES ('admin@example.com', '$2a$10$...', 'Admin', 'admin')
-- ON CONFLICT (email) DO NOTHING;
