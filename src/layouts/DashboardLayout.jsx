import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {
  HomeIcon,
  LogOutIcon,
  MenuIcon,
  XIcon,
  LeafIcon,
  GitCompareIcon,
  SparklesIcon,
  UserIcon,
} from '../components/icons.jsx';
import cx from '../components/cx.js';
import { showToast } from '../components/Toast.jsx';

const navItems = [
  { label: 'Workspace', to: '/', icon: HomeIcon },
  { label: 'Compare', to: '/compare', icon: GitCompareIcon },
  { label: 'Assistant', to: '/assistant', icon: SparklesIcon },
];

const pageTitles = {
  '/': 'Workspace',
  '/compare': 'Compare',
  '/assistant': 'Assistant',
  '/library': 'Workspace',
  '/sessions': 'Workspace',
};

function Brand() {
  return (
    <Link to="/" className="group flex items-center gap-3 px-1">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand text-primary-50 shadow-glow transition-transform duration-500 group-hover:rotate-[-6deg]">
        <LeafIcon className="h-5 w-5" />
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-semibold tracking-tight text-neutral-900">
          Tree Detection
        </span>
        <span className="block text-[10px] font-medium uppercase tracking-[0.18em] text-neutral-400">
          Survey workspace
        </span>
      </span>
    </Link>
  );
}

function SidebarContent({ onNavigate }) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    showToast({ title: 'Signed out', type: 'success' });
    navigate('/login');
  };

  return (
    <div className="flex h-full flex-col">
      <div className="mb-9 px-1">
        <Brand />
      </div>

      <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
        Menu
      </p>
      <nav className="space-y-1">
        {navItems.map((item) => {
          const active =
            location.pathname === item.to ||
            (item.to !== '/' && location.pathname.startsWith(item.to));
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={cx(
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-300',
                active
                  ? 'bg-primary-900/[0.06] text-primary-800'
                  : 'text-neutral-500 hover:translate-x-0.5 hover:bg-neutral-900/[0.04] hover:text-neutral-900',
              )}
            >
              <span
                className={cx(
                  'absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-primary-700 transition-all duration-300',
                  active ? 'opacity-100' : 'opacity-0',
                )}
              />
              <item.icon
                className={cx(
                  'h-[18px] w-[18px] transition-colors',
                  active ? 'text-primary-700' : 'text-neutral-400 group-hover:text-neutral-600',
                )}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3 border-t border-neutral-200/70 pt-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/60 px-2.5 py-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-neutral-100 text-neutral-500">
            <UserIcon className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-xs font-semibold text-neutral-800">
              {user?.name || 'Signed in'}
            </span>
            <span className="block truncate text-[11px] text-neutral-400">
              {user?.email || ''}
            </span>
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-neutral-500 transition-colors hover:bg-neutral-900/[0.04] hover:text-neutral-900"
        >
          <LogOutIcon className="h-[18px] w-[18px] text-neutral-400" />
          Sign out
        </button>
      </div>
    </div>
  );
}

/**
 * App shell: frosted sidebar (desktop) / drawer (mobile), a quiet sticky top
 * bar, and the routed page. Content stretches to a wide container so cards
 * breathe instead of stacking in a narrow column.
 */
export default function DashboardLayout() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const title = pageTitles[location.pathname] || 'Workspace';

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-paper">
      {/* Desktop sidebar */}
      <aside className="hidden w-[264px] flex-shrink-0 flex-col border-r border-neutral-200/60 bg-white/55 p-4 backdrop-blur-xl md:flex">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-primary-950/45 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 animate-slide-up bg-white p-4 shadow-2xl">
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800"
                aria-label="Close menu"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="relative z-10 flex h-16 shrink-0 items-center justify-between border-b border-neutral-200/60 bg-paper/80 px-4 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl p-2 text-neutral-600 transition-colors hover:bg-neutral-900/[0.05] md:hidden"
              aria-label="Open menu"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <LeafIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Tree Detection</span>
              <span className="hidden text-neutral-300 sm:inline">/</span>
              <h1 className="text-[15px] font-semibold tracking-tight text-neutral-800">
                {title}
              </h1>
            </div>
          </div>

        </header>

        <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto w-full max-w-[1480px]">
            <div key={location.pathname} className="animate-fade-in">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
