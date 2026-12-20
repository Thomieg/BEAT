// Registers the offline service worker. The built file sits in /assets/, so the app root is one folder up
// from this module, whichever page loaded it.
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const root = new URL('../', import.meta.url);
  addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('sw.js', root), { scope: root.pathname }).catch(() => {
      // Offline support is a bonus; the games work without it.
    });
  });
}
