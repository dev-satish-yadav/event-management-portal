import { useState } from 'react';
import { AuthLayout } from '../layouts';
import { useAuth } from '../context';
import { ArrowLeftIcon, PasswordInput, ShieldIcon } from '../components/common';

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
      headerAction={
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={onBackToUserLogin}
        >
          <ArrowLeftIcon size={15} />
          <span>User Login</span>
        </button>
      }
    >
      <section className="auth-card auth-card--admin">
        <div className="auth-card__icon auth-card__icon--admin">
          <ShieldIcon size={22} />
        </div>
        <h1 className="auth-card__title">Admin Login</h1>
        <p className="auth-card__subtitle">
          Sign in with your administrator credentials to manage events.
        </p>

        {error ? (
          <div className="alert alert--error" role="alert">
            {error}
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
              className="form-input"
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
              placeholder="Enter admin password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn--primary btn--full"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Signing in...' : 'Sign In as Admin'}
          </button>
        </form>
      </section>
    </AuthLayout>
  );
}

export default AdminLoginPage;
