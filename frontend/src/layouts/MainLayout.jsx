import { Header } from '../components/common';

function MainLayout({ children }) {
  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">
        <div className="container">{children}</div>
      </main>
      <footer className="site-footer">
        <div className="container">Event Management Portal Frontend</div>
      </footer>
    </div>
  );
}

export default MainLayout;
