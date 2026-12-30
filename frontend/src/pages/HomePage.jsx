import { env } from '../config/env';

const STRUCTURE_ITEMS = [
  { folder: 'src/api/', description: 'Fetch-based HTTP client with auth header and error handling' },
  { folder: 'src/components/', description: 'Reusable UI components (starting with common/Header)' },
  { folder: 'src/config/', description: 'Centralized environment variable access' },
  { folder: 'src/constants/', description: 'Shared app constants and storage keys' },
  { folder: 'src/context/', description: 'React Context providers (e.g., AuthContext)' },
  { folder: 'src/hooks/', description: 'Custom React hooks' },
  { folder: 'src/layouts/', description: 'Shared page shells and navigation layouts' },
  { folder: 'src/pages/', description: 'Top-level route/page views' },
  { folder: 'src/routes/', description: 'Application route configuration' },
  { folder: 'src/services/', description: 'API service wrappers for /api/user and /api/admin' },
  { folder: 'src/styles/', description: 'Global CSS variables, reset, and layout styles' },
  { folder: 'src/utils/', description: 'Pure helper utilities' },
];

function HomePage() {
  return (
    <section className="welcome-card">
      <p className="eyebrow">Frontend Ready</p>
      <h1>Event Management Portal</h1>
      <p className="lead">
        Base React (JavaScript + Vite) structure is set up with no extra UI or
        routing libraries yet. API requests to <code>{env.apiBaseUrl}</code> are
        proxied to the backend server during development.
      </p>

      <div className="structure-grid" role="list">
        {STRUCTURE_ITEMS.map((item) => (
          <article className="structure-item" key={item.folder} role="listitem">
            <code className="structure-item__path">{item.folder}</code>
            <p className="structure-item__desc">{item.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default HomePage;
