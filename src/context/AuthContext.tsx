import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { apiFetch, getStoredToken, setStoredToken } from '../lib/api';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: 'user' | 'admin';
}

export interface AuthUser {
  id: string;
  email: string;
}

interface AuthContextType {
  token: string | null;
  user: AuthUser | null;
  profile: Profile | null;
  loading: boolean;
  signOut: () => void;
  setAuth: (token: string, user: AuthUser, profile: Profile) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const setAuth = (newToken: string, newUser: AuthUser, newProfile: Profile) => {
    setStoredToken(newToken);
    setToken(newToken);
    setUser(newUser);
    setProfile(newProfile);
  };

  const signOut = () => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    setProfile(null);
  };

  useEffect(() => {
    const stored = getStoredToken();
    if (!stored) {
      setLoading(false);
      return;
    }
    setToken(stored);
    apiFetch('/auth/me', { accessToken: stored })
      .then((data: { user: AuthUser; profile: Profile }) => {
        setUser(data.user);
        setProfile(data.profile);
      })
      .catch(() => {
        setStoredToken(null);
        setToken(null);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        profile,
        loading,
        signOut,
        setAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
