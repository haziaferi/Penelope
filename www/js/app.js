// app.js — screens, rendering, and event wiring.

let STATE = null;
let APP_DATA = null;
// Which tracks currently have their per-unit checklist expanded in Settings (Section 4).
// Lives outside STATE deliberately: it's view-only scroll-position-like UI state, not
// something that should ever be persisted, exported in a backup, or survive a reload.
let EXPANDED_TRACKS = new Set();

// Thin wrappers around strings.js, always reading the current language off STATE so every
// render function can just call t('some.key') without threading a language argument through.
function lang() { return (STATE && STATE.settings && STATE.settings.language) || 'it'; }
function t(key, vars) { return window.PenelopeStrings.t(lang(), key, vars); }
function trackMeta(track) { return window.PenelopeStrings.TRACK_META[lang()][track]; }
function tierLabel(tierNum) { return window.PenelopeStrings.TIER_LABELS[lang()][tierNum] || ''; }
function categoryLabel(category) { return window.PenelopeStrings.CATEGORY_LABELS[lang()][category] || category; }

// Pushes STATE.settings.fontScale onto the <html> element as --font-scale, which every
// font-size in style.css (and every inline font-size in this file) is expressed in terms
// of via calc(). One property, applied once here, is what makes "make everything bigger"
// a single source of truth instead of a value threaded through dozens of call sites.
function applyFontScale() {
  const scale = (STATE && STATE.settings && STATE.settings.fontScale) || 1;
  document.documentElement.style.setProperty('--font-scale', scale);
}

async function boot() {
  window.PenelopePWA.registerServiceWorker();
  window.PenelopePWA.requestPersistentStorage();

  const saved = await window.PenelopeStorage.loadState();
  STATE = saved ? window.PenelopeEngine.migrateState(saved) : window.PenelopeEngine.getDefaultState();
  applyFontScale();

  APP_DATA = await loadAllData(lang());
  window.PenelopeEngine.initEngine(APP_DATA);
  applyStaticStrings();

  window.PenelopeEngine.getTodaysSession(STATE, false);
  await persist();

  wireNav();
  wireSupport();
  wireRoadmap();
  wireLifecycle();
  renderToday();
  renderProgress();
  renderSapere();
  renderSettings();

  // Defensive re-arm: the native alarm is meant to survive the app being closed on its
  // own, but exact-alarm permission and OEM battery managers can both silently drop it
  // between sessions. Re-scheduling here is cheap and idempotent (it cancels + re-sets),
  // so every launch is a free chance to heal a reminder that quietly stopped firing.
  if (STATE.settings.reminder.enabled) {
    window.PenelopeNotifications.scheduleDailyReminder(STATE.settings.reminder.time, lang(), { ask: false })
      .catch(err => console.warn('reminder re-arm failed', err));
  }

  // Web build only: a real background alarm isn't possible offline in a browser, so this
  // is the closest honest substitute — a one-time nudge on open, if the reminder time has
  // already passed today and today's writing isn't done yet.
  const session = STATE.today;
  const todayFullyDone = (session.deep ? session.deep.confirmed : true) &&
    session.light.every(l => l.confirmed);
  window.PenelopeNotifications.checkAndNudgeIfDue(STATE, todayFullyDone);
}

// Sets the small, fixed set of static index.html strings (nav labels, page titles/subs that
// aren't rendered dynamically, the support button, the save-warning banner) for the current
// language. Called on boot and again whenever the language switcher changes STATE.settings.language.
function applyStaticStrings() {
  document.documentElement.lang = lang();
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => {
    el.setAttribute('aria-label', t(el.dataset.i18nAria));
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder));
  });
}

async function loadAllData(lang) {
  const [allPrompts, lightPrompts, researchLibrary, glossary, unitIntros, trackNotes, trackUnitOrder, consolidatedSafety, roadmap] = await Promise.all([
    fetch(`data/${lang}/all_prompts.json`).then(r => r.json()),
    fetch(`data/${lang}/light_prompts.json`).then(r => r.json()),
    fetch(`data/${lang}/research_library.json`).then(r => r.json()),
    fetch(`data/${lang}/glossary.json`).then(r => r.json()),
    fetch(`data/${lang}/unit_intros.json`).then(r => r.json()),
    fetch(`data/${lang}/track_notes.json`).then(r => r.json()),
    fetch(`data/${lang}/track_unit_order.json`).then(r => r.json()),
    fetch(`data/${lang}/consolidated_safety.md`).then(r => r.text()),
    fetch(`data/${lang}/roadmap.md`).then(r => r.text())
  ]);
  return { allPrompts, lightPrompts, researchLibrary, glossary, unitIntros, trackNotes, trackUnitOrder, consolidatedSafety, roadmap };
}

async function persist() {
  const ok = await window.PenelopeStorage.saveState(STATE);
  const banner = document.getElementById('saveWarning');
  if (banner) banner.hidden = ok;
}

// ---------- Navigation ----------
function wireNav() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => showScreen(btn.dataset.screen));
  });
  wireBottomNavHeight();
}
// SPEC:R35 the nav grows with the text size (and with a label that wraps), so its measured
// height, not a fixed guess, sets how much room main leaves below the last line.
function wireBottomNavHeight() {
  const nav = document.querySelector('.bottomnav');
  if (!nav) return;
  const apply = () => document.documentElement.style.setProperty('--bottomnav-height', nav.getBoundingClientRect().height + 'px');
  apply();
  if (window.ResizeObserver) new ResizeObserver(apply).observe(nav);
}
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => { b.classList.remove('active'); b.removeAttribute('aria-current'); });
  document.getElementById('screen-' + name).classList.add('active');
  const current = document.querySelector('.nav-btn[data-screen="' + name + '"]');
  current.classList.add('active');
  // The active tab differs from the others by weight only; screen readers get it from here.
  current.setAttribute('aria-current', 'page');
}

// The "Fix" buttons in Settings launch a system Settings screen via an Android intent —
// that native call resolves as soon as the screen opens, not when the user comes back,
// so re-checking status right after the tap would just show "still not fixed" while the
// user is still looking at Settings. Re-checking on app resume instead catches the real
// moment the user returns having (maybe) granted it.
function wireLifecycle() {
  const App = window.Capacitor && window.Capacitor.Plugins ? window.Capacitor.Plugins.App : null;
  if (!App) return;
  App.addListener('appStateChange', ({ isActive }) => {
    if (!isActive) return;
    // SPEC:R37 a permission granted outside the app leaves no alarm behind until re-armed.
    if (STATE.settings.reminder.enabled) {
      window.PenelopeNotifications.rearmIfMissing(STATE.settings.reminder.time, lang())
        .catch(err => console.warn('reminder re-arm on resume failed', err));
    }
    renderReminderReliability();
  });
  // SPEC:R57 Back closes the topmost sheet first, then returns to Today from another tab,
  // and leaves the app only from Today. With a listener present Capacitor no longer exits
  // on its own, so the last step is explicit.
  App.addListener('backButton', () => {
    if (closeTopSheet()) return;
    const active = document.querySelector('.screen.active');
    if (active && active.id !== 'screen-today') {
      showScreen('today');
      return;
    }
    App.exitApp();
  });
}

// ---------- Support (persistent, Italian resources) ----------
function wireSupport() {
  document.getElementById('supportFab').addEventListener('click', openSupportOverlay);
}
function wireRoadmap() {
  document.getElementById('openRoadmapBtn').addEventListener('click', () => {
    openDescriptionSheet(t('settings.roadmapTitle'), APP_DATA.roadmap);
  });
}
// Shared bottom-sheet plumbing (backdrop, tap-outside-to-close, append/remove) for any
// full-screen sheet the app pops up over the current screen. Callers supply their own
// inner markup — including their own close button carrying data-sheet-close — rather
// than this function imposing a fixed title/body/button shape, since the support sheet
// (resources list + safety note) and the description sheets below don't share a layout,
// only the mechanics of being a dismissible sheet.
function openSheet(innerHtml) {
  const overlay = document.createElement('div');
  overlay.className = 'support-overlay';
  // No aria-modal: it would hide the Support button, which stays reachable over every sheet (SPEC:R05).
  overlay.innerHTML = `<div class="support-sheet" role="dialog">${innerHtml}</div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  const closeBtn = overlay.querySelector('[data-sheet-close]');
  if (closeBtn) closeBtn.addEventListener('click', () => overlay.remove());
  return overlay;
}

// Closes the most recently opened sheet; false when none is open.
function closeTopSheet() {
  const sheets = document.querySelectorAll('.support-overlay');
  if (!sheets.length) return false;
  sheets[sheets.length - 1].remove();
  return true;
}

// Escape (a hardware keyboard) closes the topmost sheet, as a tap outside it does.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeTopSheet();
});

// SPEC:R05 the Support button stays above every sheet, so it can be tapped while one is
// open: the Support sheet then opens on top, and closing it returns to the sheet beneath.
// A second tap while the Support sheet is already open does nothing.
function openSupportOverlay() {
  if (document.querySelector('.support-overlay[data-sheet="support"]')) return;
  const resources = window.PenelopeStrings.SUPPORT_RESOURCES[lang()] || window.PenelopeStrings.SUPPORT_RESOURCES.it;
  const overlay = openSheet(`
    <h1 class="page-title">${t('support.heading')}</h1>
    <p class="page-sub">${t('support.intro')}</p>

    ${resources.map(r => `
      <div class="support-card">
        <h3>${renderInlineText(r.title)}</h3>
        <div class="support-number"><a href="${r.action}">${renderInlineText(r.display)}</a></div>
        <p class="support-note">${renderInlineText(r.note)}</p>
      </div>
    `).join('')}

    <div class="notice-card sans">${window.PenelopeMarkdown.mdBlock(APP_DATA.consolidatedSafety)}</div>

    <button class="btn btn-ghost btn-block" data-sheet-close>${t('common.close')}</button>
  `);
  overlay.dataset.sheet = 'support';
}

// Re-readable full text for a track note or a unit intro — the same content already
// shown once (track notes at track onboarding, unit intros on the "why this, right now?"
// Today card) but with no way back to it afterward. `bodies` can be one markdown string
// or an array of them (a track's onboarding note plus its optional phase-0 intro render
// as two separate notice-cards, exactly like the onboarding card itself, rather than
// being concatenated into one block).
function openDescriptionSheet(title, bodies) {
  const blocks = (Array.isArray(bodies) ? bodies : [bodies]).filter(Boolean);
  openSheet(`
    <h1 class="page-title">${renderInlineText(title)}</h1>
    ${blocks.map((b, i) => `<div class="notice-card sans"${i > 0 ? ' style="margin-top:var(--space-sm);"' : ''}>${window.PenelopeMarkdown.mdBlock(b)}</div>`).join('')}
    <button class="btn btn-ghost btn-block" data-sheet-close style="margin-top:var(--space-md);">${t('common.close')}</button>
  `);
}

function renderInlineText(str) {
  return window.PenelopeMarkdown.mdInline(str);
}

// ---------- Today screen ----------
function tierDot(tier) {
  const t = Math.min(4, Math.max(1, tier || 1));
  return `<span class="tier-dot t${t}"></span>`;
}

function renderToday() {
  const session = STATE.today;
  const container = document.getElementById('todayCards');
  container.innerHTML = '';
  const doneCount = (session.deep && session.deep.confirmed ? 1 : 0) +
    session.light.filter(l => l.confirmed).length;
  const totalCount = (session.deep ? 1 : 0) + session.light.length;
  document.getElementById('todaySubline').textContent = t('today.subline', { done: doneCount, total: totalCount });

  // Deep-track slot
  if (session.deep && session.deep.needsOnboarding) {
    container.appendChild(renderTrackOnboardingCard(session.deep.track));
  } else if (session.deep) {
    container.appendChild(renderDeepCard(session.deep));
  }

  // Light slots
  session.light.forEach((slot, i) => {
    container.appendChild(renderLightCard(slot, i));
  });
}

function renderDeepCard(deepSlot) {
  const prompt = window.PenelopeEngine.getPromptById(deepSlot.id);
  const card = document.createElement('div');
  card.className = 'card';

  if (!prompt) {
    // Defensive: shouldn't happen given how queue-engine builds ids, but a future data
    // edit that breaks an id reference shouldn't hard-crash the Today screen.
    card.innerHTML = `<p class="prompt-text">${t('deep.loadError')}</p>`;
    return card;
  }

  const tierNum = prompt.tier;
  const intro = window.PenelopeEngine.getUnitIntro(prompt.track, prompt.unit_num);
  const introId = 'intro-' + prompt.id;

  card.innerHTML = `
    <div class="card-label">${tierDot(tierNum)} ${trackMeta(prompt.track).name} · ${tierLabel(tierNum)}</div>
    <p class="prompt-text">${renderInlineText(prompt.text)}</p>
    ${intro ? `<button class="btn btn-ghost" style="margin-bottom:var(--space-md);" id="${introId}-btn">${t('deep.whyThisNow')}</button>
    <div class="notice-card deep" id="${introId}" style="display:none;">${window.PenelopeMarkdown.mdBlock(intro)}</div>` : ''}
    <div class="card-footer">
      <span class="unit-name">${renderInlineText(prompt.unit_name)}</span>
      <div class="row-flex tight">
        ${deepSlot.confirmed ? `<button class="btn btn-ghost" id="deep-undo-btn">${t('common.undo')}</button>` : ''}
        ${deepSlot.confirmed
          ? `<span class="written-label">${t('common.written')}</span>`
          : `<button class="btn btn-confirm" id="deep-confirm-btn">${t('common.markWritten')}</button>`}
      </div>
    </div>
  `;
  // innerHTML assignment above is synchronous, so the elements below already exist —
  // no setTimeout needed to "wait" for them (previously wrapped these listeners in a
  // setTimeout(fn, 0) that did nothing but add a needless tick of delay).
  if (intro) {
    card.querySelector(`#${introId}-btn`).addEventListener('click', () => {
      const el = card.querySelector(`#${introId}`);
      el.style.display = el.style.display === 'none' ? 'block' : 'none';
    });
  }
  if (!deepSlot.confirmed) {
    card.querySelector('#deep-confirm-btn').addEventListener('click', async () => {
      window.PenelopeEngine.confirmDeep(STATE);
      await persist();
      renderToday();
      renderProgress();
    });
  } else {
    const undoBtn = card.querySelector('#deep-undo-btn');
    if (undoBtn) {
      undoBtn.addEventListener('click', async () => {
        window.PenelopeEngine.unconfirmDeep(STATE);
        await persist();
        renderToday();
        renderProgress();
      });
    }
  }
  return card;
}

function renderLightCard(slot, index) {
  const prompt = window.PenelopeEngine.getLightById(slot.id);
  const card = document.createElement('div');
  card.className = 'card';

  if (!prompt) {
    // Defensive: same rationale as renderDeepCard — degrade gracefully instead of
    // throwing if a slot ever ends up pointing at a light-prompt id that doesn't exist.
    card.innerHTML = `<p class="prompt-text">${t('light.loadError')}</p>`;
    return card;
  }

  const research = window.PenelopeEngine.getResearchForCategory(slot.category);
  const researchId = 'research-' + index;

  card.innerHTML = `
    <div class="card-label">${renderInlineText(prompt.category_name)}</div>
    <p class="prompt-text">${renderInlineText(prompt.text)}</p>
    ${research.length ? `<button class="btn btn-ghost" style="margin-bottom:var(--space-md);" id="${researchId}-btn">${t('light.whyThisWorks')}</button>
    <div class="notice-card" id="${researchId}" style="display:none;">
      ${research.map(r => `<div class="research-title">${renderInlineText(r.title)}</div>${window.PenelopeMarkdown.mdResearchBody(r.body)}`).join('<hr class="hr-thin"/>')}
    </div>` : ''}
    <div class="card-footer">
      <span></span>
      <div class="row-flex tight">
        ${!slot.confirmed ? `<button class="btn btn-ghost" id="light-shuffle-${index}">${t('light.shuffle')}</button>` : ''}
        ${slot.confirmed ? `<button class="btn btn-ghost" id="light-undo-${index}">${t('common.undo')}</button>` : ''}
        ${slot.confirmed
          ? `<span class="written-label">${t('common.written')}</span>`
          : `<button class="btn btn-confirm" id="light-confirm-${index}">${t('common.markWritten')}</button>`}
      </div>
    </div>
  `;
  if (research.length) {
    card.querySelector(`#${researchId}-btn`).addEventListener('click', () => {
      const el = card.querySelector(`#${researchId}`);
      el.style.display = el.style.display === 'none' ? 'block' : 'none';
    });
  }
  if (!slot.confirmed) {
    card.querySelector(`#light-confirm-${index}`).addEventListener('click', async () => {
      window.PenelopeEngine.confirmLight(STATE, index);
      await persist();
      renderToday();
    });
    const shuffleBtn = card.querySelector(`#light-shuffle-${index}`);
    if (shuffleBtn) {
      shuffleBtn.addEventListener('click', async () => {
        window.PenelopeEngine.reshuffleLight(STATE, index);
        await persist();
        renderToday();
      });
    }
  } else {
    const undoBtn = card.querySelector(`#light-undo-${index}`);
    if (undoBtn) {
      undoBtn.addEventListener('click', async () => {
        window.PenelopeEngine.unconfirmLight(STATE, index);
        await persist();
        renderToday();
      });
    }
  }
  return card;
}

function renderTrackOnboardingCard(track) {
  const card = document.createElement('div');
  card.className = 'card';
  const note = APP_DATA.trackNotes[track] || '';
  const phase0Intro = window.PenelopeEngine.getUnitIntro(track, 0); // only Track C has one; renders nothing otherwise
  card.innerHTML = `
    <div class="card-label">${trackMeta(track).name}</div>
    <p class="prompt-text" style="font-size: calc(var(--font-scale) * 16px);">${t('onboarding.readIntro')}</p>
    <div class="notice-card deep">${window.PenelopeMarkdown.mdBlock(note)}</div>
    ${phase0Intro ? `<div class="notice-card deep" style="margin-top:var(--space-sm);">${window.PenelopeMarkdown.mdBlock(phase0Intro)}</div>` : ''}
    <div class="row-flex tight" style="margin-bottom:var(--space-sm);">
      <button type="button" class="btn btn-ghost btn-small" id="onboarding-roadmap-btn">${t('settings.roadmapButton')}</button>
    </div>
    <div class="card-footer">
      <span></span>
      <button class="btn btn-confirm" id="ack-onboarding-btn">${t('onboarding.continueBtn')}</button>
    </div>
  `;
  card.querySelector('#onboarding-roadmap-btn').addEventListener('click', () => {
    openDescriptionSheet(t('settings.roadmapTitle'), APP_DATA.roadmap);
  });
  card.querySelector('#ack-onboarding-btn').addEventListener('click', async () => {
    window.PenelopeEngine.acknowledgeTrackOnboarding(STATE, track);
    await persist();
    renderToday();
  });
  return card;
}

// ---------- Progress screen ----------
function renderProgress() {
  const list = document.getElementById('progressList');
  const summary = window.PenelopeEngine.getProgressSummary(STATE);
  list.innerHTML = summary.map(s => {
    const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
    return `
      <div class="card" style="opacity:${s.enabled ? 1 : 0.55};">
        <div class="card-label">${trackMeta(s.track).name}${s.enabled ? '' : t('progress.off')}</div>
        <div style="background:var(--color-border-solid); border-radius:8px; height:10px; overflow:hidden; margin-bottom:var(--space-xs);">
          <div style="background:var(--color-accent); height:100%; width:${pct}%;"></div>
        </div>
        <span class="streak-badge">${s.done} / ${s.total} ${t('progress.promptsUnit')}</span>
      </div>
    `;
  }).join('');
}

// ---------- Sapere screen (Glossario / Ricerche tabs, cross-linked + search) ----------
// Glossary terms and research entries share stable, language-independent ids
// (term.id / research.id, plus each research entry's linked_terms array), so the two
// tabs can cross-link even though the visible text is fully retranslated per language.
//
// The search bar merges both datasets into one column instead of adding a third,
// separate index: a research entry is "found via" any glossary term it's linked to
// (its linked_terms), not just its own title/body text, so typing a glossary term
// surfaces the research that backs it even when the research text never repeats the
// term verbatim. A lowercase, accent-stripped search index is built once per
// data/language load (buildSapereSearchIndex) rather than recomputed on every keystroke.
let SAPERE_SEARCH_INDEX = null;

function renderSapere() {
  SAPERE_SEARCH_INDEX = null;
  renderGlossarioView();
  renderRicercheView();
  wireSapereTabs();
  wireSapereSearch();
  wireSapereCrosslinks();
}

const DIACRITIC_MARKS_RE = new RegExp('[̀-ͯ]', 'g');
function normalizeSearchText(str) {
  return (str || '')
    .toString()
    .normalize('NFD')
    .replace(DIACRITIC_MARKS_RE, '')
    .toLowerCase();
}

// Glossary matches are deliberately narrow: title + track keywords (e.g. "DBT", "ACT",
// "Fondamenta", "Bambino interiore", "Recovery DCA") only — not the full definition/
// application body. Matching the full body overtriggers, since a common word buried in
// one term's explanation surfaces that term for queries that have nothing to do with it.
// Research entries don't have this problem (their title/body is what a query is actually
// about), so those still match on full text.
function glossaryTrackKeywords(track) {
  const meta = trackMeta(track);
  return [t('sapere.trackLabel.' + track), meta && meta.name].filter(Boolean).join(' ');
}

function buildSapereSearchIndex() {
  if (SAPERE_SEARCH_INDEX) return SAPERE_SEARCH_INDEX;
  const glossary = (APP_DATA.glossary || []).map(term => ({
    term,
    text: normalizeSearchText([term.term, glossaryTrackKeywords(term.track)].join(' '))
  }));
  const research = (APP_DATA.researchLibrary || []).map(r => ({
    research: r,
    text: normalizeSearchText([r.title, r.body].join(' '))
  }));
  SAPERE_SEARCH_INDEX = { glossary, research };
  return SAPERE_SEARCH_INDEX;
}

function renderTermCard(term, linkedResearch, opts) {
  const idPrefix = opts && opts.idPrefix || '';
  const linked = linkedResearch || [];
  return `
    <div class="term-card" id="${idPrefix}term-${term.id}">
      <div class="term-track-label">${renderInlineText(t('sapere.trackLabel.' + term.track))}</div>
      <h3 class="term-name">${renderInlineText(term.term)}</h3>
      <p class="term-block"><b>${renderInlineText(t('sapere.definitionLabel'))}</b> ${renderInlineText(term.definition)}</p>
      <p class="term-block"><b>${renderInlineText(t('sapere.applicationLabel'))}</b> ${renderInlineText(term.application)}</p>
      ${linked.length ? `
      <div class="crosslink-row">
        <span class="crosslink-label">${renderInlineText(t('sapere.linkedResearch'))}</span>
        ${linked.map(r => renderCrosslinkPill(r.title, 'research', r.id, opts)).join('')}
      </div>` : ''}
    </div>
  `;
}

function renderResearchCard(research, linkedTerms, opts) {
  const idPrefix = opts && opts.idPrefix || '';
  const linked = linkedTerms || [];
  return `
    <details class="research-card-outer" id="${idPrefix}research-${research.id}">
      <summary class="research-summary">
        <span class="r-title">${renderInlineText(research.title)}</span>
        <span class="r-chevron">›</span>
      </summary>
      <div class="research-body">
        ${window.PenelopeMarkdown.mdResearchBody(research.body)}
        ${linked.length ? `
        <div class="crosslink-row">
          <span class="crosslink-label">${renderInlineText(t('sapere.linkedTerm'))}</span>
          ${linked.map(term => renderCrosslinkPill(term.term, 'term', term.id, opts)).join('')}
        </div>` : ''}
      </div>
    </details>
  `;
}

// A pill either jumps within the view it's already in (when its target is also
// rendered there — always true inside a tab, and true inside search results whenever
// that target matched too) or switches tab first (data-tab set) when the target only
// exists in the other tab.
function renderCrosslinkPill(label, kind, id, opts) {
  const renderedHere = opts && opts.rendered && opts.rendered[kind] && opts.rendered[kind].has(id);
  const idPrefix = renderedHere ? (opts.idPrefix || '') : '';
  const tabAttr = renderedHere ? '' : ` data-tab="${kind === 'research' ? 'ricerche' : 'glossario'}"`;
  return `<button type="button" class="crosslink-pill"${tabAttr} data-target="${idPrefix}${kind}-${id}">${renderInlineText(label)}</button>`;
}

function renderGlossarioView() {
  const view = document.getElementById('view-glossario');
  const glossary = APP_DATA.glossary || [];
  const researchByTerm = groupResearchByTerm();
  // This tab only renders term cards — every research pill must switch to the Ricerche
  // tab, so the "rendered here" set for research is deliberately left empty.
  const rendered = { term: new Set(glossary.map(t => t.id)), research: new Set() };

  view.innerHTML = glossary.map(term => renderTermCard(term, researchByTerm[term.id], { rendered })).join('');
}

function renderRicercheView() {
  const view = document.getElementById('view-ricerche');
  const research = APP_DATA.researchLibrary || [];
  const glossaryById = groupGlossaryById();
  // Mirror of the above: only research cards render here, so term pills must always
  // switch to the Glossario tab.
  const rendered = { term: new Set(), research: new Set(research.map(r => r.id)) };

  view.innerHTML = research.map(r => {
    const linkedTerms = (r.linked_terms || []).map(id => glossaryById[id]).filter(Boolean);
    return renderResearchCard(r, linkedTerms, { rendered });
  }).join('');
}

function groupResearchByTerm() {
  const map = {};
  (APP_DATA.researchLibrary || []).forEach(r => {
    (r.linked_terms || []).forEach(termId => {
      if (!map[termId]) map[termId] = [];
      map[termId].push(r);
    });
  });
  return map;
}

function groupGlossaryById() {
  const map = {};
  (APP_DATA.glossary || []).forEach(term => { map[term.id] = term; });
  return map;
}

function wireSapereTabs() {
  const buttons = document.querySelectorAll('#sapereSegmented button');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => showSapereTab(btn.dataset.view));
  });
}

function showSapereTab(viewKey) {
  document.querySelectorAll('#sapereSegmented button').forEach(b => b.classList.toggle('active', b.dataset.view === viewKey));
  document.querySelectorAll('#screen-sapere .view').forEach(v => v.classList.remove('active'));
  document.getElementById('view-' + viewKey).classList.add('active');
}

// ---------- Sapere search (unified glossary + research column) ----------
let sapereSearchDebounce = null;

function wireSapereSearch() {
  const input = document.getElementById('sapereSearchInput');
  const clearBtn = document.getElementById('sapereSearchClear');
  if (!input) return;
  input.value = '';
  clearBtn.hidden = true;

  input.addEventListener('input', () => {
    clearBtn.hidden = !input.value;
    clearTimeout(sapereSearchDebounce);
    sapereSearchDebounce = setTimeout(() => applySapereSearch(input.value), 120);
  });
  clearBtn.addEventListener('click', () => {
    input.value = '';
    clearBtn.hidden = true;
    applySapereSearch('');
    input.focus();
  });
}

function isSapereSearchActive() {
  const view = document.getElementById('view-sapere-search');
  return !!view && view.classList.contains('active');
}

function applySapereSearch(rawQuery) {
  const query = normalizeSearchText(rawQuery.trim());
  const segmented = document.getElementById('sapereSegmented');

  if (!query) {
    segmented.hidden = false;
    document.getElementById('view-sapere-search').classList.remove('active');
    const activeBtn = document.querySelector('#sapereSegmented button.active') || document.querySelector('#sapereSegmented button');
    showSapereTab(activeBtn.dataset.view);
    return;
  }

  segmented.hidden = true;
  document.querySelectorAll('#screen-sapere .view').forEach(v => v.classList.remove('active'));
  renderSapereSearchResults(query);
  document.getElementById('view-sapere-search').classList.add('active');
  wireSapereCrosslinks();
}

function renderSapereSearchResults(query) {
  const view = document.getElementById('view-sapere-search');
  const index = buildSapereSearchIndex();
  const glossaryById = groupGlossaryById();
  const researchByTerm = groupResearchByTerm();

  const matchedTerms = index.glossary.filter(g => g.text.includes(query)).map(g => g.term);
  const matchedTermIds = new Set(matchedTerms.map(t => t.id));

  // A research entry counts as matched either by its own text, or because it's indexed
  // under a glossary term that matched (even if the research body never says the term).
  const directResearchMatches = index.research.filter(r => r.text.includes(query)).map(r => r.research);
  const viaTermResearch = matchedTerms.flatMap(term => researchByTerm[term.id] || []);
  const seenResearchIds = new Set();
  const allMatchedResearch = [...viaTermResearch, ...directResearchMatches].filter(r => {
    if (seenResearchIds.has(r.id)) return false;
    seenResearchIds.add(r.id);
    return true;
  });

  const rendered = { term: matchedTermIds, research: seenResearchIds };

  if (!matchedTerms.length && !allMatchedResearch.length) {
    view.innerHTML = `<p class="page-sub" style="margin-top:4px;">${renderInlineText(t('sapere.searchNoResults'))}</p>`;
    return;
  }

  const blocks = matchedTerms.map(term => {
    const linked = researchByTerm[term.id] || [];
    return renderTermCard(term, linked, { idPrefix: 'search-', rendered });
  });

  // Term cards above only show pills linking to their research (not the full body), so
  // every matched research entry — whether matched by its own text or indexed under a
  // matched term — still needs exactly one full card here.
  allMatchedResearch.forEach(r => {
    const linkedTerms = (r.linked_terms || []).map(id => glossaryById[id]).filter(Boolean);
    blocks.push(renderResearchCard(r, linkedTerms, { idPrefix: 'search-', rendered }));
  });

  view.innerHTML = blocks.join('');
}

// Cross-links: switch tab (if needed) or stay put, open the target <details> if it's a
// research item, then scroll to it and give it a brief highlight so the jump is legible.
function wireSapereCrosslinks() {
  document.querySelectorAll('#screen-sapere .crosslink-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      const tab = pill.dataset.tab;
      const targetId = pill.dataset.target;
      if (tab) {
        const input = document.getElementById('sapereSearchInput');
        if (input && input.value) {
          input.value = '';
          document.getElementById('sapereSearchClear').hidden = true;
          applySapereSearch('');
        }
        showSapereTab(tab);
      }
      requestAnimationFrame(() => {
        const target = document.getElementById(targetId);
        if (!target) return;
        if (target.tagName === 'DETAILS') target.open = true;
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        target.classList.remove('just-landed');
        void target.offsetWidth; // restart animation if clicked twice
        target.classList.add('just-landed');
      });
    });
  });
}

// ---------- Notification reliability ----------
// Only relevant once the reminder is turned on — an alarm that isn't scheduled has
// nothing to be unreliable about. Both checks are cheap and safe to re-run any time.
async function renderReminderReliability() {
  const box = document.getElementById('reminderReliability');
  if (!box) return;

  if (!STATE.settings.reminder.enabled) {
    box.innerHTML = '';
    return;
  }

  box.innerHTML = `<p style="font-size: calc(var(--font-scale) * 12.5px); color:var(--color-text-muted); margin:0;">${t('reminder.checking')}</p>`;
  const status = await window.PenelopeNotifications.getReliabilityStatus();

  if (status.web) {
    renderWebReminderStatus(box, status);
    return;
  }

  if (status.allGood) {
    box.innerHTML = `<p style="font-size: calc(var(--font-scale) * 12.5px); color:var(--color-text-muted); margin:0;">${t('reminder.allGood')}</p>`;
    return;
  }

  const issues = [];
  if (!status.notifications) {
    issues.push(`
      <div class="row-flex-between" style="margin-top:var(--space-2xs);">
        <span style="font-size: calc(var(--font-scale) * 12.5px); color:var(--color-text-muted);">${t('reminder.notificationsIssue')}</span>
        <button class="btn btn-ghost" id="fixNotifications" style="white-space:nowrap;">${t('reminder.fixBtn')}</button>
      </div>
    `);
  }
  if (!status.exactAlarms) {
    issues.push(`
      <div class="row-flex-between" style="margin-top:var(--space-2xs);">
        <span style="font-size: calc(var(--font-scale) * 12.5px); color:var(--color-text-muted);">${t('reminder.exactAlarmsIssue')}</span>
        <button class="btn btn-ghost" id="fixExactAlarms" style="white-space:nowrap;">${t('reminder.fixBtn')}</button>
      </div>
    `);
  }
  if (!status.batteryExempt) {
    issues.push(`
      <div class="row-flex-between" style="margin-top:var(--space-2xs);">
        <span style="font-size: calc(var(--font-scale) * 12.5px); color:var(--color-text-muted);">${t('reminder.batteryIssue')}</span>
        <button class="btn btn-ghost" id="fixBatteryOpt" style="white-space:nowrap;">${t('reminder.fixBtn')}</button>
      </div>
    `);
  }

  box.innerHTML = issues.join('');

  const notifBtn = box.querySelector('#fixNotifications');
  if (notifBtn) {
    notifBtn.addEventListener('click', async () => {
      // A granted dialog answers here; a trip to the system settings is re-checked on resume.
      if (await window.PenelopeNotifications.requestNotificationAccess()) {
        await window.PenelopeNotifications.scheduleDailyReminder(STATE.settings.reminder.time, lang(), { ask: false });
        renderReminderReliability();
      }
    });
  }
  const exactBtn = box.querySelector('#fixExactAlarms');
  if (exactBtn) {
    exactBtn.addEventListener('click', async () => {
      await window.PenelopeNotifications.requestExactAlarmsSetting();
      renderReminderReliability();
    });
  }
  const batteryBtn = box.querySelector('#fixBatteryOpt');
  if (batteryBtn) {
    batteryBtn.addEventListener('click', async () => {
      await window.PenelopeNotifications.requestBatteryExemption();
      renderReminderReliability();
    });
  }
}

// Web build: there is no background alarm here, full stop — WebKit and Chrome both give
// installed web apps no offline-capable way to fire a notification while closed. Saying so
// plainly, instead of showing "Fix" buttons that would imply this can be made to match the
// native app, is the honest version of this screen.
function renderWebReminderStatus(box, status) {
  if (!status.supported) {
    box.innerHTML = `<p style="font-size: calc(var(--font-scale) * 12.5px); color:var(--color-text-muted); margin:0;">${t('reminder.webNotSupported')}</p>`;
    return;
  }
  const base = `<p style="font-size: calc(var(--font-scale) * 12.5px); color:var(--color-text-muted); margin:0 0 var(--space-xs);">${t('reminder.webExplain')}</p>`;

  if (status.permission === 'granted') {
    box.innerHTML = base;
    return;
  }
  if (status.permission === 'denied') {
    box.innerHTML = base + `<p style="font-size: calc(var(--font-scale) * 12.5px); color:var(--color-text-muted); margin:0;">${t('reminder.webBlocked')}</p>`;
    return;
  }
  box.innerHTML = base + `
    <div class="row-flex-between">
      <span style="font-size: calc(var(--font-scale) * 12.5px); color:var(--color-text-muted);">${t('reminder.webNotYetAllowed')}</span>
      <button class="btn btn-ghost" id="enableWebNotif" style="white-space:nowrap;">${t('reminder.webEnableBtn')}</button>
    </div>
  `;
  const btn = box.querySelector('#enableWebNotif');
  if (btn) {
    btn.addEventListener('click', async () => {
      await window.PenelopeNotifications.requestPermission();
      renderReminderReliability();
    });
  }
}

// ---------- Settings screen ----------
// A track with every one of its units switched off already produces nothing in the
// queue — buildTrackOrderedIds() returns an empty id list for it, so getNextDeep()
// silently skips straight to the next enabled track. Leaving the master switch showing
// "on" in that state isn't wrong, just confusing: nothing about it is actually active.
// Called right after any edit that can empty a track out (a single unit toggle, or the
// "disable all" shortcut) so the switch always reflects what's really happening. Does
// NOT clear unitsDisabled — that's still exactly which units are off, same as flipping
// the master switch off by hand today; only turning it back ON clears that list, per
// the "start clean" behavior established when per-unit toggles shipped.
function turnOffTrackIfEmpty(track) {
  const units = window.PenelopeEngine.getUnitList(track);
  const disabled = STATE.settings.unitsDisabled[track] || [];
  if (units.length > 0 && disabled.length >= units.length) {
    STATE.settings.tracksEnabled[track] = false;
  }
}

// Mirror of turnOffTrackIfEmpty for the opposite direction: since buildTrackOrderedIds()
// gates every unit behind tracksEnabled[track] (queue-engine.js), a phase the person just
// switched on cannot actually appear in the queue while the track's own master switch is
// still off. Called right after any edit that can bring a track out of "fully empty" (a
// single phase toggle, or the "enable all" shortcut) so the master switch always reflects
// what the person just did, instead of silently discarding it until they also find and flip
// the separate track switch themselves.
function turnOnTrackIfNotEmpty(track) {
  STATE.settings.tracksEnabled[track] = true;
}

// Sets every phase of a track to the same on/off state in one place, so the master
// switch's change handler and the "enable/disable all" buttons can't drift apart —
// both now route through here instead of each maintaining their own copy of "what does
// turning everything on/off mean for unitsDisabled".
function setAllUnits(track, enabled) {
  STATE.settings.unitsDisabled[track] = enabled
    ? []
    : window.PenelopeEngine.getUnitList(track).map(u => u.unit_num);
}

function renderSettings() {
  renderLanguageCard();
  renderFontSizeCard();

  const list = document.getElementById('tracksToggleList');
  list.innerHTML = window.PenelopeEngine.MACRO_ORDER.map(track => {
    const meta = trackMeta(track);
    const trackOn = !!STATE.settings.tracksEnabled[track];
    const units = window.PenelopeEngine.getUnitList(track);
    const disabledUnits = (STATE.settings.unitsDisabled[track] || []).filter(u => units.some(x => x.unit_num === u));
    const enabledCount = units.length - disabledUnits.length;
    // Partial = this track is on, but not every unit within it is. "All units disabled"
    // is deliberately not representable here any more: the change handlers below turn
    // tracksEnabled[track] off the moment disabledUnits reaches every unit, so isPartial
    // (which requires trackOn) is never true for an empty track — it shows as a normal
    // off switch instead, matching what it actually does in the queue.
    const isPartial = trackOn && disabledUnits.length > 0;
    const expanded = EXPANDED_TRACKS.has(track);
    const trackNote = APP_DATA.trackNotes[track];
    return `
      <div class="toggle-row">
        <div class="toggle-info">
          <div class="toggle-title" id="track-title-${track}">${renderInlineText(meta.name)}</div>
          <div class="toggle-desc">${renderInlineText(meta.short)}</div>
          <div class="row-flex tight" style="margin-top:var(--space-xs);">
            ${trackNote ? `<button type="button" class="btn btn-ghost btn-small track-description" data-track="${track}">${t('settings.description')}</button>` : ''}
            ${units.length ? `
            <button type="button" class="btn btn-ghost btn-small unit-disclosure" data-track="${track}">
              <span class="unit-disclosure-chevron${expanded ? ' is-open' : ''}">›</span> ${t('settings.unitsOfTotal', { n: enabledCount, m: units.length })}
            </button>` : ''}
          </div>
        </div>
        <label class="switch">
          <input type="checkbox" class="track-toggle" data-track="${track}" ${trackOn ? 'checked' : ''} data-partial="${isPartial}" aria-labelledby="track-title-${track}" />
          <span class="slider"></span>
        </label>
      </div>
      ${units.length && expanded ? `
      <div class="unit-list" data-track="${track}">
        <div class="row-flex tight" style="margin-bottom:var(--space-xs);">
          <button type="button" class="btn btn-ghost btn-small" data-unit-action="enableAll" data-track="${track}">${t('settings.enableAllUnits')}</button>
          <button type="button" class="btn btn-ghost btn-small" data-unit-action="disableAll" data-track="${track}">${t('settings.disableAllUnits')}</button>
        </div>
        ${units.map(u => `
          <div class="toggle-row unit-row">
            <div class="toggle-info">
              <div class="toggle-title unit-title" id="unit-title-${track}-${u.unit_num}">${renderInlineText(u.unit_name)}</div>
              ${u.intro ? `<button type="button" class="btn btn-ghost btn-small unit-description" data-track="${track}" data-unit="${u.unit_num}">${t('settings.description')}</button>` : ''}
            </div>
            <label class="switch switch-small">
              <input type="checkbox" class="unit-toggle" data-track="${track}" data-unit="${u.unit_num}" ${!disabledUnits.includes(u.unit_num) ? 'checked' : ''} aria-labelledby="unit-title-${track}-${u.unit_num}" />
              <span class="slider"></span>
            </label>
          </div>
        `).join('')}
      </div>` : ''}
    `;
  }).join('');

  // Native checkboxes support a real :indeterminate state, but it can only be set via JS,
  // never via an HTML attribute — hence setting it here from the data-partial flag baked
  // into the markup above, rather than trying to express it in the template string itself.
  list.querySelectorAll('input.track-toggle').forEach(input => {
    if (input.dataset.partial === 'true') input.indeterminate = true;
  });

  list.querySelectorAll('input.track-toggle').forEach(input => {
    input.addEventListener('change', async (e) => {
      const track = e.target.dataset.track;
      STATE.settings.tracksEnabled[track] = e.target.checked;
      // Keep every phase in lockstep with the master switch in both directions.
      // Turning a track back on re-enables every unit within it rather than restoring
      // whatever partial selection was in place before it was switched off. A silently
      // remembered partial state would be more surprising than starting clean — and
      // starting clean is one tap away from being customized again via the unit list.
      // Turning a track off does the mirror-image thing: it marks every one of its
      // phases as off too, so the unit list underneath doesn't keep showing phases as
      // "on" while the track that contains them no longer is.
      setAllUnits(track, e.target.checked);
      e.target.indeterminate = false;
      await persist();
      renderSettings();
      renderProgress();
    });
  });

  list.querySelectorAll('button.unit-disclosure').forEach(btn => {
    btn.addEventListener('click', () => {
      const track = btn.dataset.track;
      if (EXPANDED_TRACKS.has(track)) EXPANDED_TRACKS.delete(track);
      else EXPANDED_TRACKS.add(track);
      renderSettings();
    });
  });

  list.querySelectorAll('button.track-description').forEach(btn => {
    btn.addEventListener('click', () => {
      const track = btn.dataset.track;
      openDescriptionSheet(trackMeta(track).name, [
        APP_DATA.trackNotes[track],
        window.PenelopeEngine.getUnitIntro(track, 0) // only Track C has one; filtered out otherwise
      ]);
    });
  });

  list.querySelectorAll('button.unit-description').forEach(btn => {
    btn.addEventListener('click', () => {
      const track = btn.dataset.track;
      const unitNum = Number(btn.dataset.unit);
      const unit = window.PenelopeEngine.getUnitList(track).find(u => u.unit_num === unitNum);
      if (unit) openDescriptionSheet(unit.unit_name, unit.intro);
    });
  });

  list.querySelectorAll('input.unit-toggle').forEach(input => {
    input.addEventListener('change', async (e) => {
      const track = e.target.dataset.track;
      const unitNum = Number(e.target.dataset.unit);
      const arr = STATE.settings.unitsDisabled[track] || (STATE.settings.unitsDisabled[track] = []);
      const idx = arr.indexOf(unitNum);
      if (e.target.checked && idx !== -1) {
        arr.splice(idx, 1);
        // A phase just got switched on — make sure the track it belongs to is switched
        // on too, or it would silently stay invisible to the queue. Whether the master
        // switch then reads as fully on or partial is decided afterwards by renderSettings()
        // from however many other phases are still in unitsDisabled — nothing more to
        // resolve here.
        turnOnTrackIfNotEmpty(track);
      }
      if (!e.target.checked && idx === -1) arr.push(unitNum);
      turnOffTrackIfEmpty(track);
      await persist();
      renderSettings();
      renderProgress();
    });
  });

  list.querySelectorAll('button[data-unit-action]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const track = btn.dataset.track;
      if (btn.dataset.unitAction === 'enableAll') {
        setAllUnits(track, true);
        // Same reasoning as the single-phase case above: switching every phase on only
        // matters if the track itself is on too, so this button turns the track on
        // rather than leaving it off with a fully-enabled — but invisible — phase list.
        turnOnTrackIfNotEmpty(track);
      } else {
        setAllUnits(track, false);
        turnOffTrackIfEmpty(track);
      }
      await persist();
      renderSettings();
      renderProgress();
    });
  });

  const reminderCard = document.getElementById('reminderCard');
  reminderCard.innerHTML = `
    <div class="toggle-row" style="border-bottom:none; padding-top:0;">
      <div class="toggle-info">
        <div class="toggle-title" id="reminderTitle">${t('settings.remindDaily')}</div>
        <div class="toggle-desc">${t('settings.remindDailyDesc')}</div>
      </div>
      <label class="switch">
        <input type="checkbox" id="reminderToggle" ${STATE.settings.reminder.enabled ? 'checked' : ''} aria-labelledby="reminderTitle" />
        <span class="slider"></span>
      </label>
    </div>
    <div class="row-flex" style="margin-top:var(--space-xs);">
      <label for="reminderTime" style="font-size: calc(var(--font-scale) * 14px);">${t('settings.timeLabel')}</label>
      <input type="time" id="reminderTime" />
    </div>
    <div id="reminderReliability" style="margin-top:var(--space-sm);"></div>
  `;
  reminderCard.querySelector('#reminderToggle').addEventListener('change', async (e) => {
    STATE.settings.reminder.enabled = e.target.checked;
    await persist();
    // Awaited, so the status below is checked after the permission dialog is answered.
    const sync = e.target.checked
      ? window.PenelopeNotifications.scheduleDailyReminder(STATE.settings.reminder.time, lang())
      : window.PenelopeNotifications.cancelDailyReminder();
    await sync.catch(err => console.warn('reminder sync failed', err));
    renderReminderReliability();
  });
  // Set as a property, not written into the markup above: the value comes from saved state.
  reminderCard.querySelector('#reminderTime').value = STATE.settings.reminder.time;
  reminderCard.querySelector('#reminderTime').addEventListener('change', async (e) => {
    // A cleared field gives '', which would schedule the alarm at NaN:NaN.
    if (!window.PenelopeEngine.isValidReminderTime(e.target.value)) return;
    STATE.settings.reminder.time = e.target.value;
    await persist();
    if (STATE.settings.reminder.enabled) {
      window.PenelopeNotifications.scheduleDailyReminder(STATE.settings.reminder.time, lang());
    }
  });
  renderReminderReliability();

  const backupCard = document.getElementById('backupCard');
  backupCard.innerHTML = `
    <div class="row-flex wrap">
      <button class="btn btn-confirm" id="exportBtn">${t('settings.exportBtn')}</button>
      <button class="btn btn-ghost" id="importBtn">${t('settings.importBtn')}</button>
    </div>
    <p id="backupStatus" style="font-size: calc(var(--font-scale) * 12.5px); color:var(--color-text-muted); margin:var(--space-sm) 0 0;"></p>
  `;
  const backupStatus = backupCard.querySelector('#backupStatus');

  backupCard.querySelector('#exportBtn').addEventListener('click', async () => {
    backupStatus.textContent = t('settings.chooseWhereSave');
    const res = await window.PenelopeExportImport.exportState(STATE, lang());
    if (!res.ok) {
      backupStatus.textContent = res.error;
    } else if (res.cancelled) {
      backupStatus.textContent = '';
    } else {
      backupStatus.textContent = t('settings.saved');
    }
  });

  // SPEC:R41 the file is picked and validated first; only a valid backup opens the
  // Merge/Replace sheet. A sheet, not window.confirm(): a native dialog would block the
  // Support button (SPEC:R05).
  backupCard.querySelector('#importBtn').addEventListener('click', async () => {
    backupStatus.textContent = t('settings.chooseBackupFile');
    const res = await window.PenelopeExportImport.importState(lang());
    if (!res.ok) {
      backupStatus.textContent = res.error;
      return;
    }
    backupStatus.textContent = '';
    if (res.cancelled) return;
    openRestoreChoiceSheet(res.state);
  });
}

// SPEC:R41 Merge first, Replace second, Cancel last. Nothing changes until one is tapped.
function openRestoreChoiceSheet(fileState) {
  const overlay = openSheet(`
    <h1 class="page-title">${t('restore.title')}</h1>
    <p class="page-sub">${t('restore.intro')}</p>
    <div class="card">
      <button type="button" class="btn btn-confirm btn-block" data-restore="merge">${t('restore.mergeBtn')}</button>
      <p class="restore-desc">${t('restore.mergeDesc')}</p>
    </div>
    <div class="card">
      <button type="button" class="btn btn-ghost btn-block" data-restore="replace">${t('restore.replaceBtn')}</button>
      <p class="restore-desc">${t('restore.replaceDesc')}</p>
    </div>
    <button type="button" class="btn btn-ghost btn-block" data-sheet-close>${t('common.cancel')}</button>
  `);
  overlay.dataset.sheet = 'restore';
  overlay.querySelectorAll('[data-restore]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const mode = btn.dataset.restore;
      const restored = window.PenelopeEngine.migrateState(fileState);
      STATE = mode === 'merge' ? window.PenelopeEngine.mergeStates(STATE, restored) : restored;
      // SPEC:R29 a replaced state may carry no session, or one from the day the backup was
      // made: today's session is rebuilt unless the state already has one for today.
      window.PenelopeEngine.getTodaysSession(STATE, false);
      overlay.remove();
      // Replace may bring another language and text size: switchLanguage() reloads the data
      // for STATE's language, applies its text size, saves and re-renders every screen.
      await switchLanguage();
      // renderSettings() just rebuilt the backup card, so look the status line up again.
      document.getElementById('backupStatus').textContent = t(mode === 'merge' ? 'restore.merged' : 'settings.restored');
    });
  });
}

// Renders the two-option language switcher and wires it up. A no-op re-render (same
// language clicked again) skips the reload entirely.
function renderLanguageCard() {
  const card = document.getElementById('languageCard');
  if (!card) return;
  const current = lang();
  card.innerHTML = `
    <div class="lang-toggle">
      <button type="button" class="lang-btn ${current === 'it' ? 'active' : ''}" data-lang="it" aria-pressed="${current === 'it'}">Italiano</button>
      <button type="button" class="lang-btn ${current === 'en' ? 'active' : ''}" data-lang="en" aria-pressed="${current === 'en'}">English</button>
    </div>
  `;
  card.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (btn.dataset.lang === lang()) return;
      await switchLanguage(btn.dataset.lang);
    });
  });
}

// Renders the text-size switcher (one button per FONT_SCALE_STEPS value) and wires it up. 100% is the floor by
// construction — FONT_SCALE_STEPS[0] is 1 and nothing in this list goes lower — so there's
// no "reset to default" case to special-case here; the smallest button already is default.
function renderFontSizeCard() {
  const card = document.getElementById('fontSizeCard');
  if (!card) return;
  const current = STATE.settings.fontScale;
  const steps = window.PenelopeEngine.FONT_SCALE_STEPS;
  card.innerHTML = `
    <div class="fontsize-toggle">
      ${steps.map(step => `
        <button type="button" class="fontsize-btn ${step === current ? 'active' : ''}"
                data-scale="${step}" aria-pressed="${step === current}">
          ${Math.round(step * 100)}%
        </button>
      `).join('')}
    </div>
  `;
  card.querySelectorAll('.fontsize-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const value = Number(btn.dataset.scale);
      if (value === STATE.settings.fontScale) return;
      STATE.settings.fontScale = value;
      applyFontScale();
      await persist();
      renderFontSizeCard();
    });
  });
}

// Switches the app's display language (or reloads the current one, e.g. right after an
// import). Prompt/content ids are identical across both language datasets (same tracks,
// same units, same ids — just translated text) — see queue-engine.js's deepDone/lightRecents,
// which track ids, not positions or text — so today's already-chosen prompts and all
// progress carry over exactly, just rendered in the new language. Nothing about STATE's
// actual progress changes here, only which data file it's read against.
async function switchLanguage(newLang) {
  if (newLang) STATE.settings.language = newLang;
  // Also covers the import-backup path, which reassigns STATE wholesale and then calls
  // this function — an imported backup's fontScale needs to reach --font-scale too, not
  // just its language.
  applyFontScale();
  APP_DATA = await loadAllData(lang());
  window.PenelopeEngine.initEngine(APP_DATA);
  applyStaticStrings();
  await persist();
  renderToday();
  renderProgress();
  renderSapere();
  renderSettings();
  // SPEC:R37 a restored backup may turn the reminder off or move it, and the notification
  // text follows the language: re-arm the alarm when it is on, cancel it when it is off.
  const reminder = STATE.settings.reminder;
  const sync = reminder.enabled
    ? window.PenelopeNotifications.scheduleDailyReminder(reminder.time, lang(), { ask: false })
    : window.PenelopeNotifications.cancelDailyReminder();
  sync.catch(err => console.warn('reminder sync failed', err));
}

document.addEventListener('DOMContentLoaded', boot);
