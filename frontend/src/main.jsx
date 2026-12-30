import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
import './styles/auth.css';
import './styles/dashboard.css';
import './styles/events.css';
import './styles/categories.css';
import './styles/userEvents.css';
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
