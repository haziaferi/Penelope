// queue-engine.js — session generation, sequencing, and the confirm/reshuffle mechanic.
// No entry text is ever stored here — only which prompt id was shown/confirmed, and when.

const MACRO_ORDER = ['0', 'A', 'B', 'C', 'D'];
// The only valid values for settings.fontScale — a fixed, discrete set rather than a
// free slider, so every size in the app (which was hand-tuned in px, not a fluid
// system) lands on a value that was actually checked for wrapping/overlap. 1 (100%)
// is the floor: it's what native pinch-zoom would otherwise have covered below 100%,
// and this app disables that gesture in favor of this setting (see index.html).
// SPEC:R35 up to 200%, the text resize WCAG 1.4.4 asks for.
const FONT_SCALE_STEPS = [1, 1.15, 1.3, 1.5, 1.75, 2];
const LIGHT_CATEGORIES = ['gratitude', 'expressive', 'savoring', 'values'];
const RECENT_COOLDOWN = 6; // how many recent light prompts per category to avoid repeating

let DATA = null; // { allPrompts, lightPrompts, researchLibrary, unitIntros, trackNotes, trackUnitOrder, consolidatedSafety }
let PROMPTS_BY_ID = {};
let LIGHT_BY_ID = {};
let LIGHT_BY_CATEGORY = {};
let IDS_BY_TRACK_AND_UNIT = {}; // { trackId: { unitNum: [id, id, ...] } } — built once per initEngine call

function initEngine(data) {
  DATA = data;
  // No prototype: an id from saved state such as 'constructor' must find nothing (SPEC:R11).
  PROMPTS_BY_ID = Object.create(null);
  IDS_BY_TRACK_AND_UNIT = {};
  data.allPrompts.forEach(p => {
    PROMPTS_BY_ID[p.id] = p;
    if (!IDS_BY_TRACK_AND_UNIT[p.track]) IDS_BY_TRACK_AND_UNIT[p.track] = {};
    if (!IDS_BY_TRACK_AND_UNIT[p.track][p.unit_num]) IDS_BY_TRACK_AND_UNIT[p.track][p.unit_num] = [];
    IDS_BY_TRACK_AND_UNIT[p.track][p.unit_num].push(p.id);
  });
  LIGHT_BY_ID = Object.create(null);
  LIGHT_BY_CATEGORY = {};
  LIGHT_CATEGORIES.forEach(c => { LIGHT_BY_CATEGORY[c] = []; });
  data.lightPrompts.forEach(p => {
    LIGHT_BY_ID[p.id] = p;
    if (!LIGHT_BY_CATEGORY[p.category]) LIGHT_BY_CATEGORY[p.category] = [];
    LIGHT_BY_CATEGORY[p.category].push(p);
  });
}

function todayString() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// SPEC:R34 the language a state starts with follows the system: Italian for an Italian
// system, English for any other. Once saved, the Settings switch is the only thing that
// changes it. In the Android app the WebView reports the system locale here too.
function systemLanguage() {
  const nav = (typeof navigator !== 'undefined') ? navigator : {};
  const tag = (Array.isArray(nav.languages) && nav.languages[0]) || nav.language || '';
  return String(tag).toLowerCase().split(/[-_]/)[0] === 'it' ? 'it' : 'en';
}

function getDefaultState() {
  return {
    settings: {
      language: systemLanguage(),
      tracksEnabled: { '0': true, 'A': true, 'B': false, 'C': false, 'D': false },
      // Track B units 1-7 start disabled — see trackBOverlapSeeded below for why — but
      // are ordinary per-unit toggles from here on: visible in Settings, switchable
      // regardless of Track A's own on/off state, same as any other unit.
      unitsDisabled: { '0': [], 'A': [], 'B': [1, 2, 3, 4, 5, 6, 7], 'C': [], 'D': [] },
      reminder: { enabled: false, time: '20:00' },
      // Multiplier applied to every font-size in the app via the --font-scale CSS
      // variable (see style.css). 1 (100%) is the floor — native pinch-zoom is off
      // (index.html viewport meta), so this is the only way text gets bigger, and it
      // must never go below the size the rest of the layout (nav bar, buttons, touch
      // targets) was designed for. FONT_SCALE_STEPS below is the fixed list of values
      // this can be; anything else is invalid and gets reset to 1 by migrateState.
      fontScale: 1
    },
    // Marks that the one-time Track B units 1-7 backfill in migrateState has already
    // run (or, as here, was never needed because this state started life with the
    // default already seeded). See migrateState for what this guards against.
    trackBOverlapSeeded: true,
    trackOnboardingSeen: { '0': false, 'A': false, 'B': false, 'C': false, 'D': false },
    deepDone: { '0': [], 'A': [], 'B': [], 'C': [], 'D': [] },
    lightRecents: { gratitude: [], expressive: [], savoring: [], values: [] },
    today: null,
    history: []
  };
}

// Upgrades a state object loaded from disk (or from an imported backup) to the current
// shape. Older saved state has a single trackCOnboardingSeen boolean covering Track C
// only; the current shape gates every track on its own onboarding note individually.
// Anyone who already passed Track C's old gate keeps that recorded so they don't see it
// a second time — every other track's gate is new, so it's correct for it to show up
// once for existing users too, not just new ones.
function isValidReminderTime(time) {
  return typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

function migrateState(state) {
  if (!state.trackOnboardingSeen || typeof state.trackOnboardingSeen !== 'object') {
    const alreadySawC = state.trackCOnboardingSeen === true;
    state.trackOnboardingSeen = { '0': false, 'A': false, 'B': false, 'C': alreadySawC, 'D': false };
  }
  delete state.trackCOnboardingSeen;

  // deepPosition (a raw integer index into that track's ordered-id list) was replaced by
  // deepDone (the actual set of confirmed prompt ids) because the ordered-id list for
  // Track B is not fixed length — it depends on the live "is Track A enabled" toggle
  // (modules 1-7 are skipped while A is on). Toggling A after making progress in B
  // silently changed what index N pointed at, re-surfacing already-done prompts or
  // skipping undone ones with no error. An id-based "done" set is immune to that: it
  // doesn't matter how the ordering is re-sliced later, a specific prompt id already
  // marked done stays done.
  //
  // Best-effort, one-time migration for anyone upgrading from the old shape: we don't
  // know which specific ids the old index actually corresponded to at the time (that
  // depended on the enabled-tracks state at each point in the past, which wasn't
  // recorded), so this takes the first N ids of *today's* ordered list per track — the
  // same "how many have I done" count is preserved, it just couldn't be exact about
  // *which* ones for anyone who had already toggled Track A on/off before this fix.
  if (!state.deepDone || typeof state.deepDone !== 'object') {
    const legacyPosition = (state.deepPosition && typeof state.deepPosition === 'object') ? state.deepPosition : {};
    state.deepDone = {};
    MACRO_ORDER.forEach(track => {
      const n = Math.max(0, Number(legacyPosition[track]) || 0);
      const ids = DATA ? buildTrackOrderedIds(track) : [];
      state.deepDone[track] = ids.slice(0, n);
    });
  }
  delete state.deepPosition;

  // Defensive backfill: a backup file can pass the envelope-level checks in
  // export-import.js (right app tag, right format version, top-level keys present) while
  // still having a malformed nested shape — e.g. hand-edited, or corrupted in transit.
  // getNextDeep()/getProgressSummary() index directly into these objects with no
  // existence check, so a missing/wrong-type field here previously meant a crash the
  // *next* time the app tried to render, not a clear "this file is bad" message at
  // import time. Filling in sane defaults keeps the app usable either way.
  if (!state.settings || typeof state.settings !== 'object') state.settings = {};
  if (typeof state.settings.language !== 'string' || !['it', 'en'].includes(state.settings.language)) {
    state.settings.language = systemLanguage();
  }
  if (!state.settings.tracksEnabled || typeof state.settings.tracksEnabled !== 'object') {
    state.settings.tracksEnabled = { '0': true, 'A': true, 'B': false, 'C': false, 'D': false };
  }
  // unitsDisabled did not exist before Section 4's per-unit opt-in/out feature. Its absence,
  // per track or entirely, means exactly what an empty array means: nothing disabled within
  // that track, i.e. today's pre-feature behavior. Backfilling it this way, rather than
  // requiring it to exist, is what lets a backup exported before this feature shipped import
  // cleanly with zero forced re-configuration (see export-import.js).
  if (!state.settings.unitsDisabled || typeof state.settings.unitsDisabled !== 'object') {
    state.settings.unitsDisabled = {};
  }
  MACRO_ORDER.forEach(track => {
    if (typeof state.settings.tracksEnabled[track] !== 'boolean') state.settings.tracksEnabled[track] = false;
    if (!Array.isArray(state.settings.unitsDisabled[track])) state.settings.unitsDisabled[track] = [];
    if (!Array.isArray(state.deepDone[track])) state.deepDone[track] = [];
    if (typeof state.trackOnboardingSeen[track] !== 'boolean') state.trackOnboardingSeen[track] = false;
  });
  // Track B units 1-7 (Mindfulness overlap with Track A) used to be filtered out of the
  // queue by hard-coded logic keyed off Track A's on/off state — invisibly, with no
  // per-unit toggle able to override it and nothing in Settings showing that anything
  // was being skipped. That rule is gone; those units are just ordinary per-unit
  // defaults now: disabled out of the box, switchable regardless of Track A. For
  // someone upgrading from before this change, seed that starting point exactly once
  // (guarded by trackBOverlapSeeded) — but only for whichever half of the old rule
  // actually applied to them: the rule only ever hid units 1-7 while Track A was on,
  // so anyone who had Track A off already had these seven units live, possibly with
  // real progress in them, and this migration must not silently pull those out from
  // under someone mid-flow. After this runs once, it's a normal setting like any
  // other — this block never touches it again.
  if (!state.trackBOverlapSeeded) {
    if (state.settings.tracksEnabled['A']) {
      const arr = state.settings.unitsDisabled['B'];
      [1, 2, 3, 4, 5, 6, 7].forEach(u => { if (!arr.includes(u)) arr.push(u); });
    }
    state.trackBOverlapSeeded = true;
  }
  if (!state.settings.reminder || typeof state.settings.reminder !== 'object') {
    state.settings.reminder = { enabled: false, time: '20:00' };
  }
  // SPEC:R11 a backup file is outside input: reminder.time ends up in Settings' markup and
  // in the native alarm's hour and minute, so anything but a 24-hour HH:MM falls back too.
  if (typeof state.settings.reminder.enabled !== 'boolean') state.settings.reminder.enabled = false;
  if (!isValidReminderTime(state.settings.reminder.time)) state.settings.reminder.time = '20:00';
  // fontScale did not exist before the text-size setting shipped, and a hand-edited or
  // otherwise corrupted backup could carry a value outside FONT_SCALE_STEPS (e.g. a
  // stray float, or something below the 100% floor) — either way, falling back to 1
  // is always safe since every layout was designed against that baseline.
  if (typeof state.settings.fontScale !== 'number' || !FONT_SCALE_STEPS.includes(state.settings.fontScale)) {
    state.settings.fontScale = 1;
  }
  if (!state.lightRecents || typeof state.lightRecents !== 'object') state.lightRecents = {};
  LIGHT_CATEGORIES.forEach(cat => {
    if (!Array.isArray(state.lightRecents[cat])) state.lightRecents[cat] = [];
  });
  if (!Array.isArray(state.history)) state.history = [];
  // Undo reads h.date of every entry; mergeStates() already skips non-objects the same way.
  state.history = state.history.filter(h => h && typeof h === 'object');
  // SPEC:R11 Replace keeps a backup's session when it is dated today (R29), and every screen
  // reads it without checks: a session without a session's shape is dropped, and
  // getTodaysSession() builds a new one, instead of Today and Settings failing to render.
  if (state.today !== null && !isValidSession(state.today)) state.today = null;

  return state;
}

function isValidSession(s) {
  if (!s || typeof s !== 'object' || typeof s.date !== 'string' || !Array.isArray(s.light)) return false;
  const lightOk = s.light.every(l => l && typeof l === 'object' && typeof l.id === 'string' &&
    LIGHT_CATEGORIES.includes(l.category) && typeof l.confirmed === 'boolean');
  if (!lightOk) return false;
  const d = s.deep;
  if (d === null) return true;
  if (!d || typeof d !== 'object' || !MACRO_ORDER.includes(d.track)) return false;
  if (d.needsOnboarding === true) return true;
  return typeof d.id === 'string' && typeof d.confirmed === 'boolean';
}

// Builds the ordered prompt-id list for one track, respecting, per Section 4, any units
// the person has individually switched off within an otherwise-enabled track.
// Track B's units 1-7 (which cover the same Mindfulness ground as Track A) used to be
// force-filtered out here whenever Track A was on, regardless of what — if anything —
// the person had chosen for them. That's gone: it's just an ordinary default now (seeded
// disabled in getDefaultState/migrateState below), toggleable from Settings like any other
// unit and independent of Track A's on/off state, since the old hard-coded rule left those
// phases invisible and unreachable with no way for the person to even know they existed.
// unitsDisabled defaults to {} so existing call sites (and the one-time legacy migration in
// migrateState, which runs before this feature's own backfill block below it) keep working
// unchanged when no per-unit state exists yet.
function buildTrackOrderedIds(trackId, unitsDisabled = {}) {
  const unitOrder = (DATA.trackUnitOrder[trackId] || []).slice();
  let units = unitOrder;
  const disabled = unitsDisabled[trackId] || [];
  if (disabled.length) {
    units = units.filter(u => !disabled.includes(u));
  }
  const byUnit = IDS_BY_TRACK_AND_UNIT[trackId] || {};
  const ordered = [];
  units.forEach(u => {
    (byUnit[u] || []).forEach(id => ordered.push(id));
  });
  return ordered;
}

// Full, unfiltered unit list for one track, in trackUnitOrder's sequence — for the Settings
// screen's per-unit checklist, which needs to show every unit (even ones a person has already
// disabled, so they can re-enable them) rather than the queue-eligible subset above. Each
// prompt within a unit repeats the same unit_name/unit_type, so the first one found is enough.
// `intro` is the same raw text getUnitIntro() surfaces via the "why this, right now?" card —
// returned here unmodified (not truncated) since building a short caption out of it is a
// display concern that belongs to app.js, which already owns markdown resolution and DOM work.
function getUnitList(trackId) {
  const unitOrder = DATA.trackUnitOrder[trackId] || [];
  const byUnit = IDS_BY_TRACK_AND_UNIT[trackId] || {};
  return unitOrder.map(u => {
    const firstId = (byUnit[u] || [])[0];
    const prompt = firstId !== undefined ? PROMPTS_BY_ID[firstId] : null;
    return {
      unit_num: u,
      unit_name: prompt ? prompt.unit_name : String(u),
      unit_type: prompt ? prompt.unit_type : '',
      intro: getUnitIntro(trackId, u)
    };
  });
}

// Returns the next deep-track candidate, or a signal that this track's onboarding note
// needs to be shown first (every track has one — see track_notes.json), or null if
// nothing is available.
function getNextDeep(state) {
  for (const track of MACRO_ORDER) {
    if (!state.settings.tracksEnabled[track]) continue;
    if (!state.trackOnboardingSeen[track]) {
      return { needsOnboarding: true, track };
    }
    const ids = buildTrackOrderedIds(track, state.settings.unitsDisabled);
    const done = new Set(state.deepDone[track] || []);
    const nextId = ids.find(id => !done.has(id));
    if (nextId !== undefined) {
      return { promptId: nextId, track, totalInTrack: ids.length };
    }
    // else this track is fully complete — fall through to the next enabled track
  }
  return null;
}

function pickLightPrompt(state, category, excludeIds) {
  const pool = LIGHT_BY_CATEGORY[category] || [];
  if (pool.length === 0) return null;
  const recents = state.lightRecents[category] || [];
  let candidates = pool.filter(p => !recents.includes(p.id) && !excludeIds.includes(p.id));
  if (candidates.length === 0) {
    // cooldown pool exhausted — reset and try again, still respecting this-session excludes
    candidates = pool.filter(p => !excludeIds.includes(p.id));
  }
  if (candidates.length === 0) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function shuffledCategories() {
  const arr = LIGHT_CATEGORIES.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Builds today's session: 1 deep-track candidate + 2 light candidates.
// If no deep candidate is available (nothing enabled, or everything finished),
// a 3rd light prompt fills its place so the day still offers 3 prompts.
function generateSession(state) {
  const deepResult = getNextDeep(state);
  const wantLightCount = (deepResult && !deepResult.needsOnboarding && deepResult.promptId) ? 2 : 3;

  const usedIds = [];
  const cats = shuffledCategories().slice(0, wantLightCount);
  const light = cats.map(cat => {
    const p = pickLightPrompt(state, cat, usedIds);
    if (p) usedIds.push(p.id);
    return p ? { id: p.id, category: cat, confirmed: false } : null;
  }).filter(Boolean);

  const session = {
    date: todayString(),
    deep: (deepResult && !deepResult.needsOnboarding && deepResult.promptId)
      ? { id: deepResult.promptId, track: deepResult.track, confirmed: false }
      : (deepResult && deepResult.needsOnboarding ? { needsOnboarding: true, track: deepResult.track } : null),
    light
  };
  return session;
}

function getTodaysSession(state, forceNew) {
  const today = todayString();
  if (!forceNew && state.today && state.today.date === today) {
    return state.today;
  }
  state.today = generateSession(state);
  return state.today;
}

function confirmDeep(state) {
  if (!state.today || !state.today.deep || state.today.deep.confirmed) return state;
  const track = state.today.deep.track;
  const id = state.today.deep.id;
  if (!Array.isArray(state.deepDone[track])) state.deepDone[track] = [];
  if (!state.deepDone[track].includes(id)) state.deepDone[track].push(id);
  state.today.deep.confirmed = true;
  state.history.push({ date: todayString(), type: 'deep', track, id });
  return state;
}

// Undoes an accidental confirmDeep. Mirrors confirmDeep's side effects exactly
// (deepDone, history) so the state is indistinguishable from one where the
// confirmation never happened.
function unconfirmDeep(state) {
  if (!state.today || !state.today.deep || !state.today.deep.confirmed) return state;
  const track = state.today.deep.track;
  const id = state.today.deep.id;
  if (Array.isArray(state.deepDone[track])) {
    const idx = state.deepDone[track].indexOf(id);
    if (idx !== -1) state.deepDone[track].splice(idx, 1);
  }
  state.today.deep.confirmed = false;
  const today = todayString();
  for (let i = state.history.length - 1; i >= 0; i--) {
    const h = state.history[i];
    if (h.date === today && h.type === 'deep' && h.id === id) {
      state.history.splice(i, 1);
      break;
    }
  }
  return state;
}

function confirmLight(state, slotIndex) {
  const slot = state.today.light[slotIndex];
  if (!slot || slot.confirmed) return state;
  slot.confirmed = true;
  const recents = state.lightRecents[slot.category] || (state.lightRecents[slot.category] = []);
  recents.push(slot.id);
  while (recents.length > RECENT_COOLDOWN) recents.shift();
  state.history.push({ date: todayString(), type: 'light', category: slot.category, id: slot.id });
  return state;
}

// Undoes an accidental confirmLight. Mirrors confirmLight's side effects
// (lightRecents, history) so the cooldown tracking isn't left polluted by a
// click the person didn't mean to make.
function unconfirmLight(state, slotIndex) {
  const slot = state.today.light[slotIndex];
  if (!slot || !slot.confirmed) return state;
  slot.confirmed = false;
  const recents = state.lightRecents[slot.category];
  if (recents) {
    const idx = recents.lastIndexOf(slot.id);
    if (idx !== -1) recents.splice(idx, 1);
  }
  const today = todayString();
  for (let i = state.history.length - 1; i >= 0; i--) {
    const h = state.history[i];
    if (h.date === today && h.type === 'light' && h.id === slot.id && h.category === slot.category) {
      state.history.splice(i, 1);
      break;
    }
  }
  return state;
}

function reshuffleLight(state, slotIndex) {
  const slot = state.today.light[slotIndex];
  if (!slot || slot.confirmed) return state;
  const usedIds = state.today.light.filter((_, i) => i !== slotIndex).map(s => s.id);
  const p = pickLightPrompt(state, slot.category, usedIds.concat([slot.id]));
  if (p) {
    state.today.light[slotIndex] = { id: p.id, category: slot.category, confirmed: false };
  }
  return state;
}

// Clears this track's onboarding gate and swaps today's deep slot from "needs
// onboarding" to its real first prompt (or the next enabled track's gate/prompt, or
// nothing, via the same getNextDeep() priority order). Deliberately does NOT call
// generateSession() — that would rebuild state.today.light from scratch too, silently
// discarding any light prompts already confirmed earlier today (nothing stops a person
// from doing today's light prompts before dismissing the onboarding card, since the
// onboarding card and the light cards render side by side). Only the deep slot changes
// here; light slots already on screen are left exactly as they are.
function acknowledgeTrackOnboarding(state, track) {
  state.trackOnboardingSeen[track] = true;

  const deepResult = getNextDeep(state);
  state.today.deep = (deepResult && !deepResult.needsOnboarding && deepResult.promptId)
    ? { id: deepResult.promptId, track: deepResult.track, confirmed: false }
    : (deepResult && deepResult.needsOnboarding ? { needsOnboarding: true, track: deepResult.track } : null);

  // A day that started with an onboarding gate showing was given 3 light prompts
  // (generateSession()'s rule: 3 light when no real deep prompt is available yet). Now
  // that a real deep prompt exists, a normal day is 1 deep + 2 light — drop back to 2 by
  // removing one *unconfirmed* light slot if there's room to, so nothing already written
  // today gets taken away. If all 3 are already confirmed, leave all 3 rather than
  // erasing a completed one just to hit the usual count.
  if (state.today.deep && !state.today.deep.needsOnboarding && state.today.light.length > 2) {
    const extraIdx = state.today.light.findIndex(l => !l.confirmed);
    if (extraIdx !== -1) state.today.light.splice(extraIdx, 1);
  }

  return state;
}

// SPEC:R41 Merge: combines a restored backup's state into the phone's without touching the
// phone's settings, light-prompt cooldown or today's session. Both arguments must already
// have been through migrateState(). Returns a new object; neither argument is changed.
//   deepDone            union per track (phone's ids first, then the file's new ones)
//   history             union; an entry with the same date, type and id as one already kept
//                       is a duplicate; sorted by date, ties keep phone-then-file order
//   trackOnboardingSeen seen if seen on either side
//   everything else     the phone's
// One repair: if today's deep prompt is unconfirmed and the file had already completed it,
// the deep slot moves on to the next prompt, so the phone never offers a done prompt.
function mergeStates(phoneState, fileState) {
  const merged = JSON.parse(JSON.stringify(phoneState));
  const file = fileState || {};

  MACRO_ORDER.forEach(track => {
    const kept = merged.deepDone[track] || (merged.deepDone[track] = []);
    ((file.deepDone && file.deepDone[track]) || []).forEach(id => {
      if (!kept.includes(id)) kept.push(id);
    });
    if (file.trackOnboardingSeen && file.trackOnboardingSeen[track] === true) {
      merged.trackOnboardingSeen[track] = true;
    }
  });

  const keyOf = h => `${h.date}|${h.type}|${h.id}`;
  const seen = new Set(merged.history.map(keyOf));
  (Array.isArray(file.history) ? file.history : []).forEach(h => {
    if (!h || typeof h !== 'object') return;
    const k = keyOf(h);
    if (seen.has(k)) return;
    seen.add(k);
    merged.history.push(JSON.parse(JSON.stringify(h)));
  });
  merged.history = merged.history
    .map((h, i) => ({ h, i }))
    .sort((a, b) => (a.h.date < b.h.date ? -1 : a.h.date > b.h.date ? 1 : a.i - b.i))
    .map(x => x.h);

  const deep = merged.today && merged.today.deep;
  if (deep && deep.id !== undefined && !deep.confirmed && (merged.deepDone[deep.track] || []).includes(deep.id)) {
    const next = getNextDeep(merged);
    merged.today.deep = (next && !next.needsOnboarding && next.promptId)
      ? { id: next.promptId, track: next.track, confirmed: false }
      : (next && next.needsOnboarding ? { needsOnboarding: true, track: next.track } : null);
  }
  return merged;
}

function getPromptById(id) {
  return PROMPTS_BY_ID[id] || null;
}
function getLightById(id) {
  return LIGHT_BY_ID[id] || null;
}
function getUnitIntro(track, unitNum) {
  const found = DATA.unitIntros.find(u => u.track === track && u.unit_num === unitNum);
  return found ? found.intro : '';
}
function getResearchForCategory(category) {
  return DATA.researchLibrary.filter(r => r.linked_category === category);
}

// Progress summary per track, for the settings / progress screen.
function getProgressSummary(state) {
  return MACRO_ORDER.map(track => {
    const ids = buildTrackOrderedIds(track, state.settings.unitsDisabled);
    const done = new Set(state.deepDone[track] || []);
    const doneCount = ids.reduce((n, id) => n + (done.has(id) ? 1 : 0), 0);
    return { track, done: doneCount, total: ids.length, enabled: state.settings.tracksEnabled[track] };
  });
}

window.PenelopeEngine = {
  initEngine,
  getDefaultState,
  migrateState,
  isValidReminderTime,
  getTodaysSession,
  confirmDeep,
  unconfirmDeep,
  confirmLight,
  unconfirmLight,
  reshuffleLight,
  acknowledgeTrackOnboarding,
  mergeStates,
  getPromptById,
  getLightById,
  getUnitIntro,
  getUnitList,
  getResearchForCategory,
  getProgressSummary,
  MACRO_ORDER,
  LIGHT_CATEGORIES,
  FONT_SCALE_STEPS
};
