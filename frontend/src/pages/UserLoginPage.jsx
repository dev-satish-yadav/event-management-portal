import { useState } from 'react';
import { AuthLayout } from '../layouts';
import { PasswordInput, ShieldIcon, UserIcon } from '../components/common';

function UserLoginPage({ onOpenAdminLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
  };

  return (
    <AuthLayout
      headerAction={
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={onOpenAdminLogin}
        >
          <ShieldIcon size={15} />
          <span>Admin</span>
        </button>
      }
    >
      <section className="auth-card">
        <div className="auth-card__icon">
          <UserIcon size={22} />
        </div>
        <h1 className="auth-card__title">User Login</h1>
        <p className="auth-card__subtitle">
          Sign in to browse and manage your events.
        </p>

        <div className="alert alert--info" role="status">
          Normal user login is currently disabled while admin features are being set up.
          Use the <strong>Admin</strong> button in the top-right corner to sign in as an administrator.
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="user-email" className="form-label">
              Email address
            </label>
            <input
              id="user-email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              disabled
            />
          </div>

          <div className="form-group">
            <label htmlFor="user-password" className="form-label">
              Password
            </label>
            <PasswordInput
              id="user-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              disabled
            />
          </div>

          <button
            type="submit"
            className="btn btn--primary btn--full"
            disabled
            aria-disabled="true"
          >
            Login (Currently Disabled)
          </button>
        </form>
      </section>
    </AuthLayout>
  );
}

export default UserLoginPage;
