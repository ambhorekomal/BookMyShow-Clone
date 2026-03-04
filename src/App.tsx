import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { BookingProvider, useBooking } from './context/BookingContext';
import { Layout } from './components/Layout';
import { MovieList } from './components/MovieList';
import { ShowList } from './components/ShowList';
import { SeatMap } from './components/SeatMap';
import { Payment } from './components/Payment';
import { Confirmation } from './components/Confirmation';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { Admin } from './pages/Admin';
import { BookingHistory } from './pages/BookingHistory';

function BookingFlow() {
  const { currentStep } = useBooking();

  return (
    <>
      {currentStep === 'movies' && <MovieList />}
      {currentStep === 'shows' && <ShowList />}
      {currentStep === 'seats' && <SeatMap />}
      {currentStep === 'payment' && <Payment />}
      {currentStep === 'confirmation' && <Confirmation />}
    </>
  );
}

function HomePage() {
  return (
    <BookingProvider>
      <BookingFlow />
    </BookingProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/bookings" element={<BookingHistory />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
