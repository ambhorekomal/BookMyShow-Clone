import { useState, useEffect } from 'react';
import { ArrowLeft, CreditCard, Ticket, Clock } from 'lucide-react';
import { useBooking } from '../context/BookingContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export function Payment() {
  const { selectedShow, selectedSeats, sessionId, setCurrentStep } = useBooking();
  const { user, token } = useAuth();
  const lockOwnerId = user?.id ?? sessionId;
  const [userEmail, setUserEmail] = useState(user?.email ?? '');
  const [userPhone, setUserPhone] = useState('');
  const [processing, setProcessing] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardName, setCardName] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          alert('Your seat lock has expired. Please select seats again.');
          setCurrentStep('seats');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  async function handlePayment(e: React.FormEvent) {
    e.preventDefault();

    if (!userEmail || !userPhone) {
      alert('Please fill in email and phone');
      return;
    }
    if (!cardNumber.trim() || !expiry.trim() || !cvv.trim() || !cardName.trim()) {
      alert('Please fill in all card details');
      return;
    }

    setProcessing(true);
    const totalAmount = selectedSeats.length * (selectedShow?.price || 0);
    const seatIds = selectedSeats.map((s) => s.id);

    try {
      // 1) Mark seats as partially reserved (user is paying)
      await apiFetch('/booking/start-payment', {
        method: 'POST',
        body: JSON.stringify({ seatIds, lockOwnerId, sessionId }),
        accessToken: token,
      });

      // 2) Process payment via fake gateway
      let payment: { success: boolean; error?: string } = { success: false };
      try {
        const paymentRes = await apiFetch('/payment/process', {
          method: 'POST',
          body: JSON.stringify({
            amount: totalAmount,
            cardNumber: cardNumber.replace(/\s/g, ''),
            expiry: expiry.trim(),
            cvv: cvv.trim(),
            cardholderName: cardName.trim(),
          }),
          accessToken: token,
        }) as { success?: boolean; error?: string };
        payment = paymentRes?.success === true ? { success: true } : { success: false, error: paymentRes?.error || 'Payment failed' };
      } catch (err) {
        payment = { success: false, error: err instanceof Error ? err.message : 'Payment failed' };
      }

      if (!payment.success) {
        await apiFetch('/booking/release-seats', {
          method: 'POST',
          body: JSON.stringify({ seatIds, lockOwnerId, sessionId }),
          accessToken: token,
        }).catch(() => {});
        alert((payment as { error?: string }).error || 'Payment failed. Seats released.');
        setProcessing(false);
        return;
      }

      // 3) Confirm booking (seats move to booked)
      await apiFetch('/booking/confirm', {
        method: 'POST',
        body: JSON.stringify({
          seatIds,
          lockOwnerId,
          sessionId,
          showId: selectedShow?.id,
          userEmail,
          userPhone,
          amountPaid: totalAmount,
        }),
        accessToken: token,
      });
      setCurrentStep('confirmation');
    } catch (error) {
      console.error('Payment error:', error);
      await apiFetch('/booking/release-seats', {
        method: 'POST',
        body: JSON.stringify({ seatIds: selectedSeats.map((s) => s.id), lockOwnerId, sessionId }),
        accessToken: token,
      }).catch(() => {});
      alert(error instanceof Error ? error.message : 'An error occurred. Seats released.');
    } finally {
      setProcessing(false);
    }
  }

  function handleBack() {
    setCurrentStep('seats');
  }

  const totalAmount = selectedSeats.length * (selectedShow?.price || 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button
          onClick={handleBack}
          className="mb-6 flex items-center gap-2 text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={20} />
          Back to Seats
        </button>

        <div className="mb-6 bg-red-600 text-white p-4 rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock size={24} />
            <span className="font-semibold">Time remaining to complete payment</span>
          </div>
          <div className="text-2xl font-bold">{formatTime(timeLeft)}</div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-slate-800 rounded-xl p-6 shadow-lg">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
              <Ticket className="text-red-500" />
              Booking Summary
            </h2>

            <div className="space-y-4">
              <div>
                <p className="text-slate-400 text-sm">Movie</p>
                <p className="text-white font-semibold text-lg">
                  {selectedShow?.movies?.title ?? (selectedShow as { movie_title?: string })?.movie_title ?? 'Movie'}
                </p>
              </div>

              <div>
                <p className="text-slate-400 text-sm">Theater</p>
                <p className="text-white font-semibold">
                  {selectedShow?.theater_name ?? selectedShow?.theaters?.name}
                </p>
                <p className="text-slate-400 text-sm">
                  {selectedShow?.theater_location ?? selectedShow?.theaters?.location}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-400 text-sm">Date</p>
                  <p className="text-white font-semibold">
                    {new Date(selectedShow?.show_date || '').toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 text-sm">Time</p>
                  <p className="text-white font-semibold">
                    {new Date(`2000-01-01T${selectedShow?.show_time}`).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    })}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-slate-400 text-sm">Seats</p>
                <p className="text-white font-semibold">
                  {selectedSeats.map((s) => s.seat_number).join(', ')}
                </p>
              </div>

              <div className="border-t border-slate-700 pt-4 mt-4">
                <div className="flex justify-between mb-2">
                  <span className="text-slate-400">
                    {selectedSeats.length} × ₹{selectedShow?.price}
                  </span>
                  <span className="text-white font-semibold">₹{totalAmount}</span>
                </div>
                <div className="flex justify-between text-lg font-bold">
                  <span className="text-white">Total Amount</span>
                  <span className="text-red-500">₹{totalAmount}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-800 rounded-xl p-6 shadow-lg">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
              <CreditCard className="text-red-500" />
              Payment Details
            </h2>

            <form onSubmit={handlePayment} className="space-y-4">
              <div>
                <label className="block text-slate-300 mb-2 font-semibold">Email Address</label>
                <input
                  type="email"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  required
                  className="w-full bg-slate-700 text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="your.email@example.com"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-2 font-semibold">Phone Number</label>
                <input
                  type="tel"
                  value={userPhone}
                  onChange={(e) => setUserPhone(e.target.value)}
                  required
                  pattern="[0-9]{10}"
                  className="w-full bg-slate-700 text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="9876543210"
                />
              </div>

              <div className="border-t border-slate-600 pt-4 mt-4">
                <p className="text-slate-300 font-semibold mb-3 flex items-center gap-2">
                  <CreditCard className="text-red-500" size={20} />
                  Fake payment gateway (demo)
                </p>
                <p className="text-slate-400 text-xs mb-3">
                  Use any 13–19 digit number. Card ending in <strong>2</strong> will be declined for testing.
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-slate-400 text-sm mb-1">Card number</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, '').slice(0, 19))}
                      placeholder="4111 1111 1111 1111"
                      className="w-full bg-slate-700 text-white rounded-lg px-4 py-2 font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-400 text-sm mb-1">Expiry (MM/YY)</label>
                      <input
                        type="text"
                        maxLength={5}
                        value={expiry}
                        onChange={(e) => {
                          let v = e.target.value.replace(/\D/g, '');
                          if (v.length >= 2) v = v.slice(0, 2) + '/' + v.slice(2, 4);
                          setExpiry(v);
                        }}
                        placeholder="12/28"
                        className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 text-sm mb-1">CVV</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="123"
                        className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-slate-400 text-sm mb-1">Name on card</label>
                    <input
                      type="text"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      placeholder="John Doe"
                      className="w-full bg-slate-700 text-white rounded-lg px-4 py-2"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full bg-red-600 hover:bg-red-700 disabled:bg-red-800 text-white font-bold py-4 rounded-lg transition-colors duration-200 disabled:cursor-not-allowed mt-6"
              >
                {processing ? 'Processing Payment...' : `Pay ₹${totalAmount}`}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
