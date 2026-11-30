/**
 * Build-time render of a public page (plan P1-13), used by scripts/prerender-seo.mjs.
 * Renders what a first-time guest sees, so crawlers and first paint get the
 * real page instead of an empty #root. Never runs in the browser.
 */
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router';
import App from './App.jsx';
import AppProviders from './AppProviders';
import { preloadRoute } from './routePages';

export async function render(url) {
  await preloadRoute(url);
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <AppProviders>
          <App />
        </AppProviders>
      </StaticRouter>
    </StrictMode>,
  );
}
