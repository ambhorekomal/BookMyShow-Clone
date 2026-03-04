import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import {
  Film,
  Building2,
  Calendar,
  Armchair,
  Ticket,
  MapPin,
} from 'lucide-react';

type Tab = 'cities' | 'movies' | 'theaters' | 'shows' | 'seats' | 'bookings';

export function Admin() {
  const { user, profile, token } = useAuth();
  const [tab, setTab] = useState<Tab>('cities');
  const [cities, setCities] = useState<{ id: string; name: string }[]>([]);
  const [movies, setMovies] = useState<Record<string, string>[]>([]);
  const [theaters, setTheaters] = useState<Record<string, string>[]>([]);
  const [bookings, setBookings] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  function fetchBookings() {
    if (!token) return;
    setLoading(true);
    apiFetch('/admin/bookings', { accessToken: token })
      .then((data: Record<string, unknown>[]) => setBookings(Array.isArray(data) ? data : []))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (profile?.role !== 'admin' || !token) return;
    if (tab === 'bookings') {
      fetchBookings();
    }
    if (tab === 'cities') {
      apiFetch('/admin/cities', { accessToken: token })
        .then((data: { id: string; name: string }[]) => setCities(Array.isArray(data) ? data : []))
        .catch(() => setCities([]));
    }
  }, [profile?.role, token, tab]);

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-400">
        Please log in to access the admin panel.
      </div>
    );
  }

  if (profile?.role !== 'admin') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-400">
        Admin access required.
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'cities', label: 'Cities', icon: <MapPin size={18} /> },
    { id: 'theaters', label: 'Theaters', icon: <Building2 size={18} /> },
    { id: 'movies', label: 'Movies', icon: <Film size={18} /> },
    { id: 'shows', label: 'Shows', icon: <Calendar size={18} /> },
    { id: 'seats', label: 'Seats', icon: <Armchair size={18} /> },
    { id: 'bookings', label: 'Bookings', icon: <Ticket size={18} /> },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-white mb-2">Admin Dashboard</h1>
      <p className="text-slate-400 mb-6">Manage cities, theaters, movies, shows, and view bookings.</p>
      {message && (
        <div className="mb-4 bg-green-900/30 border border-green-600 text-green-200 px-4 py-2 rounded-lg">
          {message}
        </div>
      )}
      <div className="flex gap-2 mb-6 border-b border-slate-700 pb-4 flex-wrap">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              tab === t.id ? 'bg-red-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'bookings' && (
        <div className="bg-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-700/50 flex items-center justify-between">
            <span className="text-slate-300 text-sm">All paid bookings appear here. Use Refresh after a user completes payment.</span>
            <button
              type="button"
              onClick={fetchBookings}
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-slate-600 hover:bg-slate-500 text-white text-sm font-medium disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
          {loading && bookings.length === 0 ? (
            <div className="p-8 text-center text-slate-400">Loading...</div>
          ) : bookings.length === 0 ? (
            <div className="p-8 text-center text-slate-400">No bookings yet. After a user pays for a seat, the booking will show here.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-700 text-slate-200">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Movie</th>
                    <th className="px-4 py-3">Theater</th>
                    <th className="px-4 py-3">Seat</th>
                    <th className="px-4 py-3">Show</th>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Amount</th>
                  </tr>
                </thead>
                <tbody className="text-slate-300">
                  {bookings.map((b: Record<string, unknown>) => (
                    <tr key={String(b.id)} className="border-t border-slate-700">
                      <td className="px-4 py-3 font-mono">{String(b.booking_code)}</td>
                      <td className="px-4 py-3">{String(b.movie_title)}</td>
                      <td className="px-4 py-3">{String(b.theater_name)}</td>
                      <td className="px-4 py-3 font-medium">{String(b.seat_number)}</td>
                      <td className="px-4 py-3 text-sm">{b.show_date ? new Date(String(b.show_date)).toLocaleDateString() : ''} {b.show_time ? String(b.show_time).slice(0, 5) : ''}</td>
                      <td className="px-4 py-3 text-sm">{String(b.user_email || '—')}</td>
                      <td className="px-4 py-3">₹{b.amount_paid}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'cities' && (
        <CitiesTab token={token} cities={cities} setCities={setCities} onSuccess={() => setMessage('City added.')} setMessage={setMessage} />
      )}
      {tab === 'movies' && (
        <AddMovieForm token={token} onSuccess={() => setMessage('Movie added.')} setMessage={setMessage} />
      )}
      {tab === 'theaters' && (
        <AddTheaterForm token={token} onSuccess={() => setMessage('Theater created.')} setMessage={setMessage} />
      )}
      {tab === 'shows' && (
        <CreateShowForm token={token} onSuccess={() => setMessage('Show created.')} setMessage={setMessage} />
      )}
      {tab === 'seats' && (
        <CreateSeatsForm token={token} onSuccess={() => setMessage('Seats created.')} setMessage={setMessage} />
      )}
    </div>
  );
}

function CitiesTab({
  token,
  cities,
  setCities,
  onSuccess,
  setMessage,
}: {
  token?: string;
  cities: { id: string; name: string }[];
  setCities: (c: { id: string; name: string }[]) => void;
  onSuccess: () => void;
  setMessage: (m: string) => void;
}) {
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !name.trim()) return;
    setSubmitting(true);
    setMessage('');
    try {
      const city = await apiFetch('/admin/add-city', {
        method: 'POST',
        body: JSON.stringify({ name: name.trim() }),
        accessToken: token,
      });
      setCities([...cities, { id: city.id, name: city.name }]);
      setName('');
      onSuccess();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-slate-800 rounded-xl p-6">
      <h2 className="text-xl font-bold text-white mb-4">Cities</h2>
      <p className="text-slate-400 text-sm mb-4">Add cities where theaters are located. Use these when creating theaters.</p>
      <form onSubmit={submit} className="flex gap-2 mb-6">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="City name"
          className="flex-1 bg-slate-700 text-white rounded-lg px-4 py-2"
        />
        <button type="submit" disabled={submitting} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg disabled:opacity-50">
          {submitting ? 'Adding...' : 'Add City'}
        </button>
      </form>
      <div className="flex flex-wrap gap-2">
        {cities.length === 0 ? (
          <p className="text-slate-500">No cities yet. Add one above.</p>
        ) : (
          cities.map((c) => (
            <span key={c.id} className="bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg">
              {c.name}
            </span>
          ))
        )}
      </div>
    </div>
  );
}

function AddMovieForm({
  token,
  onSuccess,
  setMessage,
}: {
  token?: string;
  onSuccess: () => void;
  setMessage: (m: string) => void;
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    duration_minutes: 120,
    poster_url: 'https://images.pexels.com/photos/7991319/pexels-photo-7991319.jpeg',
    genre: 'Action',
    rating: 'PG-13',
    language: 'English',
  });
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSubmitting(true);
    setMessage('');
    try {
      await apiFetch('/admin/add-movie', {
        method: 'POST',
        body: JSON.stringify(form),
        accessToken: token,
      });
      onSuccess();
      setForm({ ...form, title: '', description: '' });
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-slate-800 rounded-xl p-6 max-w-lg">
      <h2 className="text-xl font-bold text-white mb-4">Add Movie</h2>
      <form onSubmit={submit} className="space-y-3">
        <input
          required
          placeholder="Title"
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <textarea
          placeholder="Description"
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <input
          type="number"
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.duration_minutes}
          onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
        />
        <input
          placeholder="Poster URL"
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.poster_url}
          onChange={(e) => setForm({ ...form, poster_url: e.target.value })}
        />
        <input
          placeholder="Genre"
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.genre}
          onChange={(e) => setForm({ ...form, genre: e.target.value })}
        />
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg disabled:opacity-50"
        >
          {submitting ? 'Adding...' : 'Add Movie'}
        </button>
      </form>
    </div>
  );
}

function AddTheaterForm({
  token,
  onSuccess,
  setMessage,
}: {
  token?: string;
  onSuccess: () => void;
  setMessage: (m: string) => void;
}) {
  const [form, setForm] = useState({ name: '', location: '', city: '', total_screens: 1 });
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSubmitting(true);
    setMessage('');
    try {
      await apiFetch('/admin/create-theater', {
        method: 'POST',
        body: JSON.stringify(form),
        accessToken: token,
      });
      onSuccess();
      setForm({ name: '', location: '', city: '', total_screens: 1 });
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-slate-800 rounded-xl p-6 max-w-lg">
      <h2 className="text-xl font-bold text-white mb-4">Create Theater</h2>
      <form onSubmit={submit} className="space-y-3">
        <input
          required
          placeholder="Name"
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          required
          placeholder="Location"
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.location}
          onChange={(e) => setForm({ ...form, location: e.target.value })}
        />
        <input
          required
          placeholder="City"
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.city}
          onChange={(e) => setForm({ ...form, city: e.target.value })}
        />
        <input
          type="number"
          min={1}
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.total_screens}
          onChange={(e) => setForm({ ...form, total_screens: Number(e.target.value) })}
        />
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg disabled:opacity-50"
        >
          {submitting ? 'Creating...' : 'Create Theater'}
        </button>
      </form>
    </div>
  );
}

function CreateShowForm({
  token,
  onSuccess,
  setMessage,
}: {
  token?: string;
  onSuccess: () => void;
  setMessage: (m: string) => void;
}) {
  const [movies, setMovies] = useState<{ id: string; title: string }[]>([]);
  const [theaters, setTheaters] = useState<{ id: string; name: string }[]>([]);
  const [form, setForm] = useState({
    movie_id: '',
    theater_id: '',
    screen_number: 1,
    show_date: new Date().toISOString().slice(0, 10),
    show_time: '18:00',
    price: 350,
    total_seats: 50,
  });
  const [submitting, setSubmitting] = useState(false);

  async function loadOptions() {
    if (!token) return;
    try {
      const [m, t] = await Promise.all([
        apiFetch('/movies', { accessToken: token }).catch(() => []),
        apiFetch('/theaters', { accessToken: token }).catch(() => []),
      ]);
      setMovies(Array.isArray(m) ? m : []);
      setTheaters(Array.isArray(t) ? t : []);
    } catch {
      //
    }
  }

  useEffect(() => {
    loadOptions();
  }, [token]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !form.movie_id || !form.theater_id) {
      setMessage('Select movie and theater');
      return;
    }
    setSubmitting(true);
    setMessage('');
    try {
      await apiFetch('/admin/create-show', {
        method: 'POST',
        body: JSON.stringify(form),
        accessToken: token,
      });
      onSuccess();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-slate-800 rounded-xl p-6 max-w-lg">
      <h2 className="text-xl font-bold text-white mb-4">Create Show</h2>
      <form onSubmit={submit} className="space-y-3">
        <select
          required
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.movie_id}
          onChange={(e) => setForm({ ...form, movie_id: e.target.value })}
        >
          <option value="">Select movie</option>
          {movies.map((m) => (
            <option key={m.id} value={m.id}>{m.title}</option>
          ))}
        </select>
        <select
          required
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.theater_id}
          onChange={(e) => setForm({ ...form, theater_id: e.target.value })}
        >
          <option value="">Select theater</option>
          {theaters.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          placeholder="Screen"
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.screen_number}
          onChange={(e) => setForm({ ...form, screen_number: Number(e.target.value) })}
        />
        <input
          type="date"
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.show_date}
          onChange={(e) => setForm({ ...form, show_date: e.target.value })}
        />
        <input
          type="time"
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.show_time}
          onChange={(e) => setForm({ ...form, show_time: e.target.value })}
        />
        <input
          type="number"
          min={0}
          step={0.01}
          placeholder="Price"
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
        />
        <input
          type="number"
          min={1}
          placeholder="Total seats"
          className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
          value={form.total_seats}
          onChange={(e) => setForm({ ...form, total_seats: Number(e.target.value) })}
        />
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg disabled:opacity-50"
        >
          {submitting ? 'Creating...' : 'Create Show'}
        </button>
      </form>
    </div>
  );
}

function CreateSeatsForm({
  token,
  onSuccess,
  setMessage,
}: {
  token?: string;
  onSuccess: () => void;
  setMessage: (m: string) => void;
}) {
  const [shows, setShows] = useState<{ id: string; movie_title: string; theater_name: string; show_date: string; show_time: string }[]>([]);
  const [showId, setShowId] = useState('');
  const [layout, setLayout] = useState({ total_seats: 50, seats_per_row: 10 });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;
    apiFetch('/admin/shows', { accessToken: token })
      .then((data: { id: string; movie_title: string; theater_name: string; show_date: string; show_time: string }[]) =>
        setShows(Array.isArray(data) ? data : [])
      )
      .catch(() => setShows([]));
  }, [token]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !showId) {
      setMessage('Select a show');
      return;
    }
    setSubmitting(true);
    setMessage('');
    try {
      await apiFetch(`/admin/create-seats/${showId.trim()}`, {
        method: 'POST',
        body: JSON.stringify(layout),
        accessToken: token,
      });
      onSuccess();
      setShowId('');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-slate-800 rounded-xl p-6 max-w-lg">
      <h2 className="text-xl font-bold text-white mb-4">Create Seats for Show</h2>
      <p className="text-slate-400 text-sm mb-4">Pick a show from the list. Seats are created only if that show has none yet.</p>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="block text-slate-300 mb-1 font-semibold">Select show</label>
          <select
            required
            className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
            value={showId}
            onChange={(e) => setShowId(e.target.value)}
          >
            <option value="">— Choose a show —</option>
            {shows.map((s) => (
              <option key={s.id} value={s.id}>
                {s.movie_title} — {s.theater_name} — {s.show_date} {s.show_time}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-slate-300 mb-1 font-semibold">Total seats</label>
          <input
            type="number"
            min={1}
            className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
            value={layout.total_seats}
            onChange={(e) => setLayout({ ...layout, total_seats: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className="block text-slate-300 mb-1 font-semibold">Seats per row</label>
          <input
            type="number"
            min={1}
            className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
            value={layout.seats_per_row}
            onChange={(e) => setLayout({ ...layout, seats_per_row: Number(e.target.value) })}
          />
        </div>
        <button
          type="submit"
          disabled={submitting || shows.length === 0}
          className="w-full bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg disabled:opacity-50"
        >
          {submitting ? 'Creating...' : 'Create Seats'}
        </button>
      </form>
      {shows.length === 0 && (
        <p className="text-amber-400 text-sm mt-2">No shows yet. Create one under the Shows tab first.</p>
      )}
    </div>
  );
}
