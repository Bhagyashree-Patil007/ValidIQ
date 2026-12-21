import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-background-secondary/90 text-text-muted">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo dark />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-text-muted">
              An AI-assisted platform helping founders test product ideas with real
              consumer votes, structured feedback, pricing signals, and Gemini-powered
              validation insights before launch.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="transition-colors hover:text-secondary">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/how-it-works"
                  className="transition-colors hover:text-secondary"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <a href="/#features" className="transition-colors hover:text-secondary">
                  Features
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/login" className="transition-colors hover:text-secondary">
                  Log in
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition-colors hover:text-secondary">
                  Create account
                </Link>
              </li>
              <li>
                <Link
                  to="/register?role=founder"
                  className="transition-colors hover:text-secondary"
                >
                  Join as Founder
                </Link>
              </li>
              <li>
                <Link
                  to="/register?role=consumer"
                  className="transition-colors hover:text-secondary"
                >
                  Join as Consumer
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 text-xs text-text-muted sm:flex-row">
          <p>© {year} ValidIQ. Built with React, Node.js, MongoDB & Gemini AI.</p>
          <p>Pre-order signals represent interest only — no real payments processed.</p>
        </div>
      </div>
    </footer>
  );
}
