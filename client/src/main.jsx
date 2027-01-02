// Entry point: mounts the React app into <div id="root"> in index.html.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.jsx';
import AuthProvider from './context/AuthProvider.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import ThemeProvider from './theme/ThemeProvider.jsx';
import { openLastProfile } from './utils/roles.js';
import { initTheme } from './utils/theme.js';

openLastProfile(); // student + supporter in one account: start on the one used last
initTheme(); // light/dark (and keep following the phone's setting while on "Auto")

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* A crash anywhere below shows a "Reload" screen instead of a blank page */}
    <ErrorBoundary>
      {/* BrowserRouter enables page navigation (/, /login, /supporter…) without full reloads */}
      <BrowserRouter>
        {/* The design theme for the Astryx components (src/theme/) */}
        <ThemeProvider>
          {/* AuthProvider makes "who is logged in" available to every page */}
          <AuthProvider>
            <App />
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
