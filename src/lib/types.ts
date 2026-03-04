export interface Movie {
  id: string;
  title: string;
  description: string;
  duration_minutes: number;
  poster_url: string;
  genre: string;
  rating: string;
  language: string;
  created_at: string;
}

export interface Theater {
  id: string;
  name: string;
  location: string;
  city: string;
  total_screens: number;
  created_at: string;
}

export interface Show {
  id: string;
  movie_id: string;
  theater_id: string;
  screen_number: number;
  show_date: string;
  show_time: string;
  price: number;
  total_seats: number;
  created_at: string;
  theater_name?: string;
  theater_location?: string;
  city?: string;
  theaters?: Theater;
  movies?: Movie;
}

export interface Seat {
  id: string;
  show_id: string;
  seat_number: string;
  row_label: string;
  seat_index: number;
  status: 'available' | 'locked' | 'booked';
  locked_by: string | null;
  locked_at: string | null;
  lock_expires_at: string | null;
  created_at: string;
}

export interface Booking {
  id: string;
  show_id: string;
  seat_id: string;
  user_email: string;
  user_phone: string;
  booking_code: string;
  payment_status: string;
  amount_paid: number;
  booked_at: string;
  created_at: string;
}
