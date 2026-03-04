import { useEffect, useState } from 'react';
import { Film, Clock, Star } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useBooking } from '../context/BookingContext';
import type { Movie } from '../lib/types';

export function MovieList() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const { setSelectedMovie, setCurrentStep } = useBooking();

  useEffect(() => {
    fetchMovies();
  }, []);

  async function fetchMovies() {
    try {
      const data = await apiFetch('/movies');
      setMovies(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching movies:', error);
    } finally {
      setLoading(false);
    }
  }

  function handleMovieSelect(movie: Movie) {
    setSelectedMovie(movie);
    setCurrentStep('shows');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <Film className="text-red-500" size={40} />
            Now Showing
          </h1>
          <p className="text-slate-400 text-lg">Select a movie to book your tickets</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {movies.map((movie) => (
            <div
              key={movie.id}
              onClick={() => handleMovieSelect(movie)}
              className="group cursor-pointer bg-slate-800 rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105"
            >
              <div className="relative aspect-[2/3] overflow-hidden">
                <img
                  src={movie.poster_url}
                  alt={movie.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="absolute top-3 right-3 bg-red-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                  {movie.rating}
                </div>
              </div>

              <div className="p-4">
                <h3 className="text-white font-bold text-lg mb-2 line-clamp-1">{movie.title}</h3>
                <p className="text-slate-400 text-sm mb-3 line-clamp-2">{movie.description}</p>

                <div className="flex items-center gap-4 text-sm text-slate-400">
                  <div className="flex items-center gap-1">
                    <Clock size={16} />
                    <span>{movie.duration_minutes} min</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star size={16} className="text-yellow-500" />
                    <span>{movie.genre}</span>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-700">
                  <span className="text-slate-400 text-sm">{movie.language}</span>
                </div>

                <button className="mt-4 w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2 rounded-lg transition-colors duration-200">
                  Book Tickets
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
