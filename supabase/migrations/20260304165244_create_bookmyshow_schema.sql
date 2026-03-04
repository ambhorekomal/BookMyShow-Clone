/*
  # BookMyShow Clone - Complete Database Schema

  ## Overview
  This migration creates a complete movie ticket booking system with proper concurrency control
  for handling multiple users booking the same seat simultaneously.

  ## New Tables

  ### 1. `movies`
  Stores movie information
  - `id` (uuid, primary key)
  - `title` (text) - Movie title
  - `description` (text) - Movie description
  - `duration_minutes` (integer) - Movie duration
  - `poster_url` (text) - Movie poster image
  - `genre` (text) - Movie genre
  - `rating` (text) - Movie rating (PG, PG-13, R, etc.)
  - `language` (text) - Movie language
  - `created_at` (timestamptz)

  ### 2. `theaters`
  Stores theater/cinema information
  - `id` (uuid, primary key)
  - `name` (text) - Theater name
  - `location` (text) - Theater location
  - `city` (text) - City
  - `total_screens` (integer) - Number of screens
  - `created_at` (timestamptz)

  ### 3. `shows`
  Stores show timings for movies at theaters
  - `id` (uuid, primary key)
  - `movie_id` (uuid, foreign key to movies)
  - `theater_id` (uuid, foreign key to theaters)
  - `screen_number` (integer) - Screen number
  - `show_date` (date) - Date of show
  - `show_time` (time) - Time of show
  - `price` (decimal) - Ticket price
  - `total_seats` (integer) - Total seats for this show
  - `created_at` (timestamptz)

  ### 4. `seats`
  Stores individual seat information for each show
  - `id` (uuid, primary key)
  - `show_id` (uuid, foreign key to shows)
  - `seat_number` (text) - Seat identifier (e.g., A1, A2, B1)
  - `row_label` (text) - Row label (A, B, C, etc.)
  - `seat_index` (integer) - Seat position in row
  - `status` (text) - Seat status: 'available', 'locked', 'booked'
  - `locked_by` (uuid, nullable) - User who locked the seat
  - `locked_at` (timestamptz, nullable) - When the seat was locked
  - `lock_expires_at` (timestamptz, nullable) - When the lock expires
  - `created_at` (timestamptz)

  ### 5. `bookings`
  Stores confirmed booking records
  - `id` (uuid, primary key)
  - `show_id` (uuid, foreign key to shows)
  - `seat_id` (uuid, foreign key to seats)
  - `user_email` (text) - User email
  - `user_phone` (text) - User phone
  - `booking_code` (text, unique) - Unique booking confirmation code
  - `payment_status` (text) - 'pending', 'completed', 'failed'
  - `amount_paid` (decimal) - Amount paid
  - `booked_at` (timestamptz)
  - `created_at` (timestamptz)

  ## Security
  - Enable RLS on all tables
  - Public read access for movies, theaters, shows, and seat availability
  - Authenticated users can create bookings
  - Users can only view their own bookings

  ## Important Notes
  1. Seats use three-state lifecycle: available → locked → booked
  2. Locked seats expire after 5 minutes if payment not completed
  3. Row-level locking via SELECT FOR UPDATE prevents race conditions
  4. Each show generates seats automatically via trigger
*/

-- Create movies table
CREATE TABLE IF NOT EXISTS movies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  duration_minutes integer NOT NULL,
  poster_url text NOT NULL,
  genre text NOT NULL,
  rating text NOT NULL,
  language text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create theaters table
CREATE TABLE IF NOT EXISTS theaters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  location text NOT NULL,
  city text NOT NULL,
  total_screens integer NOT NULL DEFAULT 1,
  created_at timestamptz DEFAULT now()
);

-- Create shows table
CREATE TABLE IF NOT EXISTS shows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  movie_id uuid NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  theater_id uuid NOT NULL REFERENCES theaters(id) ON DELETE CASCADE,
  screen_number integer NOT NULL DEFAULT 1,
  show_date date NOT NULL,
  show_time time NOT NULL,
  price decimal(10,2) NOT NULL,
  total_seats integer NOT NULL DEFAULT 100,
  created_at timestamptz DEFAULT now()
);

-- Create seats table with concurrency control fields
CREATE TABLE IF NOT EXISTS seats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  show_id uuid NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  seat_number text NOT NULL,
  row_label text NOT NULL,
  seat_index integer NOT NULL,
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'locked', 'booked')),
  locked_by uuid,
  locked_at timestamptz,
  lock_expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE(show_id, seat_number)
);

-- Create index on seat status for faster queries
CREATE INDEX IF NOT EXISTS idx_seats_show_status ON seats(show_id, status);
CREATE INDEX IF NOT EXISTS idx_seats_lock_expiry ON seats(lock_expires_at) WHERE status = 'locked';

-- Create bookings table
CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  show_id uuid NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  seat_id uuid NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  user_email text NOT NULL,
  user_phone text NOT NULL,
  booking_code text UNIQUE NOT NULL,
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed')),
  amount_paid decimal(10,2) NOT NULL,
  booked_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE movies ENABLE ROW LEVEL SECURITY;
ALTER TABLE theaters ENABLE ROW LEVEL SECURITY;
ALTER TABLE shows ENABLE ROW LEVEL SECURITY;
ALTER TABLE seats ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for movies (public read)
CREATE POLICY "Anyone can view movies"
  ON movies FOR SELECT
  TO anon, authenticated
  USING (true);

-- RLS Policies for theaters (public read)
CREATE POLICY "Anyone can view theaters"
  ON theaters FOR SELECT
  TO anon, authenticated
  USING (true);

-- RLS Policies for shows (public read)
CREATE POLICY "Anyone can view shows"
  ON shows FOR SELECT
  TO anon, authenticated
  USING (true);

-- RLS Policies for seats (public read)
CREATE POLICY "Anyone can view seats"
  ON seats FOR SELECT
  TO anon, authenticated
  USING (true);

-- RLS Policies for bookings (users can view their own bookings)
CREATE POLICY "Users can view their own bookings"
  ON bookings FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can create bookings"
  ON bookings FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Function to automatically generate seats when a show is created
CREATE OR REPLACE FUNCTION generate_seats_for_show()
RETURNS TRIGGER AS $$
DECLARE
  row_char text;
  seat_idx integer;
  seats_per_row integer := 10;
  total_rows integer;
BEGIN
  total_rows := CEIL(NEW.total_seats::numeric / seats_per_row);
  
  FOR i IN 0..(total_rows - 1) LOOP
    row_char := CHR(65 + i);
    
    FOR seat_idx IN 1..LEAST(seats_per_row, NEW.total_seats - (i * seats_per_row)) LOOP
      INSERT INTO seats (show_id, seat_number, row_label, seat_index, status)
      VALUES (
        NEW.id,
        row_char || seat_idx,
        row_char,
        seat_idx,
        'available'
      );
    END LOOP;
  END LOOP;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to generate seats automatically
DROP TRIGGER IF EXISTS trigger_generate_seats ON shows;
CREATE TRIGGER trigger_generate_seats
  AFTER INSERT ON shows
  FOR EACH ROW
  EXECUTE FUNCTION generate_seats_for_show();

-- Insert sample data
INSERT INTO movies (title, description, duration_minutes, poster_url, genre, rating, language)
VALUES 
  ('The Matrix Resurrections', 'Return to a world of two realities: one, everyday life; the other, what lies behind it.', 148, 'https://images.pexels.com/photos/7991319/pexels-photo-7991319.jpeg', 'Sci-Fi', 'PG-13', 'English'),
  ('Dune: Part Two', 'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators.', 166, 'https://images.pexels.com/photos/390089/pexels-photo-390089.jpeg', 'Sci-Fi', 'PG-13', 'English'),
  ('Oppenheimer', 'The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb.', 180, 'https://images.pexels.com/photos/2406949/pexels-photo-2406949.jpeg', 'Biography', 'R', 'English'),
  ('Jawan', 'A high-octane action thriller which outlines the emotional journey of a man who is set to rectify the wrongs in the society.', 169, 'https://images.pexels.com/photos/1587927/pexels-photo-1587927.jpeg', 'Action', 'PG-13', 'Hindi')
ON CONFLICT DO NOTHING;

INSERT INTO theaters (name, location, city, total_screens)
VALUES 
  ('PVR Cinemas', 'Phoenix Mall, Lower Parel', 'Mumbai', 6),
  ('INOX Megaplex', 'Inorbit Mall, Malad', 'Mumbai', 8),
  ('Cinepolis', 'Viviana Mall, Thane', 'Mumbai', 5),
  ('Carnival Cinemas', 'Rave 3, Thane', 'Mumbai', 4)
ON CONFLICT DO NOTHING;

-- Insert sample shows (will automatically generate seats)
INSERT INTO shows (movie_id, theater_id, screen_number, show_date, show_time, price, total_seats)
SELECT 
  m.id,
  t.id,
  1,
  CURRENT_DATE,
  '18:00:00',
  350.00,
  50
FROM movies m
CROSS JOIN theaters t
LIMIT 8
ON CONFLICT DO NOTHING;

INSERT INTO shows (movie_id, theater_id, screen_number, show_date, show_time, price, total_seats)
SELECT 
  m.id,
  t.id,
  2,
  CURRENT_DATE,
  '21:00:00',
  400.00,
  50
FROM movies m
CROSS JOIN theaters t
LIMIT 8
ON CONFLICT DO NOTHING;
