import { createContext, useContext, useState, ReactNode } from 'react';
import type { Movie, Show, Seat } from '../lib/types';

interface BookingContextType {
  selectedMovie: Movie | null;
  setSelectedMovie: (movie: Movie | null) => void;
  selectedShow: Show | null;
  setSelectedShow: (show: Show | null) => void;
  selectedSeats: Seat[];
  setSelectedSeats: (seats: Seat[]) => void;
  sessionId: string;
  currentStep: 'movies' | 'shows' | 'seats' | 'payment' | 'confirmation';
  setCurrentStep: (step: 'movies' | 'shows' | 'seats' | 'payment' | 'confirmation') => void;
  resetBooking: () => void;
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

function generateSessionId(): string {
  return crypto.randomUUID();
}

export function BookingProvider({ children }: { children: ReactNode }) {
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [selectedShow, setSelectedShow] = useState<Show | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<Seat[]>([]);
  const [sessionId] = useState<string>(generateSessionId());
  const [currentStep, setCurrentStep] = useState<'movies' | 'shows' | 'seats' | 'payment' | 'confirmation'>('movies');

  const resetBooking = () => {
    setSelectedMovie(null);
    setSelectedShow(null);
    setSelectedSeats([]);
    setCurrentStep('movies');
  };

  return (
    <BookingContext.Provider
      value={{
        selectedMovie,
        setSelectedMovie,
        selectedShow,
        setSelectedShow,
        selectedSeats,
        setSelectedSeats,
        sessionId,
        currentStep,
        setCurrentStep,
        resetBooking,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const context = useContext(BookingContext);
  if (context === undefined) {
    throw new Error('useBooking must be used within a BookingProvider');
  }
  return context;
}
