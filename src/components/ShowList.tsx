import { useEffect, useState } from 'react';
import { MapPin, Calendar, Clock, ArrowLeft } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useBooking } from '../context/BookingContext';
import type { Show } from '../lib/types';

export function ShowList() {
  const [shows, setShows] = useState<Show[]>([]);
  const [loading, setLoading] = useState(true);
  const { selectedMovie, setSelectedShow, setCurrentStep } = useBooking();

  useEffect(() => {
    if (selectedMovie) {
      fetchShows();
    }
  }, [selectedMovie]);

  async function fetchShows() {
    if (!selectedMovie) return;

    try {
      const data = await apiFetch(`/shows/${selectedMovie.id}`);
      setShows(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching shows:', error);
    } finally {
      setLoading(false);
    }
  }

  function handleShowSelect(show: Show) {
    setSelectedShow(show);
    setCurrentStep('seats');
  }

  function handleBack() {
    setCurrentStep('movies');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  const groupedShows = shows.reduce((acc, show) => {
    const theaterKey = show.theater_id || '';
    if (!acc[theaterKey]) {
      acc[theaterKey] = {
        theater: {
          id: show.theater_id,
          name: show.theater_name || 'Theater',
          location: show.theater_location || '',
          city: show.city || '',
        },
        shows: [],
      };
    }
    acc[theaterKey].shows.push(show);
    return acc;
  }, {} as Record<string, { theater: { id: string; name: string; location: string; city: string }; shows: Show[] }>);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={handleBack}
          className="mb-6 flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={20} />
          Back to Movies
        </button>

        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">{selectedMovie?.title}</h1>
          <div className="flex items-center gap-4 text-slate-400">
            <span className="flex items-center gap-1">
              <Calendar size={18} />
              {selectedMovie?.genre}
            </span>
            <span className="flex items-center gap-1">
              <Clock size={18} />
              {selectedMovie?.duration_minutes} min
            </span>
            <span className="bg-red-600 text-white px-3 py-1 rounded text-sm">
              {selectedMovie?.rating}
            </span>
          </div>
        </div>

        {Object.values(groupedShows).length === 0 ? (
          <div className="text-center py-16">
            <p className="text-slate-400 text-lg">No shows available for this movie</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.values(groupedShows).map(({ theater, shows: theaterShows }) => (
              <div key={theater?.id} className="bg-slate-800 rounded-xl p-6 shadow-lg">
                <div className="mb-4">
                  <h3 className="text-white font-bold text-xl mb-1">{theater?.name}</h3>
                  <p className="text-slate-400 flex items-center gap-1">
                    <MapPin size={16} />
                    {theater?.location}, {theater?.city}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {theaterShows.map((show) => (
                    <button
                      key={show.id}
                      onClick={() => handleShowSelect(show)}
                      className="bg-slate-700 hover:bg-red-600 text-white rounded-lg p-4 transition-all duration-200 hover:scale-105 hover:shadow-lg"
                    >
                      <div className="text-lg font-bold">
                        {new Date(`2000-01-01T${show.show_time}`).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true,
                        })}
                      </div>
                      <div className="text-sm text-slate-300 mt-1">₹{show.price}</div>
                      <div className="text-xs text-slate-400 mt-1">
                        Screen {show.screen_number}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
