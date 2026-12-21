import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, Loader2 } from 'lucide-react';
import Card from '../../components/common/Card.jsx';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Logo from '../../components/common/Logo.jsx';
import Loader from '../../components/common/Loader.jsx';
import { useAuth, getDashboardPathByRole } from '../../hooks/useAuth.js';
import { getApiErrorMessage } from '../../services/api.js';

export default function LoginPage() {
  const { user, isAuthenticated, loading, login } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return <Loader fullScreen label="Checking your session..." />;
  }

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (apiError) {
      setApiError('');
    }
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    const trimmedEmail = formData.email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!formData.password) {
      nextErrors.password = 'Please enter your password.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setApiError('');
      return;
    }

    setApiError('');
    setSubmitting(true);

    try {
      const loggedInUser = await login({
        email: trimmedEmail,
        password: formData.password,
      });
      navigate(getDashboardPathByRole(loggedInUser.role), { replace: true });
    } catch (error) {
      setApiError(
        getApiErrorMessage(error, 'Unable to log in. Please check your credentials.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center px-4 py-14 sm:px-6">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo />
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-text">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-text-muted">
            Log in to manage product validations or share feedback.
          </p>
        </div>

        <Card className="p-7 sm:p-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {apiError && (
              <Alert type="error" title="Log in failed">
                {apiError}
              </Alert>
            )}

            <Input
              id="login-email"
              name="email"
              type="email"
              label="Email address"
              placeholder="you@example.com"
              icon={Mail}
              value={formData.email}
              onChange={handleChange}
              error={errors.email}
              autoComplete="email"
              disabled={submitting}
            />

            <Input
              id="login-password"
              name="password"
              type="password"
              label="Password"
              placeholder="Enter your password"
              icon={Lock}
              value={formData.password}
              onChange={handleChange}
              error={errors.password}
              autoComplete="current-password"
              disabled={submitting}
            />

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Logging in...
                </>
              ) : (
                <>
                  Log in
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-text-muted">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-primary-text transition-colors hover:text-secondary"
            >
              Create one
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
