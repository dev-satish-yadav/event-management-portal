import { useState } from 'react';
import { AuthLayout } from '../layouts';
import { useAuth } from '../context';
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  PasswordInput,
  ShieldIcon,
} from '../components/common';

function AdminLoginPage({ onBackToUserLogin, onLoginSuccess }) {
  const { loginAdmin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await loginAdmin({ email: email.trim(), password });
      onLoginSuccess();
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      variant="admin"
      headerAction={
        <button
          type="button"
          className="auth-switch-role auth-switch-role--subtle"
          onClick={onBackToUserLogin}
        >
          <ArrowLeftIcon size={15} />
          <span>User Login</span>
        </button>
      }
    >
      <section className="auth-card auth-card--admin">
        <div className="auth-card__header">
          <div className="auth-card__icon auth-card__icon--admin">
            <ShieldIcon size={20} />
          </div>
          <div>
            <span className="auth-role-badge">Restricted Access</span>
            <h1 className="auth-card__title">Admin Sign In</h1>
            <p className="auth-card__subtitle">
              Enter your administrator credentials to manage portal events.
            </p>
          </div>
        </div>

        {error ? (
          <div className="auth-error" role="alert">
            <AlertCircleIcon size={16} className="auth-error__icon" />
            <span>{error}</span>
          </div>
        ) : null}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="admin-email" className="form-label">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              className="form-input auth-input"
              placeholder="admin@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="admin-password" className="form-label">
              Password
            </label>
            <PasswordInput
              id="admin-password"
              className="auth-input"
              placeholder="Enter admin password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button
            type="submit"
            className="btn auth-submit auth-submit--admin btn--full"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Signing in...' : 'Sign In to Dashboard'}
          </button>

          <p className="auth-switch-hint">
            Not an administrator?{' '}
            <button
              type="button"
              className="link-btn"
              onClick={onBackToUserLogin}
            >
              Return to User Login
            </button>
          </p>
        </form>
      </section>
    </AuthLayout>
  );
}

export default AdminLoginPage;
