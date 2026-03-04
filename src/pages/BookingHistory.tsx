import { useEffect, useState } from 'react';
import { Ticket, Calendar, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

interface BookingRow {
  id: string;
  booking_code: string;
  show_date: string;
  show_time: string;
  movie_title: string;
  theater_name: string;
  amount_paid: string;
  booked_at: string;
}

export function BookingHistory() {
  const { user, token } = useAuth();
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    apiFetch('/booking/my-bookings', { accessToken: token })
      .then((data: BookingRow[]) => setBookings(Array.isArray(data) ? data : []))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, [user, token]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Please log in to view your bookings.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-white mb-6 flex items-center gap-2">
        <Ticket className="text-red-500" />
        My Bookings
      </h1>
      {bookings.length === 0 ? (
        <div className="bg-slate-800 rounded-xl p-8 text-center text-slate-400">
          You have no bookings yet. Book your first ticket from the home page.
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="bg-slate-800 rounded-xl p-6 border border-slate-700"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-white font-bold text-lg">{b.movie_title}</h3>
                  <p className="text-slate-400 flex items-center gap-1 mt-1">
                    <MapPin size={14} />
                    {b.theater_name}
                  </p>
                  <p className="text-slate-400 flex items-center gap-1 mt-1">
                    <Calendar size={14} />
                    {new Date(b.show_date).toLocaleDateString()} at{' '}
                    {new Date(`2000-01-01T${b.show_time}`).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <span className="bg-red-600/20 text-red-400 px-3 py-1 rounded text-sm font-mono">
                    {b.booking_code}
                  </span>
                  <p className="text-white font-semibold mt-2">₹{b.amount_paid}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
