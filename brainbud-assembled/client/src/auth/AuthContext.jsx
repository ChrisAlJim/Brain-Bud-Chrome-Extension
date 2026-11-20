import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from 'react';
import { api, ApiError, setUnauthorizedHandler, API_BASE } from '../lib/api.js';

// The four states from AUTH_FLOW_SPEC, plus ERROR for "backend unreachable"
// (a non-401 failure of the bootstrap check — distinct from being logged out).
//
//   CHECKING    bootstrap /auth/me is in flight
//   LOGGED_IN   /auth/me returned 200 + user
//   LOGGED_OUT  /auth/me returned 401, or the user logged out
//   ERROR       /auth/me failed for some other reason (e.g. backend down)
//
// We never set LOGGED_IN during login: login is a full-page redirect away and
// back, so the app boots fresh and the bootstrap check lands it in LOGGED_IN.

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [status, setStatus] = useState('CHECKING');
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  // Guards the global 401 handler: a 401 during the very first /auth/me is just
  // "logged out" (handled inline below), not a session that expired mid-use.
  const bootstrapped = useRef(false);

  const goLoggedOut = useCallback(() => {
    setUser(null);
    setError(null);
    setStatus('LOGGED_OUT');
  }, []);

  const bootstrap = useCallback(async () => {
    setStatus('CHECKING');
    try {
      const me = await api('/auth/me'); // 200 -> user object
      setUser(me);
      setError(null);
      setStatus('LOGGED_IN');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        goLoggedOut();
      } else {
        // Real error: backend down, network failure, etc. Don't masquerade
        // this as "logged out" or the user sees a misleading login screen.
        setError(err);
        setStatus('ERROR');
      }
    } finally {
      bootstrapped.current = true;
    }
  }, [goLoggedOut]);

  useEffect(() => {
    bootstrap();

    // After bootstrap, any 401 from an authenticated call means the session
    // expired or was cleared -> drop to LOGGED_OUT centrally.
    setUnauthorizedHandler(() => {
      if (bootstrapped.current) goLoggedOut();
    });
    return () => setUnauthorizedHandler(null);
  }, [bootstrap, goLoggedOut]);

  // Login is a top-level browser navigation, NOT a fetch. OAuth redirects and
  // cookie-setting cannot happen inside fetch. The app reloads on the way back
  // and bootstrap picks up the new session.
  const login = useCallback(() => {
    window.location.href = `${API_BASE}/auth/google`;
  }, []);

  // Logout is a normal request (no redirect). Clear local state regardless of
  // outcome — the cookie is gone on the backend either way once this resolves.
  const logout = useCallback(async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } finally {
      goLoggedOut();
    }
  }, [goLoggedOut]);

  const value = { status, user, error, login, logout, retry: bootstrap };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
