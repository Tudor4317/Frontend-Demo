import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import RequireAuth from './RequireAuth.jsx';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import AuthLayout from '../layouts/AuthLayout.jsx';
import { LogInIcon, UserPlusIcon } from '../components/icons.jsx';

// Pages
import LoginPage from '../pages/LoginPage.jsx';
import SignupPage from '../pages/SignupPage.jsx';
import DashboardPage from '../pages/DashboardPage.jsx';
import ComparePage from '../pages/ComparePage.jsx';
import AssistantPage from '../pages/AssistantPage.jsx';

/**
 * Top-level router.
 *
 * Public routes:  /login, /signup
 * Protected:      /            → workspace (upload + library in one page)
 *                 /compare     → year-over-year comparison
 *                 /assistant   → local assistant
 *
 * Older links (/library, /sessions) are folded into the workspace.
 */
export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ── Public auth routes ── */}
        <Route
          path="/login"
          element={
            <AuthLayout icon={LogInIcon} title="Welcome back" subtitle="Sign in to your workspace">
              <LoginPage />
            </AuthLayout>
          }
        />
        <Route
          path="/signup"
          element={
            <AuthLayout icon={UserPlusIcon} title="Create an account" subtitle="Start mapping your tree cover">
              <SignupPage />
            </AuthLayout>
          }
        />

        {/* ── Protected routes ── */}
        <Route
          element={
            <RequireAuth>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="library" element={<Navigate to="/" replace />} />
          <Route path="sessions" element={<Navigate to="/" replace />} />
          <Route path="sessions/:id" element={<Navigate to="/" replace />} />
        </Route>

        {/* ── Catch-all ── */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
