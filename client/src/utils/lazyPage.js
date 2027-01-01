// Pages that are downloaded only when they're needed, so the first screen opens faster.
//
// lazyPage() is React.lazy plus two things:
// - preloadPages(): once the first page is on screen, fetch the others quietly, so tabs open at once.
// - after a new version is deployed, the old page files are gone from the server. An app that was
//   left open would then fail to load a page: reload once to get the new version.
import { lazy } from 'react';

const RELOADED_AT = 'sb-page-reload';
const loaders = [];

function reloadOnce(error) {
  const last = Number(sessionStorage.getItem(RELOADED_AT));
  if (Date.now() - last < 60_000) throw error; // reloading didn't help (offline?): ErrorBoundary shows its screen
  sessionStorage.setItem(RELOADED_AT, String(Date.now()));
  window.location.reload();
  return new Promise(() => {}); // keep showing the spinner until the reload happens
}

export function lazyPage(load, role) {
  loaders.push({ load, role });
  return lazy(() => load().catch(reloadOnce));
}

/** Fetches the pages of this role ('guest' = not logged in) in the background. A failure is fine: they load when opened. */
export function preloadPages(role) {
  const run = () => loaders.filter((page) => page.role === role).forEach((page) => page.load().catch(() => {}));
  const timer = setTimeout(run, 1500);
  return () => clearTimeout(timer);
}
