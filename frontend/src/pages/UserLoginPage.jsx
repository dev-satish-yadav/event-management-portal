import { useState } from 'react';
import { AuthLayout } from '../layouts';
import { useAuth } from '../context';
import {
  AlertCircleIcon,
  Modal,
  PasswordInput,
  ShieldIcon,
  UserIcon,
} from '../components/common';

function formatApiError(err, fallback) {
  const fieldErrors = err?.data?.errors;
  if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
    return fieldErrors.map((item) => item.msg).join(' • ');
  }
  return err?.message || fallback;
}

function UserLoginPage({
  initialMode = 'login',
  onModeChange,
  onOpenAdminLogin,
  onLoginSuccess,
}) {
  const { loginUser, loginUserFromOtherDevice, registerUser } = useAuth();
  const [mode, setMode] = useState(initialMode); // 'login' | 'register'

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    age: '',
    password: '',
    confirmPassword: '',
  });

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [sessionConflict, setSessionConflict] = useState({
    isOpen: false,
    message: '',
    credentials: null,
    isConfirming: false,
    error: '',
  });

  const isRegister = mode === 'register';

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    if (onModeChange) onModeChange(nextMode);
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const trimmedEmail = loginForm.email.trim();
    if (!trimmedEmail || !loginForm.password) {
      setError('Please enter both email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const credentials = { email: trimmedEmail, password: loginForm.password };
      const result = await loginUser(credentials);
      if (result?.alreadyLoggedIn) {
        setSessionConflict({
          isOpen: true,
          message: result.message,
          credentials,
          isConfirming: false,
          error: '',
        });
        return;
      }
      onLoginSuccess();
    } catch (err) {
      setError(formatApiError(err, 'Invalid email or password.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseConflictModal = () => {
    if (sessionConflict.isConfirming) return;
    setSessionConflict({
      isOpen: false,
      message: '',
      credentials: null,
      isConfirming: false,
      error: '',
    });
  };

  const handleForceLogin = async () => {
    if (!sessionConflict.credentials) return;
    setSessionConflict((prev) => ({ ...prev, isConfirming: true, error: '' }));
    try {
      await loginUserFromOtherDevice(sessionConflict.credentials);
      setSessionConflict({
        isOpen: false,
        message: '',
        credentials: null,
        isConfirming: false,
        error: '',
      });
      onLoginSuccess();
    } catch (err) {
      setSessionConflict((prev) => ({
        ...prev,
        isConfirming: false,
        error: formatApiError(err, 'Unable to sign in. Please try again.'),
      }));
    }
  };

  const handleRegisterSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const trimmedName = registerForm.name.trim();
    const trimmedEmail = registerForm.email.trim();

    if (!trimmedName) {
      setError('Name is required.');
      return;
    }
    if (!trimmedEmail) {
      setError('Email is required.');
      return;
    }
    if (registerForm.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (registerForm.password !== registerForm.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (registerForm.age !== '' && Number.isNaN(Number(registerForm.age))) {
      setError('Age must be a valid number.');
      return;
    }

    setIsSubmitting(true);
    try {
      await registerUser({
        name: trimmedName,
        email: trimmedEmail,
        password: registerForm.password,
        age: registerForm.age,
      });
      onLoginSuccess();
    } catch (err) {
      setError(formatApiError(err, 'Unable to create account. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      variant="user"
      headerAction={
        <button
          type="button"
          className="auth-switch-role"
          onClick={onOpenAdminLogin}
        >
          <ShieldIcon size={15} />
          <span>Admin</span>
        </button>
      }
    >
      <section className="auth-card">
        <div className="auth-card__header">
          <div className="auth-card__icon">
            <UserIcon size={20} />
          </div>
          <div>
            <h1 className="auth-card__title">
              {isRegister ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="auth-card__subtitle">
              {isRegister
                ? 'Join to explore published events and photo galleries.'
                : 'Sign in with your account to access all published events.'}
            </p>
          </div>
        </div>

        {error ? (
          <div className="auth-error" role="alert">
            <AlertCircleIcon size={16} className="auth-error__icon" />
            <span>{error}</span>
          </div>
        ) : null}

        {!isRegister ? (
          <form className="auth-form" onSubmit={handleLoginSubmit}>
            <div className="form-group">
              <label htmlFor="user-email" className="form-label">
                Email address
              </label>
              <input
                id="user-email"
                type="email"
                className="form-input auth-input"
                placeholder="you@example.com"
                value={loginForm.email}
                onChange={(event) =>
                  setLoginForm((prev) => ({ ...prev, email: event.target.value }))
                }
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="user-password" className="form-label">
                Password
              </label>
              <PasswordInput
                id="user-password"
                className="auth-input"
                placeholder="Enter your password"
                value={loginForm.password}
                onChange={(event) =>
                  setLoginForm((prev) => ({ ...prev, password: event.target.value }))
                }
                autoComplete="current-password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn auth-submit btn--full"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>

            <p className="auth-switch-hint">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => switchMode('register')}
              >
                Create one
              </button>
            </p>
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleRegisterSubmit}>
            <div className="form-group">
              <label htmlFor="register-name" className="form-label">
                Full name <span className="required-mark">*</span>
              </label>
              <input
                id="register-name"
                type="text"
                className="form-input auth-input"
                placeholder="John Doe"
                value={registerForm.name}
                onChange={(event) =>
                  setRegisterForm((prev) => ({ ...prev, name: event.target.value }))
                }
                autoComplete="name"
                required
              />
            </div>

            <div className="auth-form-row">
              <div className="form-group">
                <label htmlFor="register-email" className="form-label">
                  Email address <span className="required-mark">*</span>
                </label>
                <input
                  id="register-email"
                  type="email"
                  className="form-input auth-input"
                  placeholder="you@example.com"
                  value={registerForm.email}
                  onChange={(event) =>
                    setRegisterForm((prev) => ({ ...prev, email: event.target.value }))
                  }
                  autoComplete="email"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="register-age" className="form-label">
                  Age <span className="form-optional">(optional)</span>
                </label>
                <input
                  id="register-age"
                  type="number"
                  min="1"
                  max="120"
                  className="form-input auth-input"
                  placeholder="25"
                  value={registerForm.age}
                  onChange={(event) =>
                    setRegisterForm((prev) => ({ ...prev, age: event.target.value }))
                  }
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="register-password" className="form-label">
                Password <span className="required-mark">*</span>
              </label>
              <PasswordInput
                id="register-password"
                className="auth-input"
                placeholder="At least 6 characters"
                value={registerForm.password}
                onChange={(event) =>
                  setRegisterForm((prev) => ({ ...prev, password: event.target.value }))
                }
                autoComplete="new-password"
                minLength={6}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="register-confirm-password" className="form-label">
                Confirm password <span className="required-mark">*</span>
              </label>
              <PasswordInput
                id="register-confirm-password"
                className="auth-input"
                placeholder="Re-enter your password"
                value={registerForm.confirmPassword}
                onChange={(event) =>
                  setRegisterForm((prev) => ({
                    ...prev,
                    confirmPassword: event.target.value,
                  }))
                }
                autoComplete="new-password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn auth-submit btn--full"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </button>

            <p className="auth-switch-hint">
              Already have an account?{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => switchMode('login')}
              >
                Sign in
              </button>
            </p>
          </form>
        )}
      </section>

      <Modal
        isOpen={sessionConflict.isOpen}
        onClose={handleCloseConflictModal}
        title="Already Logged In"
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={handleCloseConflictModal}
              disabled={sessionConflict.isConfirming}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleForceLogin}
              disabled={sessionConflict.isConfirming}
            >
              {sessionConflict.isConfirming ? 'Logging in...' : 'Login'}
            </button>
          </>
        }
      >
        <div className="session-conflict">
          <div className="session-conflict__icon">
            <AlertCircleIcon size={22} />
          </div>
          <p className="session-conflict__text">{sessionConflict.message}</p>
          {sessionConflict.error ? (
            <div className="auth-error session-conflict__error" role="alert">
              <AlertCircleIcon size={16} className="auth-error__icon" />
              <span>{sessionConflict.error}</span>
            </div>
          ) : null}
        </div>
      </Modal>
    </AuthLayout>
  );
}

export default UserLoginPage;
