// pwa.js — installs the offline app shell (service worker) and asks for persistent
// storage, when running as a plain web/PWA build. Both are no-ops inside the native
// Capacitor app, which doesn't need either: the APK ships its own files and
// @capacitor/preferences already persists outside the browser storage model.

const IS_NATIVE_APP = !!(window.Capacitor && window.Capacitor.Plugins);

async function registerServiceWorker() {
  if (IS_NATIVE_APP) return;
  if (!('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.register('sw.js');
    // A waiting worker means an update was fetched and is ready — activate it and reload
    // once, so a tab left open picks up the new version instead of silently staying on
    // stale cached files until the next full close/reopen.
    reg.addEventListener('updatefound', () => {
      const newWorker = reg.installing;
      if (!newWorker) return;
      newWorker.addEventListener('statechange', () => {
        if (newWorker.state === 'activated' && navigator.serviceWorker.controller) {
          window.location.reload();
        }
      });
    });
  } catch (e) {
    console.warn('Service worker registration failed.', e);
  }
}

// Best-effort: asks the browser not to evict this origin's storage under pressure.
// Never guaranteed — least of all on iOS Safari, where Apple's own 2020 statement that
// Home Screen web apps are exempt from the 7-day Safari storage cap is thin on specifics,
// and some inactivity windows can still clear it — but harmless to ask, and free.
async function requestPersistentStorage() {
  if (IS_NATIVE_APP) return;
  if (!(navigator.storage && navigator.storage.persist)) return;
  try {
    await navigator.storage.persist();
  } catch (e) {
    // Nothing to do if this fails — it's a best-effort request either way.
  }
}

window.PenelopePWA = { registerServiceWorker, requestPersistentStorage, isNativeApp: IS_NATIVE_APP };
