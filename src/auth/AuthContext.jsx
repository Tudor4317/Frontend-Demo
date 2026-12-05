import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { fetchCurrentUser, login, signup } from '../api/apiClient';

/**
 * AuthContext provides:
 *  - user: the decoded user object (or null)
 *  - token: the JWT string (or null)
 *  - login():  authenticate an existing user
 *  - signup(): register a new user
 *  - logout(): clear auth state
 *  - loading:  true while we're hydrating / refreshing the session
 *
 * Token + user are persisted to localStorage so the session survives a refresh.
 */
const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an <AuthProvider>');
  }
  return ctx;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // On mount, hydrate from localStorage and validate the token.
  useEffect(() => {
    const bootstrap = async () => {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');

      if (storedToken && storedUser) {
        try {
          const u = JSON.parse(storedUser);
          // Verify the token is still valid by hitting /me
          const res = await fetchCurrentUser();
          setUser(res.user || u);
          setToken(storedToken);
        } catch (err) {
          // Token invalid/expired — wipe state
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        }
      }
      setLoading(false);
    };

    bootstrap();
  }, []);

  // Listen for cross-tab or interceptor-initiated logout
  useEffect(() => {
    const handler = () => logout();
    window.addEventListener('auth:logout', handler);
    return () => window.removeEventListener('auth:logout', handler);
  }, []);

  const persist = (newToken, newUser) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const loginFn = async (email, password) => {
    const { token: t, user: u } = await login({ email, password });
    persist(t, u);
    return u;
  };

  const signupFn = async (name, email, password) => {
    const { token: t, user: u } = await signup({ name, email, password });
    persist(t, u);
    return u;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({ user, token, loading, login: loginFn, signup: signupFn, logout }),
    [user, token, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
