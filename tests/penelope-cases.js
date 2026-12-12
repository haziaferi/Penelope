// Test cases for the app's logic, shared by two runners:
//   - tests/engine.test.js runs them under `node --test` (CI, SPEC:R51 and SPEC:R52);
//   - a browser can run them too, by fetching the same sources (no Node needed).
// Each case loads fresh copies of the app's scripts into a fake `window`, so no case can
// leak state into another. Only assert.equal, assert.deepEqual and assert.ok are used.

function loadPenelope(sources, opts) {
  const options = opts || {};
  const win = {
    PenelopeStrings: { t: (lang, key) => key },
    Capacitor: options.capacitor || undefined
  };
  const nav = { languages: options.languages || ['it-IT'], language: (options.languages || ['it-IT'])[0] || '' };
  for (const name of ['queue-engine.js', 'export-import.js', 'markdown.js', 'notifications.js']) {
    // eslint-disable-next-line no-new-func
    new Function('window', 'navigator', 'document', sources[name])(win, nav, undefined);
  }
  return win;
}

// A small synthetic curriculum: every track has units with known prompt ids.
function testData() {
  const allPrompts = [];
  const add = (track, unit, ids) => ids.forEach(id => allPrompts.push({ id, track, unit_num: unit, unit_name: `${track}${unit}`, unit_type: '' }));
  add('0', 1, ['z1', 'z2']);
  add('A', 1, ['a1', 'a2']);
  add('A', 2, ['a3']);
  for (let u = 1; u <= 8; u++) add('B', u, [`b${u}`]);
  add('C', 1, ['c1']);
  add('D', 1, ['d1']);
  const lightPrompts = [];
  ['gratitude', 'expressive', 'savoring', 'values'].forEach(cat => {
    for (let i = 1; i <= 8; i++) lightPrompts.push({ id: `${cat}${i}`, category: cat });
  });
  return {
    allPrompts,
    lightPrompts,
    researchLibrary: [],
    unitIntros: [],
    trackNotes: {},
    trackUnitOrder: { '0': [1], A: [1, 2], B: [1, 2, 3, 4, 5, 6, 7, 8], C: [1], D: [1] },
    consolidatedSafety: ''
  };
}

function penelopeCases(sources, assert) {
  const fresh = (opts) => {
    const win = loadPenelope(sources, opts);
    win.PenelopeEngine.initEngine(testData());
    return win;
  };
  const allSeen = { '0': true, A: true, B: true, C: true, D: true };
  const clone = (o) => JSON.parse(JSON.stringify(o));

  return [
    ['SPEC:R22 a fresh state has Tracks 0 and A on, B, C and D off', () => {
      const E = fresh().PenelopeEngine;
      assert.deepEqual(E.getDefaultState().settings.tracksEnabled, { '0': true, A: true, B: false, C: false, D: false });
    }],

    ['SPEC:R34 the first language follows the system: Italian for Italian, English otherwise', () => {
      for (const [langs, expected] of [[['it-IT'], 'it'], [['it'], 'it'], [['IT-ch'], 'it'], [['en-GB'], 'en'], [['fr-FR'], 'en'], [['de'], 'en'], [[], 'en']]) {
        const E = fresh({ languages: langs }).PenelopeEngine;
        assert.equal(E.getDefaultState().settings.language, expected, `languages ${JSON.stringify(langs)}`);
      }
    }],

    ['SPEC:R34 a saved language is kept whatever the system language', () => {
      const E = fresh({ languages: ['it-IT'] }).PenelopeEngine;
      const s = E.getDefaultState();
      s.settings.language = 'en';
      assert.equal(E.migrateState(s).settings.language, 'en');
    }],

    ['SPEC:R35 the text size steps run from 100% to 200%', () => {
      const E = fresh().PenelopeEngine;
      assert.deepEqual(Array.from(E.FONT_SCALE_STEPS), [1, 1.15, 1.3, 1.5, 1.75, 2]);
    }],

    ['SPEC:R11 a damaged state is repaired, never left broken', () => {
      const E = fresh({ languages: ['fr-FR'] }).PenelopeEngine;
      const s = E.migrateState({ settings: { language: 'xx', fontScale: 1.7 }, history: 'nope' });
      assert.equal(s.settings.language, 'en');
      assert.equal(s.settings.fontScale, 1);
      assert.ok(Array.isArray(s.history));
      assert.deepEqual(s.settings.unitsDisabled.B, [1, 2, 3, 4, 5, 6, 7]);
      const h = E.migrateState({ history: [null, 3, 'x', { date: '2026-12-01', type: 'deep', track: 'A', id: 'a1' }] }).history;
      assert.deepEqual(h, [{ date: '2026-12-01', type: 'deep', track: 'A', id: 'a1' }]);
      assert.ok(Array.isArray(s.deepDone.A));
    }],

    ['SPEC:R11 a reminder from a damaged backup falls back to off at 20:00, a valid one is kept', () => {
      const E = fresh().PenelopeEngine;
      const bad = E.migrateState({ settings: { reminder: { enabled: 'yes', time: '"><img src=x onerror=alert(1)>' } } });
      assert.deepEqual(bad.settings.reminder, { enabled: false, time: '20:00' });
      for (const time of [7, '7:30', '24:00', '12:60', '12:30:00', '']) {
        assert.equal(E.migrateState({ settings: { reminder: { enabled: true, time } } }).settings.reminder.time, '20:00', JSON.stringify(time));
      }
      const good = E.migrateState({ settings: { reminder: { enabled: true, time: '07:30' } } });
      assert.deepEqual(good.settings.reminder, { enabled: true, time: '07:30' });
    }],

    ['SPEC:R11 a malformed session from a backup is dropped and rebuilt, a valid one is kept', () => {
      const E = fresh().PenelopeEngine;
      const s = E.getDefaultState();
      s.trackOnboardingSeen = clone(allSeen);
      E.getTodaysSession(s, true);
      const date = s.today.date;
      assert.deepEqual(E.migrateState(clone(s)).today, s.today);
      const broken = [
        'nope',
        { date, deep: null, light: 'nope' },
        { date, deep: { needsOnboarding: true, track: 'X' }, light: [] },
        { date, deep: { id: 'a1', track: 'A' }, light: [] },
        { date, deep: null, light: [{ id: 'l1', category: 'nope', confirmed: false }] },
        { date, light: [] }
      ];
      for (const today of broken) {
        const m = E.migrateState(Object.assign(clone(s), { today }));
        assert.equal(m.today, null, JSON.stringify(today));
        assert.ok(Array.isArray(E.getTodaysSession(m, false).light), JSON.stringify(today));
      }
      assert.equal(E.getPromptById('constructor'), null);
      assert.equal(E.getLightById('__proto__'), null);
    }],

    ['SPEC:R19 the deep prompt comes from the first enabled, unfinished track in order 0, A, B, C, D', () => {
      const E = fresh().PenelopeEngine;
      const s = E.getDefaultState();
      s.trackOnboardingSeen = clone(allSeen);
      s.settings.tracksEnabled = { '0': true, A: true, B: true, C: true, D: true };
      s.deepDone['0'] = ['z1', 'z2'];
      assert.equal(E.getTodaysSession(s, true).deep.id, 'a1');
    }],

    ['SPEC:R23 Track B starts at unit 8; switching unit 3 on offers it first', () => {
      const E = fresh().PenelopeEngine;
      const s = E.getDefaultState();
      s.trackOnboardingSeen = clone(allSeen);
      s.settings.tracksEnabled = { '0': false, A: false, B: true, C: false, D: false };
      assert.equal(E.getTodaysSession(s, true).deep.id, 'b8');
      s.settings.unitsDisabled.B = [1, 2, 4, 5, 6, 7];
      assert.equal(E.getTodaysSession(s, true).deep.id, 'b3');
    }],

    ['SPEC:R21 an unconfirmed deep prompt is offered again; a confirmed one moves on', () => {
      const E = fresh().PenelopeEngine;
      const s = E.getDefaultState();
      s.trackOnboardingSeen = clone(allSeen);
      assert.equal(E.getTodaysSession(s, true).deep.id, 'z1');
      assert.equal(E.getTodaysSession(s, true).deep.id, 'z1');
      E.confirmDeep(s);
      assert.equal(E.getTodaysSession(s, true).deep.id, 'z2');
    }],

    ['SPEC:R24 switching a unit off and on keeps its confirmed prompts done', () => {
      const E = fresh().PenelopeEngine;
      const s = E.getDefaultState();
      s.trackOnboardingSeen = clone(allSeen);
      s.settings.tracksEnabled = { '0': false, A: true, B: false, C: false, D: false };
      E.getTodaysSession(s, true);
      E.confirmDeep(s);
      s.settings.unitsDisabled.A = [1];
      assert.equal(E.getTodaysSession(s, true).deep.id, 'a3');
      s.settings.unitsDisabled.A = [];
      assert.equal(E.getTodaysSession(s, true).deep.id, 'a2');
      assert.deepEqual(s.deepDone.A, ['a1']);
    }],

    ['SPEC:R25 each enabled track shows its onboarding card once, in track order', () => {
      const E = fresh().PenelopeEngine;
      const s = E.getDefaultState();
      s.settings.tracksEnabled = { '0': true, A: true, B: true, C: true, D: true };
      s.deepDone = { '0': ['z1', 'z2'], A: ['a1', 'a2', 'a3'], B: ['b8'], C: ['c1'], D: [] };
      const shown = [];
      E.getTodaysSession(s, true);
      while (s.today.deep && s.today.deep.needsOnboarding) {
        shown.push(s.today.deep.track);
        E.acknowledgeTrackOnboarding(s, s.today.deep.track);
      }
      assert.deepEqual(shown, ['0', 'A', 'B', 'C', 'D']);
      assert.equal(s.today.deep.id, 'd1');
    }],

    ['SPEC:R27 a session draws its light prompts from different categories', () => {
      const E = fresh().PenelopeEngine;
      const s = E.getDefaultState();
      s.trackOnboardingSeen = clone(allSeen);
      for (let i = 0; i < 50; i++) {
        const light = E.getTodaysSession(s, true).light;
        assert.equal(light.length, 2);
        assert.ok(light[0].category !== light[1].category);
      }
    }],

    ['SPEC:R30 confirming then undoing leaves the state exactly as before', () => {
      const E = fresh().PenelopeEngine;
      const s = E.getDefaultState();
      s.trackOnboardingSeen = clone(allSeen);
      E.getTodaysSession(s, true);
      const before = clone(s);
      E.confirmDeep(s); E.confirmLight(s, 0);
      E.unconfirmLight(s, 0); E.unconfirmDeep(s);
      assert.deepEqual(clone(s), before);
    }],

    ['SPEC:R41 merge: completed prompts are combined per track', () => {
      const E = fresh().PenelopeEngine;
      const phone = E.getDefaultState(); phone.deepDone.A = ['a1'];
      const file = E.getDefaultState(); file.deepDone.A = ['a1', 'a2']; file.deepDone.C = ['c1'];
      const m = E.mergeStates(phone, file);
      assert.deepEqual(m.deepDone.A, ['a1', 'a2']);
      assert.deepEqual(m.deepDone.C, ['c1']);
    }],

    ['SPEC:R41 merge: history is combined without duplicates and sorted by date', () => {
      const E = fresh().PenelopeEngine;
      const phone = E.getDefaultState();
      phone.history = [{ date: '2026-03-02', type: 'deep', track: 'A', id: 'a1' }];
      const file = E.getDefaultState();
      file.history = [
        { date: '2026-03-01', type: 'light', category: 'values', id: 'values1' },
        { date: '2026-03-02', type: 'deep', track: 'A', id: 'a1' }
      ];
      const m = E.mergeStates(phone, file);
      assert.deepEqual(m.history.map(h => h.id), ['values1', 'a1']);
    }],

    ['SPEC:R41 merge: settings, light cooldown and today stay the phone\'s; onboarding seen on either side', () => {
      const E = fresh().PenelopeEngine;
      const phone = E.getDefaultState();
      phone.settings.language = 'en'; phone.settings.fontScale = 1.3;
      phone.lightRecents.values = ['values1'];
      phone.trackOnboardingSeen.A = true;
      const file = E.getDefaultState();
      file.settings.language = 'it'; file.settings.fontScale = 2;
      file.lightRecents.values = ['values5'];
      file.trackOnboardingSeen.C = true;
      const m = E.mergeStates(phone, file);
      assert.deepEqual(m.settings, phone.settings);
      assert.deepEqual(m.lightRecents, phone.lightRecents);
      assert.equal(m.trackOnboardingSeen.A, true);
      assert.equal(m.trackOnboardingSeen.C, true);
      assert.equal(m.trackOnboardingSeen.B, false);
    }],

    ['SPEC:R41 merge: today\'s unconfirmed deep prompt moves on when the file already completed it', () => {
      const E = fresh().PenelopeEngine;
      const phone = E.getDefaultState();
      phone.trackOnboardingSeen = clone(allSeen);
      E.getTodaysSession(phone, true);
      assert.equal(phone.today.deep.id, 'z1');
      const file = E.getDefaultState(); file.deepDone['0'] = ['z1'];
      const m = E.mergeStates(phone, file);
      assert.equal(m.today.deep.id, 'z2');
      assert.equal(phone.today.deep.id, 'z1', 'the phone state passed in is not changed');
    }],

    ['SPEC:R41 replace: the restored state is the file\'s, repaired', () => {
      const E = fresh().PenelopeEngine;
      const file = E.getDefaultState(); file.deepDone.A = ['a1']; file.settings.fontScale = 1.75;
      const restored = E.migrateState(clone(file));
      assert.deepEqual(restored.deepDone.A, ['a1']);
      assert.equal(restored.settings.fontScale, 1.75);
    }],

    ['SPEC:R40 restore accepts a file tagged patina and refuses a newer format or another app', async () => {
      const results = {};
      for (const [name, envelope] of [
        ['patina', { app: 'patina', formatVersion: 1, state: { settings: {}, lightRecents: {}, history: [] } }],
        ['newer', { app: 'penelope', formatVersion: 2, state: { settings: {}, lightRecents: {}, history: [] } }],
        ['other', { app: 'other', formatVersion: 1, state: { settings: {}, lightRecents: {}, history: [] } }]
      ]) {
        const capacitor = { Plugins: { ExportImport: { importData: async () => ({ json: JSON.stringify(envelope) }) } } };
        const X = loadPenelope(sources, { capacitor }).PenelopeExportImport;
        results[name] = await X.importState('en');
      }
      assert.equal(results.patina.ok, true);
      assert.equal(results.newer.error, 'backup.error.newerVersion');
      assert.equal(results.other.error, 'backup.error.notExported');
    }],

    ['SPEC:R40 restore refuses a file larger than the backup limit', async () => {
      const big = 'x'.repeat(10 * 1024 * 1024 + 1);
      const capacitor = { Plugins: { ExportImport: { importData: async () => ({ json: big }) } } };
      const X = loadPenelope(sources, { capacitor }).PenelopeExportImport;
      const result = await X.importState('en');
      assert.equal(result.error, 'backup.error.readFailed');
    }],

    ['SPEC:R37 exact alarms are flagged only when the plugin reports exact_alarm not granted', async () => {
      const capacitorWith = (exactSetting) => ({ Plugins: {
        LocalNotifications: Object.assign({ checkPermissions: async () => ({ display: 'granted' }) }, exactSetting),
        Power: { isIgnoringBatteryOptimizations: async () => ({ ignoring: true }) }
      } });
      const statusFor = (exactSetting) =>
        loadPenelope(sources, { capacitor: capacitorWith(exactSetting) }).PenelopeNotifications.getReliabilityStatus();
      const granted = await statusFor({ checkExactNotificationSetting: async () => ({ exact_alarm: 'granted' }) });
      assert.equal(granted.exactAlarms, true);
      assert.equal(granted.allGood, true);
      const denied = await statusFor({ checkExactNotificationSetting: async () => ({ exact_alarm: 'denied' }) });
      assert.equal(denied.exactAlarms, false);
      assert.equal(denied.allGood, false);
      assert.equal((await statusFor({})).exactAlarms, true, 'plugin without the method');
      const throws = await statusFor({ checkExactNotificationSetting: async () => { throw new Error('unsupported'); } });
      assert.equal(throws.exactAlarms, true, 'method that throws');
    }],

    ['SPEC:R18 gender-neutral asterisks render literally, and bold around them still renders', () => {
      const M = loadPenelope(sources).PenelopeMarkdown;
      const plain = M.mdInline('Lavoro sul* bambin* interiori');
      assert.ok(plain.includes('sul* bambin*'), plain);
      assert.ok(!plain.includes('<em>'), plain);
      const bold = M.mdInline('**per tutt* noi** oggi');
      assert.equal((bold.match(/<strong>/g) || []).length, 1, bold);
      assert.ok(bold.includes('tutt*'), bold);
    }],

    ['SPEC:R37 coming back re-arms a missing reminder once notifications are allowed, and never asks', async () => {
      const plugin = (display, pendingIds) => {
        const calls = [];
        const LocalNotifications = {
          checkPermissions: async () => ({ display }),
          requestPermissions: async () => { calls.push('request'); return { display }; },
          getPending: async () => ({ notifications: pendingIds.map(id => ({ id })) }),
          cancel: async () => { calls.push('cancel'); },
          schedule: async (opts) => {
            if (display !== 'granted') throw new Error('Notifications not enabled on this device');
            calls.push('schedule ' + JSON.stringify(opts.notifications[0].schedule.on));
          }
        };
        const N = loadPenelope(sources, { capacitor: { Plugins: { LocalNotifications } } }).PenelopeNotifications;
        return { N, calls };
      };
      const refused = plugin('denied', []);
      assert.equal(await refused.N.rearmIfMissing('21:05', 'en'), false);
      assert.deepEqual(refused.calls, [], 'refused: nothing scheduled, nothing asked');
      const granted = plugin('granted', []);
      assert.equal(await granted.N.rearmIfMissing('21:05', 'en'), true);
      assert.deepEqual(granted.calls, ['cancel', 'schedule {"hour":21,"minute":5}'], 'granted, no alarm: re-armed without asking');
      const armed = plugin('granted', [1]);
      assert.equal(await armed.N.rearmIfMissing('21:05', 'en'), false);
      assert.deepEqual(armed.calls, [], 'granted, alarm pending: left alone');
    }]
  ];
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { penelopeCases, loadPenelope };
} else {
  window.penelopeCases = penelopeCases;
}
