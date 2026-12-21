import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Loader2, Lock, Mail, Rocket, User, Users } from 'lucide-react';
import Card from '../../components/common/Card.jsx';
import Input from '../../components/common/Input.jsx';
import Button from '../../components/common/Button.jsx';
import Alert from '../../components/common/Alert.jsx';
import Logo from '../../components/common/Logo.jsx';
import Loader from '../../components/common/Loader.jsx';
import { USER_ROLES } from '../../utils/constants.js';
import { useAuth, getDashboardPathByRole } from '../../hooks/useAuth.js';
import { getApiErrorMessage } from '../../services/api.js';

export default function RegisterPage() {
  const { user, isAuthenticated, loading, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const roleParam = searchParams.get('role');
  const resolvedRole =
    roleParam === USER_ROLES.CONSUMER
      ? USER_ROLES.CONSUMER
      : USER_ROLES.FOUNDER;

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: resolvedRole,
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Preserve query-param role sync fix when navigating between ?role= links.
  useEffect(() => {
    if (roleParam === USER_ROLES.CONSUMER || roleParam === USER_ROLES.FOUNDER) {
      setFormData((prev) =>
        prev.role === roleParam ? prev : { ...prev, role: roleParam }
      );
      setApiError('');
    }
  }, [roleParam]);

  if (loading) {
    return <Loader fullScreen label="Checking your session..." />;
  }

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  const handleRoleChange = (role) => {
    setFormData((prev) => ({ ...prev, role }));
    if (apiError) {
      setApiError('');
    }
  };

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
    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();

    if (!trimmedName) {
      nextErrors.name = 'Please enter your full name.';
    } else if (trimmedName.length < 2) {
      nextErrors.name = 'Full name must be at least 2 characters.';
    }
    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!formData.password || formData.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }
    if (!formData.confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.';
    } else if (formData.confirmPassword !== formData.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setApiError('');
      return;
    }

    setApiError('');
    setSubmitting(true);

    try {
      const createdUser = await register({
        name: trimmedName,
        email: trimmedEmail,
        password: formData.password,
        role: formData.role,
      });
      navigate(getDashboardPathByRole(createdUser.role), { replace: true });
    } catch (error) {
      setApiError(
        getApiErrorMessage(error, 'Unable to create your account. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center px-4 py-14 sm:px-6">
      <div className="w-full max-w-lg">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo />
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-text">
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-text-muted">
            Choose whether you&apos;re validating ideas or helping shape them.
          </p>
        </div>

        <Card className="p-7 sm:p-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {apiError && (
              <Alert type="error" title="Registration failed">
                {apiError}
              </Alert>
            )}

            {/* Role selection */}
            <div className="space-y-2">
              <span className="block text-sm font-medium text-text">
                I want to join as a
              </span>
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    value: USER_ROLES.FOUNDER,
                    label: 'Founder',
                    desc: 'Test & analyze ideas',
                    icon: Rocket,
                  },
                  {
                    value: USER_ROLES.CONSUMER,
                    label: 'Consumer',
                    desc: 'Vote & share feedback',
                    icon: Users,
                  },
                ].map((option) => {
                  const Icon = option.icon;
                  const active = formData.role === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      disabled={submitting}
                      onClick={() => handleRoleChange(option.value)}
                      className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60 ${
                        active
                          ? 'border-primary/70 bg-primary/15 ring-2 ring-primary/20'
                          : 'border-border bg-surface-raised/65 hover:border-secondary/45 hover:bg-secondary/5'
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 ${
                          active ? 'text-primary' : 'text-text-muted'
                        }`}
                      />
                      <span className="mt-2 text-sm font-semibold text-text">
                        {option.label}
                      </span>
                      <span className="text-xs text-text-muted">{option.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <Input
              id="register-name"
              name="name"
              type="text"
              label="Full name"
              placeholder="Aarav Sharma"
              icon={User}
              value={formData.name}
              onChange={handleChange}
              error={errors.name}
              autoComplete="name"
              disabled={submitting}
            />

            <Input
              id="register-email"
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

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="register-password"
                name="password"
                type="password"
                label="Password"
                placeholder="Min. 8 characters"
                icon={Lock}
                value={formData.password}
                onChange={handleChange}
                error={errors.password}
                autoComplete="new-password"
                disabled={submitting}
              />
              <Input
                id="register-confirm"
                name="confirmPassword"
                type="password"
                label="Confirm password"
                placeholder="Repeat password"
                icon={Lock}
                value={formData.confirmPassword}
                onChange={handleChange}
                error={errors.confirmPassword}
                autoComplete="new-password"
                disabled={submitting}
              />
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-text-muted">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-primary-text transition-colors hover:text-secondary"
            >
              Log in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
