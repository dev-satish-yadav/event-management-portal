import { Header } from '../components/common';

function AuthLayout({ headerAction, children }) {
  return (
    <div className="auth-shell">
      <Header action={headerAction} />
      <main className="auth-main">{children}</main>
    </div>
  );
}

export default AuthLayout;
