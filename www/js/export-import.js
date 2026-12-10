// export-import.js — backup/restore of the local state blob. Fully offline either way:
// no network is ever involved, only a file the user picks themselves.
//
// On Android, the native plugin moves an opaque JSON string through a user-chosen file via
// Android's Storage Access Framework — no storage permission needed. It has no idea what a
// "track" or "prompt" is; all shape/validation logic lives here so the native side stays
// small. On the web build there's no SAF, so the same envelope is offered as a downloaded
// file (a Blob + a synthetic <a download> click) and read back with a hidden
// <input type="file"> + FileReader — the web platform's own equivalent of "save as" / "open",
// with no plugin needed at all.

const EXPORT_FORMAT_VERSION = 1;

// SPEC:R40 the largest backup restore will read. Decades of daily use stay far below it;
// anything bigger is not a Penelope backup, and reading it whole could exhaust memory.
// ExportImportPlugin.java applies the same limit on Android.
const MAX_BACKUP_CHARS = 10 * 1024 * 1024;

const ExportImportNative = (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.ExportImport)
  ? window.Capacitor.Plugins.ExportImport
  : null;

function todayStamp() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function downloadJsonFile(json, filename) {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Reads one file via a hidden, freshly-created <input type="file">. Resolves to the file's
// text, or null if the user closed the picker without choosing anything — browsers give no
// direct "cancelled" event, so this relies on the window regaining focus with no file chosen.
function pickAndReadFile() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.style.display = 'none';

    let settled = false;
    const cleanup = () => {
      window.removeEventListener('focus', onFocus);
      input.remove();
    };
    const onFocus = () => {
      // Give the change event (fired first, if a file was chosen) a tick to run before
      // treating this focus-back as a cancellation.
      setTimeout(() => {
        if (!settled) { settled = true; cleanup(); resolve(null); }
      }, 300);
    };

    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (!file) { settled = true; cleanup(); resolve(null); return; }
      if (file.size > MAX_BACKUP_CHARS) { settled = true; cleanup(); reject(new Error('file too large')); return; }
      const reader = new FileReader();
      reader.onload = () => { settled = true; cleanup(); resolve(reader.result); };
      reader.onerror = () => { settled = true; cleanup(); reject(reader.error); };
      reader.readAsText(file);
    });

    window.addEventListener('focus', onFocus);
    document.body.appendChild(input);
    input.click();
  });
}

// Returns { ok: true } | { ok: true, cancelled: true } | { ok: false, error }
// `lang` selects which locale error strings come back in (see strings.js backup.error.*),
// so a user reading the app in English doesn't get an Italian failure message.
async function exportState(state, lang) {
  const t = (key) => window.PenelopeStrings.t(lang, key);
  const envelope = {
    app: 'penelope',
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    state
  };
  const json = JSON.stringify(envelope, null, 2);
  const filename = `penelope-backup-${todayStamp()}.json`;

  if (!ExportImportNative) {
    try {
      downloadJsonFile(json, filename);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: t('backup.error.saveFailed') };
    }
  }

  try {
    const res = await ExportImportNative.exportData({ json, suggestedName: filename });
    if (res.cancelled) return { ok: true, cancelled: true };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: t('backup.error.saveFailed') };
  }
}

// Deliberately conservative: reject anything that doesn't look like a real backup rather
// than silently overwriting the user's current progress with garbage. 'patina' is
// accepted too — this app was called Patina before this rename, and a backup made under
// that name is still this app's own data, not a foreign file.
const KNOWN_APP_TAGS = ['penelope', 'patina'];
function validateEnvelope(parsed, lang) {
  const t = (key) => window.PenelopeStrings.t(lang, key);
  if (!parsed || typeof parsed !== 'object') return t('backup.error.notABackup');
  if (!KNOWN_APP_TAGS.includes(parsed.app)) return t('backup.error.notExported');
  if (typeof parsed.formatVersion !== 'number' || parsed.formatVersion > EXPORT_FORMAT_VERSION) {
    return t('backup.error.newerVersion');
  }
  const s = parsed.state;
  if (!s || typeof s !== 'object') return t('backup.error.incomplete');
  // Note: deepPosition/deepDone is deliberately NOT required here. Its name and shape have
  // already changed once (see migrateState() in queue-engine.js), and migrateState()
  // defensively synthesizes it from scratch if it's missing or malformed. Requiring an
  // exact field name here would make the validator itself version-fragile in the same way
  // the old index-based deepPosition was — pin only the keys we're not prepared to default.
  const requiredKeys = ['settings', 'lightRecents', 'history'];
  for (const k of requiredKeys) {
    if (!(k in s)) return t('backup.error.incomplete');
  }
  return null;
}

// Returns { ok: true, state } | { ok: true, cancelled: true } | { ok: false, error }
async function importState(lang) {
  const t = (key) => window.PenelopeStrings.t(lang, key);
  let raw;
  if (!ExportImportNative) {
    try {
      raw = await pickAndReadFile();
      if (raw === null) return { ok: true, cancelled: true };
    } catch (e) {
      return { ok: false, error: t('backup.error.readFailed') };
    }
  } else {
    try {
      const res = await ExportImportNative.importData({});
      if (res.cancelled) return { ok: true, cancelled: true };
      raw = res.json;
    } catch (e) {
      return { ok: false, error: t('backup.error.readFailed') };
    }
  }

  if (typeof raw !== 'string' || raw.length > MAX_BACKUP_CHARS) {
    return { ok: false, error: t('backup.error.readFailed') };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    return { ok: false, error: t('backup.error.notAJson') };
  }

  const problem = validateEnvelope(parsed, lang);
  if (problem) return { ok: false, error: problem };

  return { ok: true, state: parsed.state };
}

window.PenelopeExportImport = { exportState, importState };
