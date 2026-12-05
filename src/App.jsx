import AppRoutes from './routes/AppRoutes.jsx';

/**
 * Root app component.
 * All routing lives in <AppRoutes />; auth state is provided
 * by AuthProvider (mounted in main.jsx).
 */
export default function App() {
  return <AppRoutes />;
}
