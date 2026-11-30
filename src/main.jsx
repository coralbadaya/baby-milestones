import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { BrowserRouter } from 'react-router-dom';
import './styles/global.css';
import './styles/editorial-system.css';
import './styles/today.css';
import './styles/birth-date-picker.css';
import './styles/children.css';
import './styles/baby-book.css';
import App from './App.jsx';
import AppProviders from './AppProviders';
import { preloadRoute } from './routePages';

const rootEl = document.getElementById('root');

function start() {
  // #root holds the page's HTML from the build (plan P1-13). The app's first
  // render replaces it in one synchronous step; the current page's code is
  // already loaded, so that render is the real page, not a loading skeleton.
  rootEl.replaceChildren();
  const root = createRoot(rootEl);
  flushSync(() => {
    root.render(
      <StrictMode>
        <BrowserRouter>
          <AppProviders>
            <App />
          </AppProviders>
        </BrowserRouter>
      </StrictMode>,
    );
  });
  rootEl.setAttribute('data-ready', '');
}

preloadRoute(window.location.pathname).finally(start);
