import { CheckCircle, Ticket, Calendar, Clock, MapPin, Home } from 'lucide-react';
import { useBooking } from '../context/BookingContext';

export function Confirmation() {
  const { selectedMovie, selectedShow, selectedSeats, resetBooking } = useBooking();

  function handleBookMore() {
    resetBooking();
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4">
      <div className="max-w-2xl w-full">
        <div className="bg-slate-800 rounded-xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-green-600 to-green-700 p-8 text-center">
            <CheckCircle className="mx-auto mb-4 text-white" size={80} />
            <h1 className="text-3xl font-bold text-white mb-2">Booking Confirmed!</h1>
            <p className="text-green-100">Your tickets have been successfully booked</p>
          </div>

          <div className="p-8">
            <div className="bg-slate-700 rounded-lg p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Ticket className="text-red-500" size={32} />
                  <div>
                    <h2 className="text-2xl font-bold text-white">
                      {selectedMovie?.title ?? selectedShow?.movies?.title}
                    </h2>
                    <p className="text-slate-400">{selectedMovie?.genre ?? selectedShow?.movies?.genre}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-6">
                <div className="flex items-start gap-3">
                  <MapPin className="text-red-500 mt-1" size={20} />
                  <div>
                    <p className="text-slate-400 text-sm">Theater</p>
                    <p className="text-white font-semibold">{selectedShow?.theater_name ?? selectedShow?.theaters?.name}</p>
                    <p className="text-slate-400 text-sm">{selectedShow?.theater_location ?? selectedShow?.theaters?.location}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Calendar className="text-red-500 mt-1" size={20} />
                  <div>
                    <p className="text-slate-400 text-sm">Date & Time</p>
                    <p className="text-white font-semibold">
                      {new Date(selectedShow?.show_date || '').toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                    <p className="text-slate-400 text-sm">
                      {new Date(`2000-01-01T${selectedShow?.show_time}`).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true,
                      })}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-600">
                <p className="text-slate-400 text-sm mb-2">Your Seats</p>
                <div className="flex flex-wrap gap-2">
                  {selectedSeats.map((seat) => (
                    <div
                      key={seat.id}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg font-semibold"
                    >
                      {seat.seat_number}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-600">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Total Paid</span>
                  <span className="text-2xl font-bold text-green-500">
                    ₹{selectedSeats.length * (selectedShow?.price || 0)}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-slate-700 rounded-lg p-4 mb-6">
              <p className="text-slate-300 text-sm">
                <strong className="text-white">Important:</strong> Please arrive at the theater 15 minutes before the show time.
                A confirmation email has been sent with your booking details and QR code.
              </p>
            </div>

            <button
              onClick={handleBookMore}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
            >
              <Home size={20} />
              Book More Tickets
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
