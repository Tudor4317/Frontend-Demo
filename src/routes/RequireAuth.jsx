import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

/**
 * Guards any route that requires an authenticated user.
 * While hydrating the session it renders a minimal spinner.
 * Once hydration is done:
 *  - if there's no user → redirect to /login (preserving the intended destination)
 *  - otherwise → render the protected children
 */
export default function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="flex items-center gap-2 text-neutral-600">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-300 border-t-primary-600" />
          <span>Checking session…</span>
        </div>
      </div>
    );
  }

  if (!user) {
    // preserve the page the user was trying to reach
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
