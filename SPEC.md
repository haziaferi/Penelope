# Penelope spec

Scope: the Penelope guided-writing app (Android APK and PWA from one `www/` folder), its content, build, repository and release.

History: `SPEC-history.md`, one line per change. It is never a source of current rules.

Kinds: O owner rule · D decided · I inherited · A assumed · Q open.

## Rule index

| ID | Name | Section |
|---|---|---|
| D-R01 | Jobs and how often | 1. Purpose and jobs |
| D-R02 | Users | 1. Purpose and jobs |
| O-R03 | Writing is never stored | 2. Principles |
| O-R04 | Nothing leaves the device | 2. Principles |
| D-R61 | Content-Security-Policy | 2. Principles |
| O-R05 | Support always reachable | 2. Principles |
| D-R06 | Layout stays within the principles | 2. Principles |
| D-R07 | Visual identity | 2. Principles |
| D-R58 | Pressed feedback | 2. Principles |
| D-R60 | Switch states | 2. Principles |
| I-R08 | Saved state | 3. Data |
| I-R09 | Storage | 3. Data |
| A-R10 | History growth | 3. Data |
| I-R11 | State repair on load | 3. Data |
| I-R12 | Content set | 4. Content |
| D-R13 | Original language of the content | 4. Content |
| D-R14 | Content provenance | 4. Content |
| D-R15 | Content licence | 4. Content |
| D-R16 | Crediting the source books | 4. Content |
| O-R17 | Sparse unit intros | 4. Content |
| D-R18 | Gender-neutral asterisks | 4. Content |
| O-R19 | Track order | 5. Deep prompts |
| O-R20 | Track C unit order | 5. Deep prompts |
| O-R21 | One deep prompt a day | 5. Deep prompts |
| D-R22 | Tracks on by default | 5. Deep prompts |
| D-R23 | Track B overlap units | 5. Deep prompts |
| D-R24 | Unit switches | 5. Deep prompts |
| D-R25 | Onboarding cards | 5. Deep prompts |
| I-R26 | No deep prompt available | 5. Deep prompts |
| D-R27 | Light prompt selection | 6. Light prompts |
| D-R28 | Start screen | 7. Today |
| D-R29 | One session per day | 7. Today |
| I-R30 | Confirm and undo | 7. Today |
| D-R59 | Confirmed prompt | 7. Today |
| I-R31 | Navigation | 8. Screens |
| D-R57 | Android Back button | 8. Screens |
| I-R32 | Progress | 8. Screens |
| I-R33 | Sapere | 8. Screens |
| D-R34 | Language | 9. Language and text size |
| D-R35 | Text size | 9. Language and text size |
| D-R36 | Daily reminder | 10. Reminder |
| D-R37 | Reminder reliability on Android | 10. Reminder |
| I-R38 | Reminder on the web | 10. Reminder |
| D-R39 | Support content | 11. Support |
| D-R40 | Backup file | 12. Backup and restore |
| D-R41 | Restore: merge or replace | 12. Backup and restore |
| D-R42 | Platforms | 13. Platform and build |
| D-R43 | One source for the web code | 13. Platform and build |
| I-R44 | Android permissions and hardening | 13. Platform and build |
| D-R45 | PWA offline cache | 13. Platform and build |
| D-R46 | Signing | 13. Platform and build |
| D-R47 | Version numbers | 13. Platform and build |
| D-R48 | Code licence | 14. Repository |
| D-R49 | Public repository | 14. Repository |
| D-R50 | How changes land | 14. Repository |
| D-R51 | Continuous integration | 14. Repository |
| D-R52 | Test plan | 15. Test plan |
| D-R53 | Release phases | 16. Rollout |
| I-R54 | Content removed under existing progress | 17. Edge cases |
| I-R55 | Light category with no prompt left | 17. Edge cases |
| D-R56 | Out of scope | Out of scope |

## Glossary

| Term | Meaning |
|---|---|
| Track | One of the five ordered practice curricula, `0`, `A`, `B`, `C`, `D`, each a sequence of units |
| Unit | A numbered group of prompts within a track (a module or phase in the source material) |
| Tier | The difficulty band of a Track C unit, 1 to 3 |
| Deep prompt | A prompt from a track, offered in sequence |
| Light prompt | A prompt from the rotating pool, drawn at random from one light category |
| Light category | One of `gratitude`, `expressive`, `savoring`, `values` |
| Session | The set of prompts offered for one calendar day, kept in `state.today` |
| Onboarding card | The one-time note a track shows before its first deep prompt, from `track_notes.json` |
| Unit intro | The "why this, right now?" note for a unit, from `unit_intros.json` |
| Sapere | The reference screen holding the glossary and the research library |
| Backup file | The JSON file written by export and read by restore |
| Support button | The `supportFab` button that opens the Support sheet |
| Sheet | A dismissible full-screen overlay opened over the current screen (`openSheet()` in `app.js`) |
| Text size step | One allowed value of `settings.fontScale` |

## 1. Purpose and jobs

People working through a structured self-help practice (DBT skills, mindfulness, inner-child work, eating recovery) need a small daily push to write, in a sensible order, without handing their writing to an app. Penelope offers one prompt from the curriculum and two lighter prompts each day; the writing happens on paper or wherever the person already journals, and the app keeps only which prompts were used and when.

### D-R01 · Jobs and how often

**Rule:** Penelope serves the jobs below, as often as each row says.

**Values:**

| Job | How often | Done when |
|---|---|---|
| As a user, I write today's deep prompt on paper and confirm it, so the curriculum moves on | daily | the deep prompt is confirmed |
| As a user, I do up to two light prompts, reshuffling one that does not fit | daily | each chosen light prompt is confirmed |
| As a user, I look at how far each track has come | weekly | Progress shows done and total per track |
| As a user, I look up a term or a study | occasionally | the Sapere entry is open |
| As a user, I change tracks, units, reminder, language or text size | rarely | the setting is saved and applied |
| As a user, I back up my progress or restore it | rarely | the backup file is written or read back |
| As a user in distress, I reach a helpline | when needed | the Support sheet is open with dialable numbers |

**Acceptance:** Each job can be completed on the Android build and on the PWA, starting from a fresh install.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R02 · Users

**Rule:** Penelope is used by its owner, sideloaded, and after release by anyone installing it from GitHub Releases, IzzyOnDroid or F-Droid. Every user has the same single role: there are no accounts and nothing is shared between users.

**Acceptance:** none: a statement of audience, checked by R04 and R53.

**Since:** 2026-12-10 · owner · agreed rewording

## 2. Principles

### O-R03 · Writing is never stored

**Rule:** The app never stores, transmits or asks for what the user writes. It records only the date, the prompt's type, its track or light category, and its id.

**Why:** Writing that never exists in a file cannot leak.

**Evidence:** `queue-engine.js` writes only `{ date, type, track or category, id }` to `history`; checked 2026-12-10.

**Acceptance:** No text input in the app accepts prompt responses; the backup file holds no free text written by the user.

**Not:** An in-app journal: it would hold exactly what this rule keeps out of the app.

**Since:** 2026-12-10 · owner · agreed rewording

### O-R04 · Nothing leaves the device

**Rule:** The app makes no network request after it is installed or loaded: no `INTERNET` permission, no Web Push, no analytics, no crash reporting. Data leaves the device only in a backup file the user saves themselves.

**Why:** The same as R03: what never leaves the phone cannot leak.

**Evidence:** `AndroidManifest.xml` requests no `INTERNET` permission, and no Capacitor plugin manifest in `node_modules/@capacitor/` adds one; checked 2026-12-10. On Android 12 and later `allowBackup="false"` does not stop device-to-device transfer, so `res/xml/data_extraction_rules.xml` excludes every domain from cloud backup and transfer (added 2026-12-10, after lint's `DataExtractionRules` warning). `ci.yml` fails when the merged debug manifest requests `INTERNET` or lacks `dataExtractionRules`. Not checked: a transfer to a new phone.

**Acceptance:** The merged manifest of a release build has no `INTERNET` permission, and the PWA, once cached, makes no request other than to its own origin.

**Not:** Web Push for the PWA reminder: it would route through an external server.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R61 · Content-Security-Policy

**Rule:** `index.html` carries a Content-Security-Policy that lets the page load and contact only its own origin. Scripts load only from the app's own files; inline style attributes are allowed.

**Why:** It enforces R04 inside the page: a script added by mistake, or markup injected through content, cannot load from or send to another host.

**Values:**

| Directive | Value |
|---|---|
| `default-src`, `script-src`, `font-src`, `connect-src`, `manifest-src`, `worker-src`, `base-uri` | `'self'` |
| `style-src` | `'self' 'unsafe-inline'`: `app.js` writes inline style attributes |
| `img-src` | `'self' data:`: the paper grain in `style.css` |
| `object-src`, `form-action` | `'none'` |

**Evidence:** The `<meta http-equiv>` tag at the top of `index.html`, the app's only page. A search of `www/` on 2026-12-11 found no inline `<script>`, inline event handler, `javascript:` URL, `eval`, `new Function`, string timer or `<form>`, and every fetch and image URL relative; `capacitor.config.json` does not enable `CapacitorHttp`. Checked in the PWA on 2026-12-11: every tab, both sheets, the Sapere search and its cross-links, a language switch, a reload served by the service worker and a restore (the Merge/Replace sheet, then Merge) raised no violation, and an injected inline script and an image from another host were both blocked. The web build's backup export, run on 2026-12-11 with the link's click stubbed, built the backup and its `blob:` link with `download` and raised no violation; the download itself, which no CSP directive governs, was not run, to keep a file out of the downloads folder. Capacitor 7 injects its bridge at document start where the WebView supports `DOCUMENT_START_SCRIPT` (`Bridge.java`), which the policy does not touch; on an older WebView it inserts an inline `<script>` instead (`JSInjector.java`), which `script-src 'self'` blocks, and the app would then run as the web build. Checked on a device on 2026-12-12, with the CI debug APK of `13841c9` on a OnePlus 6T (Android 11, WebView 159): the bridge loaded at document start, with no inline script in the page and all eight plugins registered; progress survived a force-stop; the reminder fired 7 s after its alarm with the app in the background; a backup was saved and merged back through the system picker; Support opened from a tap and closed with Back; every screen raised no violation, and logcat (22,607 lines) held no Content-Security-Policy error. Not checked: a transfer to a new phone; a WebView without `DOCUMENT_START_SCRIPT`.

**Acceptance:** In the PWA every screen, both sheets, a restore and a backup export raise no `securitypolicyviolation` event; on an Android device the app opens with its saved progress, the reminder fires, and logcat shows no Content-Security-Policy error.

**Not:** `'unsafe-inline'` for scripts: an injected script would run. A response header instead of the tag: the Capacitor build is served by its local server, where the app sets no headers, so only the tag reaches both builds.

**Since:** 2026-12-11 · owner · agreed rewording

### O-R05 · Support always reachable

**Rule:** The Support button is visible and one tap away on every screen and every sheet, including onboarding cards, in both languages and at every text size step.

**Why:** It is for emergencies.

**Evidence:** `.support-fab` has `z-index: 110`, above `.support-overlay` (`100`), so the button stays on top of every sheet; tapped over a sheet, the Support sheet opens on top and closing it returns to the sheet beneath (`openSupportOverlay()` in `app.js`). Checked 2026-12-10 in the PWA at 360 × 780: the button is the topmost element at its centre and both ends on all four tabs, with and without the roadmap sheet, at every text size step from 100% to 200%; with the old `z-index: 30` the same check fails. Not checked: the Android build. The restore choice is a sheet (R41), and the button stays on top of it; checked 2026-12-10. No native dialog remains in `app.js`. At 100% the drawn pill is about 97 × 32 px; since 2026-12-11 a transparent `.support-fab::before` widens the tap target to about 109 × 48 px without changing what is drawn. Checked in the PWA at 360 × 780: taps at the centre, both ends and 6 px above and below the pill reach the button, also over the Support sheet. Sheets carry `role="dialog"` but no `aria-modal`, which would hide this button from screen readers.

**Acceptance:** On each of the four tabs, with each sheet open, and at text size 200% on a 360 dp wide screen, the Support button is fully visible and opens the Support sheet with one tap.

**Since:** 2026-12-11 · owner · agreed rewording

### D-R06 · Layout stays within the principles

**Rule:** Layout and navigation may change, but only within the principles below.

**Values:**

| Principle | Source |
|---|---|
| Calm, wabi-sabi register: imperfection honoured, nothing urgent or gamified | R07 |
| Writing never stored | R03 |
| Nothing leaves the device | R04 |
| Support always reachable | R05 |

**Acceptance:** none: a constraint on future design work, checked against each principle's own rule.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R07 · Visual identity

**Rule:** The app keeps the wabi-sabi identity below. Exact values live in `www/css/style.css` and are refined by design work, not changed in kind.

**Values:**

| Element | Identity |
|---|---|
| Palette | one warm clay and umber hue family; muted teal reserved for `--color-support` only |
| Contrast | text pairs at least 4.5:1; tier dots at least 3:1 against the card surface |
| Type | Fraunces variable, vendored in `www/fonts/` as WOFF2, with the `WONK` axis on |
| Shape | irregular fixed radius presets per component, alternating on cards |
| Texture | tiled paper-grain image at low opacity |
| Icon | the ensō in `ic_launcher_foreground.xml`, its themed-icon copy in `ic_launcher_monochrome.xml`, the same mark in `www/icons/` |

**Evidence:** The font is `Fraunces-Variable.woff2`, converted on 2026-12-11 with fontTools 4.69.1 from the upstream TTF: every table except the `DSIG` signature is byte-identical, all 698 glyph outlines are identical, and the axes `opsz`, `wght`, `SOFT` and `WONK` are kept; it is 195 KB, where the TTF was 360 KB raw and 244 KB gzipped. The OFL names no Reserved Font Name, so the converted font keeps its name. Both adaptive icons in `mipmap-anydpi-v26` draw their foreground from `drawable/ic_launcher_foreground.xml` (in `drawable-v24` until 2026-12-11, for no reason at `minSdkVersion` 23); until 2026-12-11 they drew five PNG copies of the same ensō, which were removed. For Android 13+ themed icons both have a `<monochrome>` layer, `drawable/ic_launcher_monochrome.xml`, with the same ensō path; added 2026-12-11. The path reaches 34.6 dp from the canvas centre, past the 66 dp safe zone that every launcher mask keeps, so both layers scale it by 0.95 about the centre (32.9 dp); measured 2026-12-11. Not checked: the icon and the themed icon on a device. The launch theme `AppTheme.NoActionBarLaunch` in `values/styles.xml` shows the ensō foreground vector (`windowSplashScreenAnimatedIcon`, `@drawable/ic_launcher_foreground`) on the paper colour (`windowSplashScreenBackground`, `@color/ic_launcher_background`), and its `@drawable/splash` is that colour alone. Until 2026-12-11 it painted Capacitor's template `splash.png`, a blue Capacitor logo on white, at 11 densities, and kept the defaults of `Theme.SplashScreen` (read in core-splashscreen 1.2.0's resources): the generic Android icon `sym_def_app_icon` on `?android:colorBackground`, which follows the system's dark mode. The splash draws its icon at 288 dp and shows the centre 192 dp circle, as the 108 dp foreground shows its 72 dp; the launcher icon itself would be cropped below Android 12, where an adaptive or legacy icon fills the 288 dp box. Not checked: the launch screen on a device, below and above Android 12.

**Acceptance:** The design audit finds every colour in `style.css` within the clay family except `--color-support`, and every text pair at or above 4.5:1.

**Since:** 2026-12-11 · owner · agreed rewording

### D-R58 · Pressed feedback

**Rule:** The controls in the table show a darker fill while they are held, with no motion. Outlined and bare controls take `--color-accent-soft`; filled ones darken.

**Why:** The tap highlight is off (`-webkit-tap-highlight-color: transparent`), so these controls gave no sign of being pressed.

**Values:**

| Control | While held |
|---|---|
| Ghost buttons, unselected language, text-size and segmented buttons, nav buttons | `--color-accent-soft` fill |
| Selected language, text-size and segmented buttons, cross-link pills | `filter: brightness(0.9)` |
| Confirm button | `opacity: 0.85`, as before 2026-12-11 |

**Evidence:** the `:active` block before the R35 rule at the end of `style.css`; checked in the PWA on 2026-12-11 that both rules parse and name these selectors. Not checked: the fills under a finger on a touch screen. The Support button, the unit disclosures in Settings and the research summaries in Sapere have no pressed state.

**Acceptance:** Holding each control in the table shows its fill; `prefers-reduced-motion` changes nothing, because nothing moves.

**Since:** 2026-12-11 · owner · agreed rewording

### D-R60 · Switch states

**Rule:** A switch shows off, on and partly on by its fill, edge and knob together, and each state is at least 3:1 against the card. Its off outline and knob use `--color-control-edge`, the border colour with its lightness lowered. In forced-colors mode it draws the same three states in system colours: `CanvasText` when off, `Highlight` when on or partly on.

**Why:** The filled off track was 1.26:1 against the card and the partly-on track, the accent at 55% opacity, 2.18:1: below the 3:1 that WCAG 1.4.11 asks of a control's state.

**Values:**

| State | Track | Knob | Contrast |
|---|---|---|---|
| Off | 2 px outline in `--color-control-edge`, no fill | small, `--color-control-edge`, at the start | 3.03:1 on the card |
| On | `--color-accent` fill and outline | large, `--color-surface-raised`, at the end | track 4.70:1 on the card, knob 6.52:1 on the fill |
| Partly on | 2 px outline in `--color-accent`, no fill | small, `--color-accent`, at mid-travel | 4.70:1 on the card |

**Evidence:** `--color-control-edge` and the `.slider` and `.switch-small` rules in `style.css`. Ratios from WCAG relative luminance against `--color-surface` `#d8cec5`, 2026-12-11; `#7d7266` fitted from `#c4b8ab` by lightness alone (designkit `fit`). Forced colors emulated in headless Edge on 2026-12-11 (`Emulation.setEmulatedMedia`): before the `forced-colors` block every knob took the page colour and the three states drew as the same empty outline; with it, each state's knob and fill show.

**Acceptance:** In Settings, an off, an on and a partly-on track switch and an off and an on unit switch each draw the track and knob in the table; an off switch's computed border colour is `rgb(125, 114, 102)`; with forced colors on, the off knob is `CanvasText` and the on track `Highlight`.

**Not:** A filled off track with a 1 px edge: it left partly on at 2.18:1. An outline drawn with `box-shadow`: forced-colors mode removes it.

**Since:** 2026-12-11 · owner · agreed rewording

## 3. Data

### I-R08 · Saved state

**Rule:** All progress lives in one state object with the fields below.

**Values:**

| Field | Holds |
|---|---|
| `settings.language` | `it` or `en` |
| `settings.tracksEnabled` | one boolean per track |
| `settings.unitsDisabled` | per track, the unit numbers switched off |
| `settings.reminder` | `enabled` and `time` (`HH:MM`) |
| `settings.fontScale` | one text size step |
| `trackOnboardingSeen` | per track, whether its onboarding card was dismissed |
| `trackBOverlapSeeded` | whether the one-time Track B migration ran |
| `deepDone` | per track, the ids of confirmed deep prompts |
| `lightRecents` | per light category, the ids of the last confirmed light prompts |
| `today` | the current session |
| `history` | one entry per confirmation, as R03 says |

**Evidence:** `getDefaultState()` in `queue-engine.js:45`; checked 2026-12-10.

**Since:** 2026-12-10 · builder · own words

### I-R09 · Storage

**Rule:** The state is saved under the key `penelope_state_v1`, in Capacitor `Preferences` on Android and in `localStorage` on the web. When a save fails, the `saveWarning` banner is shown until a save succeeds.

**Evidence:** `storage.js:5`, `persist()` in `app.js:99`; checked 2026-12-10.

**Since:** 2026-12-10 · builder · own words

### A-R10 · History growth

**Rule:** `history` grows without a limit, and stays within storage limits and fast enough to load for many years of daily use.

**Evidence:** Not checked: storage size and load time after years of entries. To be measured by the performance and Android audits before R53's first phase.

**Since:** 2026-12-10 · owner · agreed rewording

### I-R11 · State repair on load

**Rule:** Every loaded or restored state passes through `migrateState()`, which converts older shapes and replaces any missing or malformed field with its default, so a damaged state never crashes the app. A `fontScale` that is not a text size step becomes `1`; a `reminder.enabled` that is not a boolean becomes `false`, a `reminder.time` that is not a 24-hour `HH:MM` becomes `20:00`, a `history` entry that is not an object is dropped, and a `today` without a session's shape becomes `null`, so today's session is built again.

**Evidence:** `migrateState()` in `queue-engine.js`; checked 2026-12-10. The reminder checks were added 2026-12-11 after the pre-release Android audit: a backup could carry markup in `reminder.time`, which Settings wrote into its HTML, so it ran on every visit to Settings. Since 2026-12-11 Settings sets the field's value as a property. The case "a reminder from a damaged backup falls back to off at 20:00" in `tests/penelope-cases.js` covers it. The session check was added the same day: a backup dated today with a malformed `today` stopped `boot()` inside `renderToday()`, so Today stayed empty and Settings never rendered, which left no way to restore another file; checked in the PWA. Prompt lookups by id use prototype-free maps, so an id such as `constructor` finds nothing. The case "a malformed session from a backup is dropped and rebuilt" covers both.

**Since:** 2026-12-11 · builder · own words

## 4. Content

### I-R12 · Content set

**Rule:** Each language has its own copy of the content files below in `www/data/<lang>/`, with the same ids in both.

**Values:**

| File | Holds | Count |
|---|---|---|
| `all_prompts.json` | deep prompts (Track 0: 22, A: 440, B: 212, C: 190, D: 168) | 1032 |
| `light_prompts.json` | light prompts, 48 per light category | 192 |
| `track_unit_order.json` | the unit order of each track | 5 tracks |
| `track_notes.json` | onboarding cards | 5 |
| `unit_intros.json` | unit intros | 54 |
| `glossary.json` | Sapere glossary | not counted |
| `research_library.json` | Sapere research entries | not counted |
| `consolidated_safety.md` | safety note shown in the Support sheet | 1 |
| `roadmap.md` | the roadmap sheet | 1 |

**Evidence:** Prompt counts read from both languages' files on 2026-12-10.

**Since:** 2026-12-10 · builder · own words

### D-R13 · Original language of the content

**Rule:** Italian is the original content and English is kept in step with it. Where the two disagree in meaning, the Italian text wins and the English is corrected.

**Evidence:** Both languages were corrected by hand by the owner.

**Acceptance:** Both languages have the same ids in every content file.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R14 · Content provenance

**Rule:** The content is the owner's own writing. Some of it is based on books, and none of it is taken from them verbatim.

**Evidence:** On 2026-12-11 a search of `www/data/` for attributed quotations found one, Linehan's description of radical acceptance in both glossaries, which the owner reworded in their own words the same day. Not checked: no comparison against the source books has been made.

**Acceptance:** none: the owner's own account of how the content was written.

**Since:** 2026-12-11 · owner · agreed rewording

### D-R15 · Content licence

**Rule:** The content files in `www/data/`, in every language folder, are licensed CC BY-SA 4.0. The code keeps GPL-3.0 (R48).

**Why:** CC BY-SA 4.0 is written for text, keeps adapted versions open, and is a free licence that F-Droid accepts for content (R53).

**Evidence:** `LICENSE-content.md` names the licence, the folder it covers and the licence's URL, which section 3(a)(1)(C) of CC BY-SA 4.0 accepts in place of the full text; the README's "Licence" section names it. Added 2026-12-11.

**Acceptance:** `LICENSE-content.md` names CC BY-SA 4.0 and `www/data/`, and the README's "Licence" section points to it.

**Not:** GPL-3.0 for the content: it is written for source code, so reusing the text in print or on a website is unclear. CC BY-NC-SA 4.0: non-commercial terms are not free, and F-Droid (R53 phase 3) would refuse or flag the app.

**Since:** 2026-12-11 · owner · agreed rewording

### D-R16 · Crediting the source books

**Rule:** The README's "Sources" section names the books Track B draws on. No other track names a book, and the app itself shows no credits.

**Why:** Naming the books is transparent and courteous to their authors; with no verbatim text (R14), it is not required.

**Values:**

| Track | Books named |
|---|---|
| B | Cedar R. Koons, The Mindfulness Solution for Intense Emotions; Hayes, Follette and Linehan (eds.), Mindfulness and Acceptance: Expanding the Cognitive-Behavioral Tradition |
| 0, A, C, D | none |

**Evidence:** README "Sources" section, added 2026-12-11; the two Track B titles are the ones Track B's own note in `track_notes.json` names.

**Acceptance:** The README's "Sources" section names exactly the books in the table, and no screen of the app shows a credits paragraph.

**Not:** A credits paragraph on the roadmap sheet: new on-screen text in two languages for something the README already covers.

**Since:** 2026-12-11 · owner · agreed rewording

### O-R17 · Sparse unit intros

**Rule:** A unit intro exists only where the practice shifts and something needs framing it did not need before. Track 0 has none, and a unit without an intro is not a gap in the content.

**Why:** An intro marks a real shift in the practice, not a running commentary.

**Acceptance:** none: an authoring rule, checked by the owner when content is added.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R18 · Gender-neutral asterisks

**Rule:** Italian text may use a gender-neutral asterisk (`sul* bambin*`) anywhere. `markdown.js` renders it as a literal asterisk, and bold and italic spans around it still render.

**Evidence:** `mdInline()` in `www/js/markdown.js`, from the audit's Section 1, Option 2; checked 2026-12-10.

**Acceptance:** A unit test renders Track C's name with literal asterisks and a bold span containing a gender-neutral asterisk as one `<strong>`.

**Since:** 2026-12-10 · builder · own words

## 5. Deep prompts

### O-R19 · Track order

**Rule:** Deep prompts come from the tracks in the order 0, A, B, C, D. A track that is off or finished is skipped for the next one.

**Why:** The order goes from generic to specific.

**Evidence:** `MACRO_ORDER` in `queue-engine.js:4`; checked 2026-12-10.

**Acceptance:** A unit test with all tracks on and Track 0 finished offers Track A's first prompt.

**Since:** 2026-12-10 · owner · agreed rewording

### O-R20 · Track C unit order

**Rule:** Track C's units run grouped by tier, in the order below.

**Why:** The order follows difficulty and keeps related themes together.

**Values:**

| Position | Units | Tier |
|---|---|---|
| 1 | 1, 2, 10 | 1 |
| 2 | 4, 5, 6, 11 | 2 |
| 3 | 3, 7, 12 | 2 (labelled tier 1–2 or 2–3 in the source) |
| 4 | 8, 9, 13 | 3 |
| 5 | 14 | not tiered |

**Evidence:** `www/data/it/track_unit_order.json` lists `1, 2, 10, 4, 5, 6, 11, 3, 7, 12, 8, 9, 13, 14`; checked 2026-12-10.

**Acceptance:** Both languages' `track_unit_order.json` list Track C in this order.

**Since:** 2026-12-10 · owner · agreed rewording

### O-R21 · One deep prompt a day

**Rule:** A session offers at most one deep prompt, the first unconfirmed prompt of the first enabled track. It moves on only when the user confirms it; an unconfirmed prompt is offered again the next day.

**Why:** The curriculum is ordered by difficulty; depth matters more than volume.

**Evidence:** `getNextDeep()` and `confirmDeep()` in `queue-engine.js`; checked 2026-12-10.

**Acceptance:** A unit test: a session left unconfirmed yields the same deep prompt the next day; a confirmed one yields the next prompt.

**Not:** Free browsing of the deep prompts: it is a different project's approach, and this app's ordered pace is the point.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R22 · Tracks on by default

**Rule:** A fresh install has Tracks 0 and A on and Tracks B, C and D off.

**Evidence:** `getDefaultState()` in `queue-engine.js:49`; checked 2026-12-10.

**Acceptance:** A unit test on `getDefaultState()`.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R23 · Track B overlap units

**Rule:** Track B's units 1 to 7 start switched off and are ordinary unit switches from then on, independent of whether Track A is on.

**Why:** They cover the same mindfulness ground as Track A.

**Evidence:** `getDefaultState()` and the `trackBOverlapSeeded` block in `migrateState()`; checked 2026-12-10.

**Acceptance:** A unit test: a fresh state's Track B starts at unit 8; switching unit 3 on offers unit 3 first.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R24 · Unit switches

**Rule:** Each unit of each track can be switched off in Settings, inside its track's inline accordion. A switched-off unit is skipped in the sequence and left out of Progress totals. Progress is kept by prompt id, so switching units or tracks never loses or repeats a confirmed prompt.

**Evidence:** `buildTrackOrderedIds()` and `deepDone` in `queue-engine.js`; the audit's Section 4, Option A; checked 2026-12-10.

**Acceptance:** A unit test: confirm a prompt, switch its unit off and on again, and the prompt is still done.

**Not:** A separate screen per track (the audit's Option B): it adds a navigation level the four flat tabs avoid.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R25 · Onboarding cards

**Rule:** Before a track's first deep prompt, the session shows that track's onboarding card once, in the deep slot. Track C's card adds its safety note (Track C's phase 0 unit intro). Dismissing the card replaces it with the track's first prompt without changing the light prompts already shown.

**Evidence:** `getNextDeep()` and `acknowledgeTrackOnboarding()` in `queue-engine.js`; checked 2026-12-10.

**Acceptance:** A unit test: each of the five tracks shows its card exactly once, in track order.

**Since:** 2026-12-10 · owner · agreed rewording

### I-R26 · No deep prompt available

**Rule:** When no deep prompt can be offered (no track on, or all finished) or an onboarding card fills the deep slot, the session offers three light prompts instead of two. Once a card is dismissed, one unconfirmed light prompt is removed, if there is one.

**Evidence:** `generateSession()` and `acknowledgeTrackOnboarding()` in `queue-engine.js`; checked 2026-12-10.

**Since:** 2026-12-10 · builder · own words

## 6. Light prompts

### D-R27 · Light prompt selection

**Rule:** A session's light prompts come from different light categories chosen at random, one prompt each. A prompt among the last confirmed prompts of its category is not offered; when that leaves none, the category's whole pool is used again. An unconfirmed light prompt can be reshuffled for another from the same category.

**Values:**

| Setting | Value |
|---|---|
| Light prompts per session | 2 (3 under R26) |
| Light categories | `gratitude`, `expressive`, `savoring`, `values` |
| Recent prompts not repeated, per category | 6 (`RECENT_COOLDOWN`) |

**Evidence:** `pickLightPrompt()`, `generateSession()`, `reshuffleLight()` in `queue-engine.js`; checked 2026-12-10.

**Acceptance:** A unit test: across 100 generated sessions, no light prompt repeats one of its category's last 6 confirmed prompts while others are available.

**Since:** 2026-12-10 · owner · agreed rewording

## 7. Today

### D-R28 · Start screen

**Rule:** The app opens on Today.

**Evidence:** `index.html` marks the Today tab `active`; checked 2026-12-10.

**Acceptance:** A cold start shows Today.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R29 · One session per day

**Rule:** A session belongs to the device's local calendar date. A launch or a restore builds a new session when the state has none for today's date, and otherwise keeps the saved one.

**Evidence:** `getTodaysSession()` in `queue-engine.js`, called from `boot()` and after a restore in `openRestoreChoiceSheet()` (`app.js`). Checked 2026-12-10 in the PWA: replacing with a backup whose session was empty or dated 2025-01-01 built a session for 2026-12-10; a backup with a session for 2026-12-10 kept it. Before this, an empty session crashed the Today screen after Replace.

**Acceptance:** After Replace with a backup made on an earlier day, Today shows a session for today's date.

**Since:** 2026-12-10 · builder · own words

### I-R30 · Confirm and undo

**Rule:** Each prompt in the session can be confirmed, and a confirmation can be undone the same day. Undoing leaves the state exactly as if the confirmation had not happened (`deepDone`, `lightRecents` and `history` alike).

**Evidence:** `unconfirmDeep()` and `unconfirmLight()` in `queue-engine.js`; checked 2026-12-10.

**Acceptance:** A unit test: confirm then undo returns a state deep-equal to the one before.

**Since:** 2026-12-10 · builder · own words

### D-R59 · Confirmed prompt

**Rule:** A confirmed prompt shows the status `common.written` (a check mark, then "Scritto" / "Written") beside its "Annulla" / "Undo" button. The status is text, not a button, so only "Annulla" reads as tappable.

**Why:** It was a disabled button drawn exactly like the live "Annulla" beside it.

**Evidence:** `.written-label` in `style.css`, `renderDeepCard()` and the light card in `app.js`; checked in the PWA on 2026-12-11.

**Acceptance:** On a confirmed card the only button in the footer is "Annulla", and the status beside it has no outline.

**Not:** A disabled-button style: it is still a button to a screen reader, announced as unavailable rather than as done.

**Since:** 2026-12-11 · owner · agreed rewording

## 8. Screens

### I-R31 · Navigation

**Rule:** Four tabs sit in the bottom bar, the Support button in the top bar, and the roadmap opens as a sheet from Settings.

**Values:**

| Tab | Italian | English |
|---|---|---|
| Today | "Oggi" | "Today" |
| Progress | "Progressi" | "Progress" |
| Sapere | "Sapere" | "Learn" |
| Settings | "Impostazioni" | "Settings" |

**Evidence:** `index.html:101` to `index.html:104`, `strings.js:48` to `strings.js:51` and `strings.js:148` to `strings.js:151`; checked 2026-12-10.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R57 · Android Back button

**Rule:** Back closes the topmost open sheet, Support included. With no sheet open, Back on another tab returns to Today, and Back on Today leaves the app.

**Why:** Back left the app even with the Support sheet open, which drops a person out of the one place R05 keeps reachable.

**Evidence:** the `backButton` listener in `wireLifecycle()` and `closeTopSheet()` in `app.js`, which Escape also uses. Not checked: on a device.

**Acceptance:** On a device: with Support open over Settings, Back closes Support, a second Back shows Today, and a third leaves the app.

**Not:** Back through every tab visited: the tabs are not a history, and Today is where every session starts (R28).

**Since:** 2026-12-11 · owner · agreed rewording

### I-R32 · Progress

**Rule:** Progress shows, for each track, the confirmed deep prompts out of the prompts in its switched-on units, and whether the track is on.

**Evidence:** `getProgressSummary()` in `queue-engine.js:428`; checked 2026-12-10.

**Since:** 2026-12-10 · builder · own words

### I-R33 · Sapere

**Rule:** Sapere has two tabs, Glossario and Ricerche, a search across both, and links from each term to its research entries and back.

**Evidence:** `renderSapere()` and its helpers in `app.js:411` to `app.js:680`; checked 2026-12-10. The search's clear button is named "Cancella ricerca" / "Clear search" for screen readers, from `sapere.clearSearch` in `strings.js`; until 2026-12-11 it was named in English only.

**Since:** 2026-12-11 · owner · agreed rewording

## 9. Language and text size

### D-R34 · Language

**Rule:** On first launch the app follows the system language: Italian for Italian, English for any other. The language switch in Settings overrides it, and the choice is kept from then on.

**Evidence:** `systemLanguage()` in `queue-engine.js` reads the first of `navigator.languages`, which the Android WebView fills from the system locale; `getDefaultState()` and `migrateState()` (for a missing or unknown saved language) both use it, and a saved `it` or `en` is never overridden. Checked 2026-12-10 in the PWA: `it-IT`, `it` and `IT-ch` give Italian; `en-GB`, `fr-FR`, `de` and no language give English; a saved `en` stays English on an Italian system; after switching to English in Settings, a reload opens in English. Not checked: the Android build on a device set to a language other than Italian.

**Acceptance:** A fresh install on an Italian device opens in Italian, on an English or French device in English; after switching in Settings, a restart keeps the chosen language.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R35 · Text size

**Rule:** Text size is set in Settings to one of the steps `1`, `1.15`, `1.3`, `1.5`, `1.75` and `2` (100% to 200%) and applies through `--font-scale`, up to the limit each row below gives. 100% is the floor, pinch-zoom stays off, and long words hyphenate or break rather than overflow; Android's system font size does not apply, because the WebView's text zoom is pinned to 100%.

**Why:** The bottom nav and wordmark are capped so nav labels stay whole words, the nav stays about 100 px tall on a 360 dp screen, and the Support button never covers the wordmark.

**Values:**

| Text | Grows to |
|---|---|
| Screens, sheets, cards, buttons | 200% |
| Support button | 200% |
| Bottom nav icons and labels | 150% (`--chrome-scale`) |
| Wordmark in the top bar | 150% (`--chrome-scale`) |

**Evidence:** `FONT_SCALE_STEPS` in `queue-engine.js`; `--chrome-scale`, `hyphens` and `overflow-wrap` in `style.css`; `main`'s bottom padding follows the measured nav height (`wireBottomNavHeight()` in `app.js`). Checked 2026-12-10 in the PWA at 360 × 780, every step, both languages, nine views (Today, Progress, Settings closed and open, Glossario, Ricerche, Support sheet, roadmap sheet, Support over the roadmap): no text wider than its box or off-screen, nav labels on one line, content ends above the nav, Support on top and clear of the wordmark. Markdown tables scroll sideways inside their own wrapper, as data tables may. The reminder's time field stayed at the browser's default size at every step until 2026-12-11, when it was set to follow `--font-scale` (14 px at 100%, 28 px at 200%, checked in the PWA). The WebView's text zoom is pinned to 100% in `MainActivity.java` since 2026-12-11; before that, Android's system font size multiplied the app's step. The Settings subtitle names the nav's limit: "…incluso il menù in basso, fino al 150%." / "…including the bottom nav, up to 150%." Not checked: the Android build.

**Acceptance:** The Android accessibility audit passes text resizing to 200% (WCAG 1.4.4); at 200% on a 360 dp wide screen no text is clipped or overlapped.

**Not:** Nav and wordmark growing to 200%: labels broke mid-word ("Impos", "tazion", "i") and the nav took up to 196 px of a 780 px screen. The system font size multiplying the app's step: 200% × 200% gave about 400%, past every limit above.

**Since:** 2026-12-11 · owner · agreed rewording

## 10. Reminder

### D-R36 · Daily reminder

**Rule:** One daily reminder, off by default. When turned on it fires at 20:00 unless the user sets another time.

**Evidence:** `settings.reminder` in `getDefaultState()`; checked 2026-12-10.

**Acceptance:** A fresh state has the reminder off with time `20:00`.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R37 · Reminder reliability on Android

**Rule:** The app schedules, cancels and asks for notification permission for the reminder only at the moments in the first table below. While notifications are refused, the plugin refuses every scheduling, so no reminder exists until one of these moments comes after they are allowed. While the reminder is on, Settings checks the three conditions in the second table, offers a fix for each one missing, and checks again on every return to the app.

**Why:** A refused permission silenced the reminder while Settings still said it looked good, and every launch asked again. A permission granted outside the app left no reminder scheduled until the next launch, while Settings again looked fine.

**Values:**

| Moment | Reminder on | Reminder off | Asks for notification permission |
|---|---|---|---|
| Turning the reminder on or off | schedules it | cancels it | when turned on |
| Changing its time | schedules it at the new time | nothing | when the reminder is on |
| Fix button for notifications | schedules it once permission is granted | not shown | yes |
| Launch | schedules it | nothing | no |
| Return to the app | schedules it when notifications are allowed and the plugin lists no pending reminder | nothing | no |
| Restore, language switch | schedules it | cancels it | no |
| Phone restart | the plugin schedules it again from its saved list | nothing | no |

| Missing | Settings line | Fix |
|---|---|---|
| Notification permission | "Le notifiche sono disattivate per questa app, quindi il promemoria non può comparire." / "Notifications are off for this app, so the reminder can't show." | shows the permission dialog; when Android reports the permission as denied for good, opens the app's notification settings instead |
| Exact alarms | `reminder.exactAlarmsIssue` | opens the exact-alarm setting |
| Battery exemption | `reminder.batteryIssue` | asks for the exemption |

**Evidence:** `boot()`, `wireLifecycle()`, `renderReminderReliability()` and the reminder toggle and time handlers in `renderSettings()` in `app.js`, `requestNotificationAccess()` in `notifications.js`, `openNotificationSettings()` in `PowerPlugin.java`. `switchLanguage()`, which a restore also runs, syncs the alarm since 2026-12-11; before that, a Replace with a backup whose reminder was off left the old alarm firing. Until 2026-12-11 every launch requested the permission while the reminder was on, and a refusal was not shown. `checkExactAlarmsAllowed()` in `notifications.js` reads `exact_alarm` from the plugin's answer since 2026-12-12; before that it read `value`, so Settings flagged exact alarms on every device, seen on 2026-12-12 on a OnePlus 6T (Android 11) whose plugin answered `{"exact_alarm":"granted"}` while `dumpsys alarm` showed the reminder as an exact `RTC_WAKEUP` alarm that fired on time. The case "exact alarms are flagged only when the plugin reports exact_alarm not granted" in `tests/penelope-cases.js` covers it. Checked 2026-12-12 on that 6T with the CI debug APK built with the fix. After a reinstall and a restored state, the launch scheduled an exact alarm (`window=0`), and Settings showed no exact-alarm line, only the battery line, which is a real gap there. With the time moved to 17:11 and the app in the background, the notification posted at 17:11:00. Checked 2026-12-12 on a OnePlus 9 Pro (Android 14) with the same APK: the Acceptance holds. Turning the reminder on asked once; after "Don't allow", a relaunch showed no dialog, and Settings showed the notifications line with "Correggi". After the permission was granted with the app in the background, the line was gone on return. Seen there too: while notifications are refused the plugin rejects scheduling ("Notifications not enabled on this device"), so no alarm exists, and with that APK a grant made outside the app re-armed it only at the next launch, not on return, while Settings looked fine. Since 2026-12-12 the `appStateChange` handler in `wireLifecycle()` also calls `rearmIfMissing()` in `notifications.js` when the reminder is on: it schedules the reminder without asking when notifications are allowed and no reminder is pending. The case "coming back re-arms a missing reminder once notifications are allowed, and never asks" in `tests/penelope-cases.js` covers it. Checked 2026-12-12 on that 9 Pro with the CI debug APK of a3bb32b, freshly installed. After "Don't allow", a relaunch logged `reminder re-arm failed` and `dumpsys alarm` held no Penelope alarm. After the permission was granted with the app in the background, the return (same process, no relaunch) scheduled the reminder: `dumpsys alarm` showed an `RTC_WAKEUP` alarm for 20:00, and the notifications line was gone. A second return called only `getPending` and left that alarm as it was. Checked 2026-12-12 on that 9 Pro with the same APK: with the reminder set two minutes ahead and the app in the background, the reminder posted at 23:08:57; a return in the same process called only `getPending`, `dumpsys notification` still showed the reminder, and `dumpsys alarm` held the next day's alarm. The plugin (`@capacitor/local-notifications` 7.0.7) keeps a reminder with an `on` schedule in the list `getPending()` reads after it fires and after a tap, and that list is the plugin's own, not AlarmManager's: an alarm the system dropped stays listed, and only the next launch schedules it again. After a phone restart the plugin's `LocalNotificationRestoreReceiver` (`BOOT_COMPLETED`, merged in from the plugin's manifest) schedules every reminder on that list again, through the same `schedule()` that refuses while notifications are off; a reminder turned off is no longer on the list. The app holds `USE_EXACT_ALARM`, so exact alarms count as allowed on Android 13+, yet the alarm was set with a window (75% of the delay, up to an hour); one due at 17:35:48 posted at 17:36:41. Not checked: the exact-alarm line on Android 12 or 12L with exact alarms off, the only versions where it can show; a phone restart on a device.

**Acceptance:** On an Android 13 or later device with the reminder on and notifications refused, a launch shows no permission dialog, and Settings shows the notifications line with "Correggi"; after it is granted in the system settings, the line is gone when the app is back in front, and `dumpsys alarm` lists the reminder without a relaunch. A return to the app while the reminder is on screen leaves it there.

**Not:** Scheduling on every return to the app: scheduling first clears a reminder already on screen, so an unread reminder would vanish each time the user switched back.

**Since:** 2026-12-12 · owner · agreed rewording

### I-R38 · Reminder on the web

**Rule:** The PWA cannot fire a background alarm (R04 rules out Web Push). If notification permission is granted, opening it after the reminder time on a day not yet done shows one notification that day, and Settings says plainly that this is all the web build can do.

**Evidence:** `checkAndNudgeIfDue()` in `notifications.js:81`, `renderWebReminderStatus()` in `app.js:743`; checked 2026-12-10.

**Since:** 2026-12-10 · builder · own words

## 11. Support

### D-R39 · Support content

**Rule:** The Support sheet lists the helplines of the UI language, each dialable with one tap, followed by the safety note from `consolidated_safety.md`. Helpline numbers appear only there: track notes send the user to the Support button and name no number other than `112` in Italian.

**Values:**

| Language | Helpline | Number |
|---|---|---|
| Italian | Emergenza | `112` |
| Italian | Telefono Amico Italia (its note adds: from 24 to 9, call `112` if in danger) | `02 2327 2327` |
| Italian | Numero Verde SOS Disturbi Alimentari | `800 180 969` |
| English | Emergency | `911` |
| English | 988 Suicide & Crisis Lifeline | `988` |
| English | Crisis Text Line | text HOME to `741741` |
| English | National Alliance for Eating Disorders Helpline | `1-866-662-1235` |

**Evidence:** `SUPPORT_RESOURCES` in `strings.js`. The ISS line `800 011 110` was removed on 2026-12-10 from `strings.js`, from both languages' `track_notes.json` (two passages each) and from `www/data/it/consolidated_safety.md`, the surrounding sentences kept as written. Checked 2026-12-10 in the PWA: the Support sheet lists exactly the rows above per language, and no loaded text contains `800 011 110`. On 2026-12-11 the helpline passages of Tracks A and D in both languages' `track_notes.json` were rewritten to point to the Support button; before that, the English notes named Italian lines while the English Support sheet listed US lines, and Track D said Telefono Amico could be called "at any time" right after giving its 9–24 hours.

**Acceptance:** Each number is checked against its service's own site before every release, and the check date is recorded in the release notes. No `track_notes.json` contains a helpline number other than `112` in Italian.

**Not:** The ISS line `800 011 110`: it could not be confirmed from a primary source. Helpline numbers in the track notes: each copy is one more place to check before every release, and the English notes drifted to Italian lines.

**Since:** 2026-12-11 · owner · agreed rewording

## 12. Backup and restore

### D-R40 · Backup file

**Rule:** Export writes the whole state in the envelope below to `penelope-backup-YYYY-MM-DD.json`, through Android's system file picker on Android and as a download on the web. Restore accepts only a file with a known app tag and a format version no newer than the app's, and reports any refusal in the UI language.

**Values:**

| Field | Value |
|---|---|
| `app` | `penelope` on export; `penelope` or `patina` accepted on restore |
| `formatVersion` | `1` |
| `exportedAt` | ISO 8601 time of export |
| `state` | the state of R08; `settings`, `lightRecents` and `history` required |
| Largest file restore reads | 10 MiB (`MAX_BACKUP_CHARS`), measured in characters as the file is read, and in bytes by the web file picker; a larger file is refused with `backup.error.readFailed` |

**Evidence:** `export-import.js`; checked 2026-12-10. The size limit is applied in `export-import.js` on both platforms and while reading in `ExportImportPlugin.java`, which also closes its reader (CodeQL `java/input-resource-leak`); added 2026-12-10, with a unit case for an oversized file. A `history` entry holds a date, a type and an id, about 80 bytes, and no text the user writes, so daily use stays far below the limit. Not checked: the Android refusal on a device.

**Acceptance:** Unit tests: a file tagged `patina` restores; a file with `formatVersion` 2 is refused with `backup.error.newerVersion`; a file one character over 10 MiB is refused with `backup.error.readFailed`.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R41 · Restore: merge or replace

**Rule:** Restore first lets the user pick a file; a valid backup then opens a sheet offering Merge, Replace and Cancel, in that order, and nothing changes until one is tapped. Replace swaps the whole state for the file's; Merge combines them as the rows below say. The sheet's descriptions say both act on "this device", since the sheet also runs in the PWA, and Merge's names the one way today's prompts can change.

**Values:**

| Part | Merge result |
|---|---|
| `deepDone` | union per track |
| `history` | union, duplicates of the same date, type and id dropped, sorted by date |
| `lightRecents` | the device's |
| `trackOnboardingSeen` | seen if seen on either side |
| `settings` | the device's |
| `today` | the device's; an unconfirmed deep prompt the file already completed moves on to the next |

**Evidence:** `mergeStates()` in `queue-engine.js`; `openRestoreChoiceSheet()` in `app.js`, which replaced `window.confirm()`; strings `restore.*` and `common.cancel` in `strings.js`. Checked 2026-12-10: the R41 cases in `tests/penelope-cases.js` pass, run in the browser, and fail against the engine without `mergeStates`; in the PWA at 360 × 780, Cancel left the state unchanged, Merge kept language and text size and saved the combined progress, merging the same file twice added nothing, and Replace brought the file's language and text size. The same cases pass under `node --test` in CI (R51). Not checked: the file picker on Android (the unit tests drive `importState()` through a stand-in plugin). The wording of `restore.mergeDesc` and `restore.replaceDesc` in both languages was agreed by the owner on 2026-12-11.

**Acceptance:** The R41 cases in `tests/penelope-cases.js` pass under `node --test "tests/*.test.js"`.

**Not:** A native confirmation dialog: it blocks the Support button (R05). A hint on Replace to export a backup first: the owner kept the description to what Replace does.

**Since:** 2026-12-11 · owner · agreed rewording

## 13. Platform and build

### D-R42 · Platforms

**Rule:** Penelope ships as an Android app built with Capacitor 7 and as a PWA, both from the same `www/` folder. Every Capacitor call has a web fallback. The PWA is hosted on GitHub Pages and changes only when a release tag is pushed.

**Values:**

| Setting | Value |
|---|---|
| `appId` | `com.hazia.penelope` |
| `minSdkVersion` | 23 |
| `compileSdk` and `targetSdk` | 36 |
| JDK | 21 |
| PWA address | `https://haziaferi.github.io/Penelope/` |
| PWA deploy | jobs `pwa-package` and `pwa-deploy` in `.github/workflows/release.yml`, on each `vX.Y.Z` tag, only after the `release` job (version check R47, unit tests R52, signed APK R51) succeeds |

**Evidence:** `capacitor.config.json`, `android/variables.gradle`; checked 2026-12-10. GitHub Pages was switched on for `haziaferi/Penelope` on 2026-12-11 with GitHub Actions as its source, and the `github-pages` environment accepts `v*.*.*` tags beside `main`. Every path in `sw.js` and `manifest.webmanifest` is relative, so the app runs under `/Penelope/`. Not checked: a deploy, since no release tag exists yet. The address shares the `haziaferi.github.io` origin, and so its browser storage, with any other Pages site published under that account.

**Acceptance:** CI builds the debug APK, and the PWA served from `www/` loads offline after its first visit. After a release tag, `https://haziaferi.github.io/Penelope/` serves that tag's `www/` and loads offline after its first visit.

**Not:** Deploying on every merge to `main`: the web version would run ahead of the released APK and of the phase gates (R53). A separate Pages workflow on the same tag: it would publish even when the APK release fails, for example before the shared key exists (R46). Netlify, Cloudflare Pages or Codeberg Pages: each needs an account outside GitHub. An own domain: it costs a yearly fee and DNS upkeep.

**Since:** 2026-12-11 · owner · agreed rewording

### D-R43 · One source for the web code

**Rule:** `www/` is the only source of the app's web code and content. `android/app/src/main/assets/public/` is written only by `npx cap sync android` and is never edited by hand or committed.

**Evidence:** On 2026-12-10 the two folders differed only by the `cordova.js` and `cordova_plugins.js` files that sync adds. `tools/sync-check.sh`, its README and baselines were removed on 2026-12-10.

**Acceptance:** `.gitignore` excludes the synced folder, and after `npx cap sync android` a recursive diff of the two folders shows only the two `cordova` files.

**Not:** Hand-maintained copies checked by `tools/sync-check.sh`: it approves a hand-kept divergence between the copies, which R43 rules out.

**Since:** 2026-12-10 · owner · agreed rewording

### I-R44 · Android permissions and hardening

**Rule:** The Android build requests only the permissions below and keeps the hardening settings below.

**Values:**

| Item | Value |
|---|---|
| Permissions | `SCHEDULE_EXACT_ALARM`, `USE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK`, `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, `POST_NOTIFICATIONS` |
| `allowBackup` | `false` |
| Cleartext traffic | off, through `networkSecurityConfig` |
| `android:exported` | set on every component |
| Release build | `minifyEnabled` and `shrinkResources` on |

**Evidence:** `AndroidManifest.xml:54` to `AndroidManifest.xml:59`; checked 2026-12-10. Not checked: whether IzzyOnDroid and F-Droid accept both exact-alarm permissions together.

**Since:** 2026-12-10 · builder · own words

### D-R45 · PWA offline cache

**Rule:** The service worker precaches the app shell, the font, the icons and every content file of both languages, fetched past the browser's HTTP cache, and serves them cache-first. `CACHE_VERSION` in `sw.js` changes whenever a cached file changes.

**Values:**

| Setting | Value |
|---|---|
| `CACHE_VERSION` | `penelope-v20` |

**Evidence:** `PRECACHE_URLS` and the `install` handler in `sw.js`. Checked 2026-12-10 in the PWA: after a version change the cache held the new `queue-engine.js` and both languages' `glossary.json` and `roadmap.md`. Before this, the install step stored a stale HTTP-cached `queue-engine.js` under the new version, and the glossary and roadmap files were not precached, so switching language offline could fail.

**Acceptance:** Every file `loadAllData()` fetches, for both languages, is in `PRECACHE_URLS`; after a version change, each cached file matches the deployed one.

**Not:** `cache.addAll()` on plain URLs: it may store the browser's HTTP-cached copy instead of the deployed file.

**Since:** 2026-12-12 · builder · own words

### D-R46 · Signing

**Rule:** Until the shared release key for the owner's Android apps exists, Penelope is installed as a debug APK. Every published APK is signed with that shared key, which is never committed; CI reads it from GitHub secrets.

**Evidence:** `android/app/build.gradle` signs the release build only when `RELEASE_KEYSTORE_PATH` is set, reading the passwords and alias from the environment; `release.yml` decodes the keystore from the `RELEASE_KEYSTORE_BASE64` secret, fails when it is missing, and runs `apksigner verify --print-certs`. Written 2026-12-10. Not checked: the shared key does not exist yet.

**Acceptance:** `apksigner verify --print-certs` on a release APK shows the shared key's certificate.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R47 · Version numbers

**Rule:** The first public release is 1.0.0. `package.json` `version` and `versionName` are always the same `X.Y.Z`, and `versionCode` grows by one with each release.

**Evidence:** `versionName "1.0.0"` and `versionCode 1` in `android/app/build.gradle`, `"version": "1.0.0"` in `package.json`; checked 2026-12-10. `tools/check-versions.js` compares them, and the release tag too; `ci.yml` and `release.yml` run it. Checked 2026-12-10 in the first CI run on `main`: it printed "versions match: 1.0.0". `tests/versions.test.js` checks that a differing `versionName`, tag or a version that is not `X.Y.Z` fails, and that the command exits 1 on a wrong tag.

**Acceptance:** CI fails when `versionName` and `package.json` `version` differ.

**Since:** 2026-12-10 · owner · agreed rewording

## 14. Repository

### D-R48 · Code licence

**Rule:** The code is licensed GPL-3.0. The vendored Fraunces font keeps its SIL OFL licence.

**Evidence:** `LICENSE` is the standard 674-line GPL-3.0 text, the same file as in five other local repositories; `www/fonts/OFL.txt` sits beside the font; the README's "Licence" section names both. Checked 2026-12-10.

**Acceptance:** `LICENSE` holds the GPL-3.0 text, and the font's licence file sits beside it in `www/fonts/`.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R49 · Public repository

**Rule:** The project is published as `haziaferi/Penelope`. No personal details other than the `haziaferi` handle and `com.hazia` package appear in it, and secrets stay out of it.

**Values:**

| Item | Handling |
|---|---|
| Names, emails, local paths, personal wording in docs | removed or made general |
| Keystore, `keystore.properties`, signing passwords | gitignored; CI reads GitHub secrets |
| `android/local.properties`, `.idea/`, build output | gitignored |
| Every push | runs `publish_check.py` as the pre-push hook |

**Evidence:** `haziaferi/Penelope` created public on 2026-12-10. Before the first push, `publish_check.py --history` found nothing in 114 files, 3 commits and their authors (the GitHub noreply address); a planted local path in a test file was caught, so the check can fail. The pre-commit and pre-push hooks are installed in the build machine's checkout and ran on the first push. On 2026-12-10 the README lost its personal wording ("per your request", "per your instruction", references to a design conversation) and its stale claims (English-only interface, 51 light prompts).

**Acceptance:** `publish_check.py` passes on every pushed commit, and a search of the repository for the owner's name and email finds nothing.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R50 · How changes land

**Rule:** Changes reach `main` only through pull requests that the owner merges after CI passes; nothing is pushed to `main` directly. Each release is tagged `vX.Y.Z`.

**Evidence:** Ruleset "main: pull requests and CI" (id 29215718), active on the default branch since 2026-12-10, with no bypass: a pull request with no required approvals, the five pull-request checks of R51, and no deletion or force push. The README's "How changes land" section says the same. Checked 2026-12-10 through `rules/branches/main`. The first three commits reached `main` by the initial push, before the ruleset existed.

**Acceptance:** A ruleset on `main` requires a pull request and passing CI checks.

**Since:** 2026-12-10 · owner · agreed rewording

### D-R51 · Continuous integration

**Rule:** GitHub Actions runs the jobs below on the triggers each row gives.

**Values:**

| Job | Runs | Trigger |
|---|---|---|
| Unit tests | `node --test` | every pull request |
| Build | `./gradlew assembleDebug` after `npx cap sync android` | every pull request |
| Lint | Android lint | every pull request |
| CodeQL advanced | languages `javascript-typescript`, `java-kotlin`, `actions` | every pull request and weekly |
| Release | signed APK attached to the GitHub Release | tag `vX.Y.Z` |
| PWA | `www/` published to GitHub Pages (R42) | tag `vX.Y.Z`, after Release succeeds |

**Evidence:** `.github/workflows/ci.yml` (unit tests, build, lint), `.github/workflows/codeql.yml` (CodeQL, also weekly on Monday) and `.github/workflows/release.yml` (release, and the PWA jobs added 2026-12-11); written 2026-12-10. Every workflow starts with read-only `permissions`, and checkout keeps no credentials. First run on `main`, 2026-12-10: unit tests and CodeQL passed; the build failed with exit code 126 because `android/gradlew` was stored without its execute bit, which the pull request after it fixes. That pull request also scopes lint's `ProtectedPermissions` off `SCHEDULE_EXACT_ALARM` (R44); at `6089bf7` all five pull-request checks pass, and they are the required checks of R50. Not checked: the release workflow, which needs the shared key (R46).

**Acceptance:** All six jobs exist and the pull-request jobs are required checks on `main`.

**Since:** 2026-12-11 · owner · agreed rewording

## 15. Test plan

### D-R52 · Test plan

**Rule:** Each level below runs as its row says. Unit tests use Node's built-in test runner, with no test dependency added.

**Values:**

| Level | Covers | Rules | Runs |
|---|---|---|---|
| Unit | queue engine, state repair, backup validation and merge, markdown | R11, R18, R19, R21, R22, R23, R24, R25, R27, R30, R40, R41 | every pull request |
| Build and lint | the APK builds; lint passes | R42 | every pull request |
| Static analysis | CodeQL | R51 | every pull request and weekly |
| Android audit | permissions, accessibility, hardening | R04, R35, R44 | before each release |
| Device walk | every job of R01 on an Android phone and on the PWA; logcat shows no Content-Security-Policy error | R01, R05, R34, R35, R36, R61 | before each release |

**Evidence:** `tests/penelope-cases.js` holds 24 unit cases (R11, R18, R19, R21, R22, R23, R24, R25, R27, R30, R34, R35, R37, R40, R41), each named with its `SPEC:Rnn`; `tests/engine.test.js` runs them under `node --test`, and a browser can run the same cases. `tests/versions.test.js` holds 6 cases for R47. CI runs `node --test "tests/*.test.js"`. Checked 2026-12-10: the first 19 cases pass in the browser; all 26 pass under `node --test` in CI on pull request 2 (26 pass, 0 fail). Checked 2026-12-12: the exact-alarm R37 case fails against the earlier `res.value` check, and all 24 cases pass in the browser with both R37 cases in.

**Acceptance:** The unit test files cite the rule they check as `SPEC:Rnn`.

**Since:** 2026-12-11 · owner · agreed rewording

## 16. Rollout

### D-R53 · Release phases

**Rule:** Penelope is published in the phases below. A phase starts only when its gate holds, and a release is withdrawn when its rollback trigger fires.

**Values:**

| Phase | Channel | Gate | Rollback trigger |
|---|---|---|---|
| 1 | GitHub Releases (signed APK) and the PWA | R15 and R16 answered; R05, R34, R35, R39, R41, R47 built; test plan passes | any report of lost progress or an unreachable Support button |
| 2 | IzzyOnDroid | phase 1 out for 30 days without a rollback; shared release key in use | the same as phase 1 |
| 3 | F-Droid | phase 2 accepted; reproducible build; no non-free dependency | the same as phase 1 |

**Acceptance:** Each release's notes name its phase and the gate checks that passed.

**Since:** 2026-12-10 · owner · agreed rewording

## 17. Edge cases

### I-R54 · Content removed under existing progress

**Rule:** A confirmed prompt id absent from the content stays in `deepDone`, is ignored by the sequence and is not counted in Progress.

**Evidence:** `getNextDeep()` and `getProgressSummary()` walk the current content's ids only; checked 2026-12-10.

**Since:** 2026-12-10 · builder · own words

### I-R55 · Light category with no prompt left

**Rule:** When a light category has no prompt to offer, its slot is left out of the session rather than filled from another category.

**Evidence:** `generateSession()` drops `null` picks; checked 2026-12-10.

**Since:** 2026-12-10 · builder · own words

## Acceptance list

- R01 · Jobs and how often: Each job can be completed on the Android build and on the PWA, starting from a fresh install.
- R03 · Writing is never stored: No text input in the app accepts prompt responses; the backup file holds no free text written by the user.
- R04 · Nothing leaves the device: The merged manifest of a release build has no `INTERNET` permission, and the PWA, once cached, makes no request other than to its own origin.
- R61 · Content-Security-Policy: In the PWA every screen, both sheets, a restore and a backup export raise no `securitypolicyviolation` event; on an Android device the app opens with its saved progress, the reminder fires, and logcat shows no Content-Security-Policy error.
- R05 · Support always reachable: On each of the four tabs, with each sheet open, and at text size 200% on a 360 dp wide screen, the Support button is fully visible and opens the Support sheet with one tap.
- R07 · Visual identity: The design audit finds every colour in `style.css` within the clay family except `--color-support`, and every text pair at or above 4.5:1.
- R58 · Pressed feedback: Holding each control in the table shows its fill; `prefers-reduced-motion` changes nothing, because nothing moves.
- R60 · Switch states: In Settings, an off, an on and a partly-on track switch and an off and an on unit switch each draw the track and knob in the table; an off switch's computed border colour is `rgb(125, 114, 102)`; with forced colors on, the off knob is `CanvasText` and the on track `Highlight`.
- R13 · Original language of the content: Both languages have the same ids in every content file.
- R15 · Content licence: `LICENSE-content.md` names CC BY-SA 4.0 and `www/data/`, and the README's "Licence" section points to it.
- R16 · Crediting the source books: The README's "Sources" section names exactly the books in the table, and no screen of the app shows a credits paragraph.
- R18 · Gender-neutral asterisks: A unit test renders Track C's name with literal asterisks and a bold span containing a gender-neutral asterisk as one `<strong>`.
- R19 · Track order: A unit test with all tracks on and Track 0 finished offers Track A's first prompt.
- R20 · Track C unit order: Both languages' `track_unit_order.json` list Track C in this order.
- R21 · One deep prompt a day: A unit test: a session left unconfirmed yields the same deep prompt the next day; a confirmed one yields the next prompt.
- R22 · Tracks on by default: A unit test on `getDefaultState()`.
- R23 · Track B overlap units: A unit test: a fresh state's Track B starts at unit 8; switching unit 3 on offers unit 3 first.
- R24 · Unit switches: A unit test: confirm a prompt, switch its unit off and on again, and the prompt is still done.
- R25 · Onboarding cards: A unit test: each of the five tracks shows its card exactly once, in track order.
- R27 · Light prompt selection: A unit test: across 100 generated sessions, no light prompt repeats one of its category's last 6 confirmed prompts while others are available.
- R28 · Start screen: A cold start shows Today.
- R29 · One session per day: After Replace with a backup made on an earlier day, Today shows a session for today's date.
- R30 · Confirm and undo: A unit test: confirm then undo returns a state deep-equal to the one before.
- R59 · Confirmed prompt: On a confirmed card the only button in the footer is "Annulla", and the status beside it has no outline.
- R57 · Android Back button: On a device: with Support open over Settings, Back closes Support, a second Back shows Today, and a third leaves the app.
- R34 · Language: A fresh install on an Italian device opens in Italian, on an English or French device in English; after switching in Settings, a restart keeps the chosen language.
- R35 · Text size: The Android accessibility audit passes text resizing to 200% (WCAG 1.4.4); at 200% on a 360 dp wide screen no text is clipped or overlapped.
- R36 · Daily reminder: A fresh state has the reminder off with time `20:00`.
- R37 · Reminder reliability on Android: On an Android 13 or later device with the reminder on and notifications refused, a launch shows no permission dialog, and Settings shows the notifications line with "Correggi"; after it is granted in the system settings, the line is gone when the app is back in front, and `dumpsys alarm` lists the reminder without a relaunch. A return to the app while the reminder is on screen leaves it there.
- R39 · Support content: Each number is checked against its service's own site before every release, and the check date is recorded in the release notes. No `track_notes.json` contains a helpline number other than `112` in Italian.
- R40 · Backup file: Unit tests: a file tagged `patina` restores; a file with `formatVersion` 2 is refused with `backup.error.newerVersion`; a file one character over 10 MiB is refused with `backup.error.readFailed`.
- R41 · Restore: merge or replace: The R41 cases in `tests/penelope-cases.js` pass under `node --test "tests/*.test.js"`.
- R42 · Platforms: CI builds the debug APK, and the PWA served from `www/` loads offline after its first visit. After a release tag, `https://haziaferi.github.io/Penelope/` serves that tag's `www/` and loads offline after its first visit.
- R43 · One source for the web code: `.gitignore` excludes the synced folder, and after `npx cap sync android` a recursive diff of the two folders shows only the two `cordova` files.
- R45 · PWA offline cache: Every file `loadAllData()` fetches, for both languages, is in `PRECACHE_URLS`; after a version change, each cached file matches the deployed one.
- R46 · Signing: `apksigner verify --print-certs` on a release APK shows the shared key's certificate.
- R47 · Version numbers: CI fails when `versionName` and `package.json` `version` differ.
- R48 · Code licence: `LICENSE` holds the GPL-3.0 text, and the font's licence file sits beside it in `www/fonts/`.
- R49 · Public repository: `publish_check.py` passes on every pushed commit, and a search of the repository for the owner's name and email finds nothing.
- R50 · How changes land: A ruleset on `main` requires a pull request and passing CI checks.
- R51 · Continuous integration: All six jobs exist and the pull-request jobs are required checks on `main`.
- R52 · Test plan: The unit test files cite the rule they check as `SPEC:Rnn`.
- R53 · Release phases: Each release's notes name its phase and the gate checks that passed.

## Out of scope

### D-R56 · Out of scope

**Rule:** The items below are ruled out.

**Values:**

| Item | Why |
|---|---|
| In-app writing or journal | R03 |
| Cloud sync, accounts | R04 |
| Analytics, crash reporting | R04 |
| Web Push | R04 |
| Native iOS app | the PWA covers iPhone |

**Acceptance:** none: a scope boundary.

**Since:** 2026-12-10 · owner · agreed rewording
