import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, ArrowRight, LogOut, LayoutDashboard } from 'lucide-react';
import Logo from './Logo.jsx';
import Button from './Button.jsx';
import { useAuth, getDashboardPathByRole } from '../../hooks/useAuth.js';

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'Features', to: '/#features' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardPath = user ? getDashboardPathByRole(user.role) : '/login';

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  const linkClass = ({ isActive }) =>
    `rounded-md px-2 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'text-primary-text'
        : 'text-text-muted hover:bg-secondary/10 hover:text-secondary'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 shadow-sm shadow-black/20 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) =>
            link.to.includes('#') ? (
              <a
                key={link.label}
                href={link.to}
                className="rounded-md px-2 py-2 text-sm font-medium text-text-muted transition-colors hover:bg-secondary/10 hover:text-secondary"
              >
                {link.label}
              </a>
            ) : (
              <NavLink key={link.label} to={link.to} end className={linkClass}>
                {link.label}
              </NavLink>
            )
          )}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <>
              <span className="max-w-[140px] truncate text-sm font-medium text-text-muted">
                {user?.name}
              </span>
              <Button variant="secondary" size="sm" to={dashboardPath}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Button>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                Log out
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" to="/login">
                Log in
              </Button>
              <Button size="sm" to="/register">
                Get started
                <ArrowRight className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-2 text-text-muted transition-colors hover:bg-secondary/10 hover:text-secondary focus-visible:ring-2 focus-visible:ring-focus md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile menu panel */}
      {mobileOpen && (
        <div className="border-t border-border bg-surface-raised/95 px-4 pb-5 pt-3 shadow-lg shadow-black/30 backdrop-blur-xl md:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((link) =>
              link.to.includes('#') ? (
                <a
                  key={link.label}
                  href={link.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center rounded-lg px-3 py-2.5 text-sm font-medium text-text-muted transition-colors hover:bg-secondary/10 hover:text-secondary"
                >
                  {link.label}
                </a>
              ) : (
                <NavLink
                  key={link.label}
                  to={link.to}
                  end
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-11 items-center rounded-lg px-3 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-primary/15 text-primary-text'
                        : 'text-text-muted hover:bg-secondary/10 hover:text-secondary'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              )
            )}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
            {isAuthenticated ? (
              <>
                <div className="px-3 pb-1 text-xs font-medium text-text-muted">
                  Signed in as <span className="text-text">{user?.name}</span>{' '}
                  (<span className="capitalize text-text">{user?.role}</span>)
                </div>
                <Button
                  variant="secondary"
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Button>
                <Button variant="ghost" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="secondary"
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                >
                  Log in
                </Button>
                <Button to="/register" onClick={() => setMobileOpen(false)}>
                  Get started
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
