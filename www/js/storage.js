// storage.js — thin wrapper around @capacitor/preferences with a localStorage fallback
// (the fallback only matters if this is ever opened in a plain desktop browser for testing;
// inside the real Android app, Capacitor.Preferences is always present).

const STORAGE_KEY = 'penelope_state_v1';

const CapPrefs = (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Preferences)
  ? window.Capacitor.Plugins.Preferences
  : null;

async function loadState() {
  try {
    if (CapPrefs) {
      const res = await CapPrefs.get({ key: STORAGE_KEY });
      if (res && res.value) return JSON.parse(res.value);
    } else {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    }
  } catch (e) {
    console.warn('Could not load saved state, starting fresh.', e);
  }
  return null;
}

async function saveState(state) {
  const raw = JSON.stringify(state);
  try {
    if (CapPrefs) {
      await CapPrefs.set({ key: STORAGE_KEY, value: raw });
    } else {
      localStorage.setItem(STORAGE_KEY, raw);
    }
    return true;
  } catch (e) {
    console.error('Could not save state.', e);
    return false;
  }
}

window.PenelopeStorage = { loadState, saveState };
