import { useEffect, useState } from 'react';
import { ArrowLeft, Armchair, Check } from 'lucide-react';
import { useBooking } from '../context/BookingContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import type { Seat } from '../lib/types';

export function SeatMap() {
  const [seats, setSeats] = useState<Seat[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [locking, setLocking] = useState(false);
  const { selectedShow, setCurrentStep, sessionId, setSelectedSeats } = useBooking();
  const { user, token } = useAuth();
  const lockOwnerId = user?.id ?? sessionId;

  useEffect(() => {
    if (selectedShow) {
      fetchSeats();
      const interval = setInterval(fetchSeats, 3000);
      return () => clearInterval(interval);
    }
  }, [selectedShow]);

  async function fetchSeats() {
    if (!selectedShow) return;

    try {
      const data = await apiFetch(`/seats/${selectedShow.id}`);
      setSeats(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching seats:', error);
    } finally {
      setLoading(false);
    }
  }

  function handleSeatClick(seat: Seat) {
    if (seat.status === 'booked') return;
    if ((seat.status === 'locked' || seat.status === 'partially_reserved') && seat.locked_by !== lockOwnerId) return;

    setSelectedSeatIds((prev) => {
      if (prev.includes(seat.id)) {
        return prev.filter((id) => id !== seat.id);
      } else {
        return [...prev, seat.id];
      }
    });
  }

  async function handleProceedToPayment() {
    if (selectedSeatIds.length === 0) return;

    setLocking(true);
    try {
      await apiFetch('/booking/lock-seat', {
        method: 'POST',
        body: JSON.stringify({
          seatIds: selectedSeatIds,
          lockOwnerId,
          sessionId,
        }),
        accessToken: token,
      });
      const lockedSeats = seats.filter((seat) => selectedSeatIds.includes(seat.id));
      setSelectedSeats(lockedSeats);
      setCurrentStep('payment');
    } catch (error) {
      console.error('Error locking seats:', error);
      alert(error instanceof Error ? error.message : 'An error occurred while locking seats. Please try again.');
      setSelectedSeatIds([]);
      fetchSeats();
    } finally {
      setLocking(false);
    }
  }

  function handleBack() {
    setCurrentStep('shows');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  const seatsByRow = seats.reduce((acc, seat) => {
    if (!acc[seat.row_label]) {
      acc[seat.row_label] = [];
    }
    acc[seat.row_label].push(seat);
    return acc;
  }, {} as Record<string, Seat[]>);

  const totalPrice = selectedSeatIds.length * (selectedShow?.price || 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900" data-page="seat-map" data-show-id={selectedShow?.id ?? ''}>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <button
          onClick={handleBack}
          className="mb-6 flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={20} />
          Back to Shows
        </button>

        <div className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <h1 className="text-3xl font-bold text-white">Select Your Seats</h1>
            <button
              type="button"
              onClick={() => {
                const availableIds = seats.filter((s) => s.status === 'available').map((s) => s.id);
                if (availableIds.length === 0) return;
                setSelectedSeatIds((prev) => {
                  const combined = new Set([...prev, ...availableIds]);
                  return Array.from(combined);
                });
              }}
              className="px-4 py-2 rounded-lg bg-slate-600 hover:bg-slate-500 text-white font-medium text-sm transition-colors"
            >
              Select all available
            </button>
          </div>
          <div className="bg-slate-800 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white font-semibold">{selectedShow?.theater_name ?? selectedShow?.theaters?.name}</p>
                <p className="text-slate-400 text-sm">
                  {new Date(`2000-01-01T${selectedShow?.show_time}`).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                  })}
                </p>
              </div>
              <div className="text-right">
                <p className="text-white font-bold text-xl">₹{selectedShow?.price}</p>
                <p className="text-slate-400 text-sm">per seat</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-8">
          <div className="bg-slate-700 text-white text-center py-2 rounded-t-3xl mb-8">
            SCREEN
          </div>

          <div className="space-y-4 mb-8">
            {Object.entries(seatsByRow).map(([row, rowSeats]) => (
              <div key={row} className="flex items-center justify-center gap-2">
                <div className="w-8 text-white font-semibold text-center">{row}</div>
                <div className="flex gap-2 flex-wrap justify-center">
                  {rowSeats.map((seat) => {
                    const isSelected = selectedSeatIds.includes(seat.id);
                    const isAvailable = seat.status === 'available';
                    const isBooked = seat.status === 'booked';
                    const isLockedByOthers = (seat.status === 'locked' || seat.status === 'partially_reserved') && seat.locked_by !== lockOwnerId;

                    return (
                      <button
                        key={seat.id}
                        type="button"
                        data-seat-id={seat.id}
                        data-seat-number={seat.seat_number}
                        data-status={seat.status}
                        onClick={() => handleSeatClick(seat)}
                        disabled={isBooked || isLockedByOthers}
                        className={`
                          w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-200
                          ${isSelected ? 'bg-green-600 text-white scale-110 shadow-lg' : ''}
                          ${isAvailable && !isSelected ? 'bg-slate-600 hover:bg-slate-500 text-white' : ''}
                          ${isBooked ? 'bg-red-900 text-red-400 cursor-not-allowed' : ''}
                          ${isLockedByOthers ? 'bg-orange-900 text-orange-400 cursor-not-allowed' : ''}
                        `}
                        title={`Seat ${seat.seat_number} - ${seat.status === 'partially_reserved' ? 'Partially reserved (payment in progress)' : seat.status}`}
                      >
                        {isSelected ? <Check size={20} /> : <Armchair size={20} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center gap-8 mb-8 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-slate-600 rounded"></div>
              <span className="text-slate-300">Available</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-green-600 rounded"></div>
              <span className="text-slate-300">Selected</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-red-900 rounded"></div>
              <span className="text-slate-300">Booked</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-orange-900 rounded"></div>
              <span className="text-slate-300">Locked</span>
            </div>
          </div>
          <p className="text-slate-500 text-sm mt-2">
            Select one or more seats, then click <strong className="text-slate-400">Proceed to Payment</strong> at the bottom to open the payment gateway.
          </p>
        </div>

        {selectedSeatIds.length > 0 && (
          <div className="fixed bottom-0 left-0 right-0 bg-slate-800 border-t border-slate-700 p-4 shadow-2xl">
            <div className="max-w-6xl mx-auto flex items-center justify-between">
              <div>
                <p className="text-white font-semibold">
                  {selectedSeatIds.length} seat{selectedSeatIds.length > 1 ? 's' : ''} selected
                </p>
                <p className="text-slate-400 text-sm">
                  {seats
                    .filter((s) => selectedSeatIds.includes(s.id))
                    .map((s) => s.seat_number)
                    .join(', ')}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-slate-400 text-sm">Total Amount</p>
                  <p className="text-white font-bold text-2xl">₹{totalPrice}</p>
                </div>
                <button
                  onClick={handleProceedToPayment}
                  disabled={locking}
                  className="bg-red-600 hover:bg-red-700 disabled:bg-red-800 text-white font-semibold px-8 py-3 rounded-lg transition-colors duration-200 disabled:cursor-not-allowed"
                >
                  {locking ? 'Locking Seats...' : 'Proceed to Payment'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
