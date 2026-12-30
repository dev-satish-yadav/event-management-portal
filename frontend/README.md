# Event Management Portal - Frontend

Minimal React (JavaScript + Vite) starter structure aligned with the Express backend in `../backend`.

## Dependencies

- **Runtime**: `react`, `react-dom` only (no routing, state, HTTP, or UI library added yet)
- **Dev**: `vite`, `@vitejs/plugin-react`, `eslint`

## Scripts

```bash
npm run dev      # Start Vite dev server on http://localhost:5173
npm run build    # Build production bundle into dist/
npm run preview  # Preview production build on http://localhost:4173
npm run lint     # Run ESLint across the project
```

## Environment & Backend Proxy

Copy `.env.example` to `.env` if needed:

```env
VITE_API_BASE_URL=/api
VITE_API_PROXY_TARGET=http://localhost:8080
```

Requests sent to `/api/*` via `src/api/client.js` are proxied by `vite.config.js` to the backend server running on port `8080` (currently mounting `/api/user` and `/api/admin`).

## Folder Structure

```text
frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── api/            # Native fetch HTTP client (client.js)
│   ├── assets/         # Static assets imported by components
│   ├── components/     # Reusable UI components
│   │   └── common/     # Shared components (Header)
│   ├── config/         # Environment configuration (env.js)
│   ├── constants/      # App constants and storage keys
│   ├── context/        # React Context providers
│   ├── hooks/          # Custom React hooks
│   ├── layouts/        # Shared layout shells (MainLayout)
│   ├── pages/          # Page-level views (HomePage)
│   ├── routes/         # Route definitions (ready for router setup)
│   ├── services/       # API service modules (user/admin/events)
│   ├── styles/         # Global CSS tokens & layout styles
│   ├── utils/          # Shared helper functions
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── eslint.config.js
├── index.html
├── package.json
└── vite.config.js
```
