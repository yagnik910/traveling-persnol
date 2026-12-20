import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { CalendarCheck, KeyRound, LayoutDashboard, LogOut, Plane } from 'lucide-react';
import { useToast } from '../hooks/useToast';
import { formatLongToday } from '../utils/dates';
import ThemeToggle from './ThemeToggle';
import BottomNav from './BottomNav';
import ChangePasswordModal from './ChangePasswordModal';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/day-counting', label: 'Day Counting', icon: CalendarCheck },
];

// Phones: slim header (icons only) + a bottom tab bar for switching pages.
// Tablets / desktops (md+): one row with text tabs in the middle.
export default function Header({ onLogout, loggingOut }) {
  const toast = useToast();
  const [changing, setChanging] = useState(false);

  return (
    <>
      <header className="border-b border-line bg-card pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:gap-3 sm:px-6 sm:py-4 md:gap-4 2xl:max-w-7xl">
          <Link to="/" className="flex min-w-0 flex-1 items-center gap-3 md:flex-none">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white max-[359px]:hidden">
              <Plane className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-extrabold leading-tight sm:text-lg">My Travel Manager</h1>
              <p className="truncate text-xs text-ink-soft sm:text-sm">Welcome back! {formatLongToday()}</p>
            </div>
          </Link>

          <nav className="hidden min-w-0 gap-1 md:order-2 md:flex md:flex-1 md:justify-center" aria-label="Pages">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition ${
                    isActive ? 'bg-primary-soft text-primary-fg' : 'text-ink-soft hover:bg-muted'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="md:hidden">
            <ThemeToggle compact />
          </div>
          <div className="hidden md:order-3 md:block">
            <ThemeToggle />
          </div>

          <button
            onClick={() => setChanging(true)}
            className="btn-secondary !px-3 md:order-4 lg:!px-4"
            aria-label="Change password"
            title="Change password"
          >
            <KeyRound className="h-4 w-4" />
            <span className="hidden lg:inline">Change Password</span>
          </button>
          <button
            onClick={onLogout}
            disabled={loggingOut}
            className="btn-secondary !px-3 md:order-5 sm:!px-4"
            aria-label="Log out"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      <BottomNav />

      {changing && (
        <ChangePasswordModal
          onClose={() => setChanging(false)}
          onDone={() => {
            setChanging(false);
            toast.success('Password changed. Other devices have been logged out.');
          }}
        />
      )}
    </>
  );
}
