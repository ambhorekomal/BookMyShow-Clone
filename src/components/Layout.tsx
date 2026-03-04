import { Link, useNavigate } from 'react-router-dom';
import { Film, LogIn, UserPlus, LogOut, LayoutDashboard, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  function handleSignOut() {
    signOut();
    navigate('/');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <header className="bg-slate-800/80 border-b border-slate-700 sticky top-0 z-50 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-white hover:text-red-400 transition-colors">
            <Film className="text-red-500" size={28} />
            <span className="text-xl font-bold">BookMyShow</span>
          </Link>
          <nav className="flex items-center gap-4">
            {user ? (
              <>
                <span className="text-slate-400 text-sm hidden sm:inline">{user.email}</span>
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded ${
                    profile?.role === 'admin'
                      ? 'bg-amber-600 text-amber-100'
                      : 'bg-slate-600 text-slate-300'
                  }`}
                  title="Your role"
                >
                  {profile?.role === 'admin' ? 'Admin' : 'User'}
                </span>
                {profile?.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="flex items-center gap-2 text-slate-300 hover:text-white transition-colors"
                  >
                    <LayoutDashboard size={20} />
                    Admin
                  </Link>
                )}
                <Link
                  to="/bookings"
                  className="flex items-center gap-2 text-slate-300 hover:text-white transition-colors"
                >
                  <Ticket size={20} />
                  My Bookings
                </Link>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-2 text-slate-400 hover:text-red-400 transition-colors"
                >
                  <LogOut size={20} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="flex items-center gap-2 text-slate-300 hover:text-white transition-colors"
                >
                  <LogIn size={20} />
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  <UserPlus size={20} />
                  Sign Up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
