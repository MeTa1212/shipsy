import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { getHomeRouteForRole } from '../home';
import { useAuth } from '../context/useAuth';

export default function Login() {
  const { isAuthenticated, role, login } = useAuth();
  const navigate = useNavigate();

  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={getHomeRouteForRole(role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const user = await login(email, password);
      navigate(getHomeRouteForRole(user.role), { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.message ||
        (err.response
          ? 'Sign-in failed. Please try again.'
          : 'Cannot reach the sign-in service. Check your connection or try again later.');
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login flex min-h-screen items-center justify-center px-4">
      <div className="login-shell panel">
        <div className="route-art" aria-hidden="true" />
        <div className="login-fields">
          <div className="mb-6">
            <h1 className="text-xl font-bold text-slate-900">BeRam Delivery</h1>
            <p className="mt-1 text-sm text-slate-500">
              Sign in with your admin or rider credentials.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={visible ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full"
                />
                <button
                  className="peek"
                  type="button"
                  aria-label="Show password"
                  aria-pressed={visible}
                  onClick={() => setVisible(!visible)}
                >
                  <span className="swap" aria-hidden="true">
                    {[false, true].map((off) => (
                      <svg
                        key={String(off)}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
                        <circle cx="12" cy="12" r="3" />
                        {off && <path d="M3 3L21 21" />}
                      </svg>
                    ))}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="primary w-full"
            >
              {isSubmitting ? 'Signing in...' : 'Sign in  →'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
