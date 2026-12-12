# Penelope

A personal, fully offline guided-writing companion for Android. Every day it surfaces
three prompts — one from a structured, difficulty-ordered practice track, two from a
lighter rotating pool (directed gratitude, expressive processing, savoring, values &
progress). You write on paper or wherever you already keep a journal; the app never
stores what you write, only which prompt you used and when.

The interface and all content come in Italian (the original) and English. The first
launch follows the system language — Italian for an Italian system, English otherwise —
and Settings can switch it at any time. `SPEC.md` holds the current rules for everything
below; where this README and the spec disagree, the spec is right.

## What's in this project

```
penelope/
├── capacitor.config.json      — app id, name, web dir, LocalNotifications config
├── package.json
├── www/                       — the actual app (HTML/CSS/JS) — also the whole PWA build
│   ├── index.html
│   ├── manifest.webmanifest   — PWA install metadata (see "Running it as a PWA" below)
│   ├── sw.js                  — offline service worker (PWA build only)
│   ├── icons/                 — PWA/Home Screen icons, rendered from the same ensō mark
│   ├── css/style.css          — Wabi-sabi theme (see "Visual identity" below)
│   ├── fonts/                 — vendored Fraunces variable font (SIL OFL, see "Visual identity")
│   ├── js/
│   │   ├── pwa.js             — service worker registration + persistent storage (web only)
│   │   ├── storage.js         — Preferences-backed local storage, localStorage on web
│   │   ├── queue-engine.js    — session generation, sequencing, confirm/reshuffle
│   │   ├── notifications.js   — the one daily local reminder, web nudge fallback
│   │   ├── export-import.js   — backup/restore envelope + validation (see below)
│   │   └── app.js             — screens & rendering
│   └── data/                  — all content, as JSON (see "Content" below)
└── android/                   — native Android project (open this in Android Studio)
    └── .../ExportImportPlugin.java  — custom SAF-based export/import plugin
    └── .../PowerPlugin.java         — battery-optimization exemption check/request,
                                       backs the reminder-reliability prompts in Settings
```

`capacitor.config.json` rather than the more common `capacitor.config.ts` — Capacitor supports both equally (TypeScript only buys you editor type-checking on the config shape), and TypeScript isn't used anywhere else in this project, so a `.ts` file would've been the one odd-language-out for zero benefit. No `typescript` package was ever an actual dependency here either way. The native side's own language choice is separate and unrelated: Java targeting JDK 21, per `android/app/build.gradle`.

One thing worth knowing since it no longer has anywhere to live as an inline comment: `plugins.LocalNotifications` is the only plugin configured here on purpose — there's no `SplashScreen` or `StatusBar` block because those packages aren't installed (`package.json` only pulls in `local-notifications`, `preferences`, and `app`). Add `@capacitor/splash-screen` / `@capacitor/status-bar` if you ever want to customize either beyond Capacitor's default template behavior. The launch screen itself needs no plugin: the launch theme in `android/app/src/main/res/values/styles.xml` shows the ensō launcher icon on the paper colour through `androidx.core:core-splashscreen`, and `drawable/splash.xml` is that colour alone.

## Backup & restore

Settings → Backup & restore. Exports the entire local state (track progress, settings,
history — never entry text, which is never stored at all) as a single JSON file, through
Android's Storage Access Framework: the system's own "save as" / "open" picker, so the
file can go anywhere the picker can reach — local storage, an SD card, or a folder backed
by a sync/cloud app if one is installed.

No new permission was needed for this — that's the actual point of SAF over the older
storage-permission model, and it keeps this app's manifest exactly as minimal as before.
The custom plugin (`ExportImportPlugin.java`) only ever moves an opaque JSON string
through a user-chosen `Uri`; it has no idea what a "track" or "prompt" is. All shape
validation — rejecting a file that isn't a real backup, or one from a newer format
version — happens in `www/js/export-import.js`, so the native surface stays small enough
to read in one sitting. A backup exported while the app was still called Patina is still
accepted on import — it's the same app's data, just from before this rename.

Restore first lets you pick the file. A valid backup then opens a sheet with three
choices: **Merge** adds the file's completed prompts and history to the phone's, keeping
the phone's settings and today's prompts; **Replace** swaps everything on the phone for
the file's contents, with no undo; **Cancel** changes nothing.

## Content included

Five practice tracks plus a light rotating pool (gratitude, expressive processing,
savoring, values), with the same counts in each language (`www/data/it/`,
`www/data/en/`):

| Source | Prompts |
|---|---|
| Track 0 — Foundation: Self-Knowledge | 22 |
| Track A — DBT Skills | 440 |
| Track B — Mindfulness & Acceptance | 212 |
| Track C — Inner Child & Adolescent Work | 190 |
| Track D — Eating Recovery | 168 |
| Light rotating pool (gratitude / expressive / savoring / values) | 192 |
| Research library entries | 11 |
| Unit intro notes ("why this, right now?", one per unit across all 5 tracks) | 54 |

**Design decisions baked into the queue engine** (`www/js/queue-engine.js`):
- Only **one deep-track prompt** is ever offered per day, advancing strictly in sequence
  — it only moves forward once you confirm you've actually written it.
- Tracks are concatenated in the order **0 → A → B → C → D**; only enabled tracks
  (toggled in Settings) are included, and a track already finished is skipped in favor
  of the next enabled one.
- **Track B starts at unit 8:** units 1–7 are off by default, since the source roadmap
  notes they cover the same ground as Track A's Mindfulness theme. Any of them can be
  switched back on per unit in Settings.
- **Track C's tier-ambiguous phases** (3, 7, 12 — originally labeled "Tier 1–2" / "Tier
  2–3") are grouped into Tier 2, sequenced after the phases that are unambiguously
  Tier 2 (4, 5, 6, 11). The Tier 1 group (1, 2, 10) and Tier 3 group (8, 9, 13) keep
  their original phase order.
- **Every track shows a one-time onboarding card** before its first prompt — its
  "before you start" note from `track_notes.json`, plus a safety note for Track C
  specifically (`unit_intros.json`'s Phase 0, which has no discrete prompts of its own).
- **"Why this, right now?" (`unit_intros.json`) is not meant to cover every unit.** It
  exists for points where the practice's landscape genuinely shifts — enough steps have
  been taken that something now needs framing it didn't need before — not as a running
  commentary on each unit. Track 0 intentionally has zero coverage: it's explicitly a
  gentle, low-stakes on-ramp, so nothing in it represents that kind of shift. Sparse
  coverage elsewhere in the data isn't automatically a gap — check with the content's
  author about the curriculum's actual transition points before assuming it's missing.
- The two light-pool prompts each day avoid repeating anything used in the last 6
  sessions per category, and reset automatically if a category's pool runs low.
- Nothing you write is ever stored. `history` in local storage is metadata only —
  date, track/category, and prompt id.

## Support resources (persistent, in-app)

A "Support" button stays at the top of every screen, above every sheet, and opens a list
of helplines that depends on the interface language: Italian lines in Italian, US lines
in English. The list lives in `SUPPORT_RESOURCES` in `www/js/strings.js` (rule R39 in
`SPEC.md`). Helplines change their numbers and hours, so check each entry before every
release.

## Building the APK

**Prerequisites:** Node.js, JDK 21, Android Studio (for the SDK).

```bash
cd penelope
npm install
npx cap sync android
```

Then either open `android/` in Android Studio and click Run, or from the command line:

```bash
cd android
chmod +x gradlew        # Mac/Linux only
./gradlew assembleDebug          # Mac/Linux
gradlew.bat assembleDebug        # Windows
```

## Running it as a PWA (no Android Studio, works on iPhone)

`www/` is also a self-contained, installable web app — no build step, no Capacitor
involved at runtime. Every Capacitor-only call in the JS (`Preferences`, `LocalNotifications`,
the custom `ExportImport` plugin) already falls back to a plain web equivalent when
`window.Capacitor` isn't present, so the exact same `www/` folder serves both the APK and
the PWA build.

**What was added for this:**
- `manifest.webmanifest` + `icons/` — install metadata and app icons (rendered from the
  same ensō vector as the Android launcher icon, see "Visual identity" below).
- `sw.js` — a cache-first service worker that precaches the entire app shell (HTML, CSS,
  JS, all `data/*.json`, the font) on first load, so every visit after that is fully
  offline. Bump `CACHE_VERSION` inside it whenever a cached file changes; that's the whole
  update mechanism.
- `js/pwa.js` — registers the service worker and requests persistent storage. Both are
  no-ops inside the native app.
- Web fallbacks inside the existing files rather than new parallel code paths:
  `storage.js` already had a `localStorage` fallback; `export-import.js` now offers a
  `Blob` + download link for export and a hidden `<input type="file">` for import when the
  native SAF plugin isn't present; `notifications.js` now degrades to a best-effort,
  once-a-day "nudge on open" using the web `Notification` API (see limitation below).

**Where it lives:** https://haziaferi.github.io/Penelope/. On each `vX.Y.Z` release tag,
`.github/workflows/release.yml` publishes `www/` there once the signed APK's GitHub Release
has been created, so the web version always matches the released APK (see `SPEC.md`, R42).
If the APK release fails, the PWA is not published. Merging to `main` does not change it.
Nothing is published there before the first release tag.

**To install on iPhone:** open https://haziaferi.github.io/Penelope/ in Safari → Share → **Add to Home Screen**.
From then on it opens full-screen from its own icon, like a native app, and works offline
after the first load.

**Two real limitations, both platform limits rather than bugs here:**
1. **Storage persistence.** Apple states that Home Screen web apps are exempt from
   Safari's normal 7-day storage eviction, but the documentation is thin and some reports
   describe iOS clearing IndexedDB/cache after long stretches of total inactivity anyway.
   `js/pwa.js` requests persistent storage via `navigator.storage.persist()` on every
   boot, which helps but isn't guaranteed — this is exactly why Backup & Restore (now
   working on web too, see above) matters more for the PWA build than for the native app.
2. **The daily reminder.** There is no offline-capable way for a closed PWA to fire a
   notification at a fixed time — that's a WebKit/Chrome platform limit, not something
   fixable from application code, and doing it via Web Push would mean routing through an
   external server, which breaks this app's "nothing ever leaves the phone" principle.
   The web build's Settings screen says this plainly instead of implying parity with the
   native alarm: if permission is granted, opening the app after the reminder time shows
   one real notification per day; there's no substitute for a true background alarm short
   of the native Android app, or a manual reminder in the phone's own Clock/Reminders app.

Debug APK lands at `android/app/build/outputs/apk/debug/app-debug.apk`. Install it via
`adb install app/build/outputs/apk/debug/app-debug.apk`, or copy the file to your phone
and open it with a file manager (you'll need "install from unknown sources" allowed for
whichever app you use to open it).

If Gradle can't find your SDK, create `android/local.properties` with:
```
sdk.dir=/path/to/your/Android/Sdk
```
(Android Studio → Settings → Languages & Frameworks → Android SDK shows the exact path.)

### Release build

Releases are built by `.github/workflows/release.yml` when a `vX.Y.Z` tag is pushed: it
checks the tag against the versions, runs the tests, signs the APK with the release key
held in the repository's secrets, and attaches it to a GitHub Release. Locally,
`./gradlew assembleRelease` signs only when `RELEASE_KEYSTORE_PATH`,
`RELEASE_KEYSTORE_PASSWORD`, `RELEASE_KEY_ALIAS` and `RELEASE_KEY_PASSWORD` are set in the
environment; otherwise it builds an unsigned APK. Never commit a keystore or its
passwords.

## Security/audit self-check

This scaffold already passes the standard hardening checks:

```
✓ allowBackup="false", and dataExtractionRules excluding all data from cloud backup and
  device-to-device transfer (Android 12+)
✓ networkSecurityConfig set, cleartext traffic disabled
✓ No INTERNET permission requested at all — the app is fully offline
✓ Content-Security-Policy in index.html: the page loads and contacts only its own origin
✓ android:exported explicitly set on all components
✓ enableOnBackInvokedCallback (predictive back gesture support)
✓ minifyEnabled + shrinkResources in release builds
✓ ProGuard rules cover Capacitor core, plugin annotations, Kotlin metadata
✓ compileSdk/targetSdk 36, AGP 8.7.2, Gradle 8.11.1 (all meet current minimums)
```

The Backup & restore feature (SAF-based export/import) added zero new manifest entries —
the checklist above is unchanged from before that feature existed.

The reminder's background reliability is now handled at runtime rather than left as a
manual step — see "Notifications not firing" below for what that covers.

## Notifications not firing (background reliability)

If the daily reminder shows up right after you toggle it on but stops appearing once
you haven't opened the app in a while, this is almost never the app failing to schedule
the notification — `LocalNotifications.schedule()` hands the alarm to Android's
`AlarmManager`, which fires independently of whether the app process is alive. The three
things that actually stop it:

1. **OEM battery management.** Xiaomi, Samsung, OnePlus, Huawei and similar all ship a
   battery manager on top of stock Android that kills scheduled alarms for apps that
   aren't explicitly exempted, regardless of how correctly the alarm was set. Settings →
   "Remind me daily" now shows a "Fix" prompt when this is the case (backed by a small
   native plugin, `PowerPlugin.java`, that calls
   `Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`).
2. **Exact alarms toggled off.** Android's per-app "Alarms & reminders" permission can be
   off, or get silently revoked by the user later — when that happens the OS deletes any
   exact alarm the app had scheduled. Settings now checks
   `LocalNotifications.checkExactNotificationSetting()` on every launch, on every return
   to the app and after the toggle changes, and offers a "Fix" button that opens the
   relevant system setting via `changeExactNotificationSetting()`.
3. **Notifications refused.** While notification permission is refused, the plugin
   rejects `schedule()` outright, so no alarm exists at all. Settings shows a "Fix" prompt
   that asks again, or opens the app's notification settings once Android has stopped
   showing the dialog. The app never asks on its own at launch or on a return.

All three checks run automatically in Settings whenever the reminder is on. `boot()` in
`app.js` also re-issues `scheduleDailyReminder()` on every app launch as a cheap,
idempotent safety net, so a reminder that got silently dropped between sessions repairs
itself the next time the app is opened, without needing the user to re-toggle it. On a
return to the app, `rearmIfMissing()` in `notifications.js` schedules the reminder only
when notifications are allowed and the plugin lists none pending, so a permission granted
in the system settings takes effect right away. It doesn't re-issue on every return,
because scheduling first clears a reminder already on screen. After a phone restart, the
plugin's own boot receiver reschedules the saved reminder. SPEC.md rule R37 lists every
moment the reminder is scheduled.

If reminders are still unreliable after all three checks pass, it's most likely a
manufacturer-specific "auto-start manager" (common on Xiaomi/Oppo/Vivo) that sits outside
the standard Android battery-optimization API entirely — there's no programmatic fix for
that; the user has to allow auto-start for the app manually in that phone's own settings
app.

## Extending this later

- Track toggles, reminder time, and progress are all in Settings — nothing here is final.
- To add more prompts to the light rotating pool, edit `light_prompts.json` in both
  `www/data/it/` and `www/data/en/`, bump `CACHE_VERSION` in `www/sw.js`, and re-run
  `npx cap sync android`. `www/` is the only source: never edit the synced copy under
  `android/app/src/main/assets/public/`.
- Run the unit tests with `node --test "tests/*.test.js"` (Node 22, no dependencies).
- The app icon is a generated ensō (imperfect brushstroke circle) — see "Visual identity"
  below if you want to regenerate it with different proportions.

## Visual identity

Originally named Marginalia with a literary "paper & ink" theme; renamed to Patina and
reskinned around a **Wabi-sabi** aesthetic (impermanence, honoring the imperfect rather
than smoothing it over) to better match what the app is actually for. Renamed again to
**Penelope**, with the visual identity (palette, type, icon) carried over unchanged —
this was a naming and package-identity change only, not a design change.

- **Palette** (`www/css/style.css` `:root`): one warm clay/umber hue family throughout
  (H≈16–40°), with a single deliberate break to a muted teal (H≈186°, near-complementary)
  for `--color-support` only, so the crisis-support button never reads as just another
  "confirm" action. Every text pair is ≥4.5:1 contrast, every tier dot ≥3:1 against the
  card surface — verified computationally, not eyeballed.
- **Tier progression** (`--color-tier1..4`) reads as depth via hue-drift + saturation
  (raw clay → fired terracotta) rather than a flat lightness ramp, so all four stay
  legible at 8px dot size instead of collapsing into each other.
- **Type**: [Fraunces](https://github.com/undercasetype/Fraunces) (SIL OFL, vendored at
  `www/fonts/Fraunces-Variable.woff2`, ~195KB, converted losslessly from the upstream TTF — the one deliberate asset-weight trade-off
  in an otherwise tiny offline app), specifically for its `WONK` variable axis, which
  turns on the font's intentionally-irregular alternate letterforms. The previous serif
  stack (`Iowan Old Style` etc.) was never actually available on Android and always
  silently fell back to the system default; this one is bundled so it actually renders
  as designed. To update it, take upstream's `Fraunces-Variable.ttf` and run
  `python -m fontTools.ttLib.woff2 compress -o Fraunces-Variable.woff2 Fraunces-Variable.ttf`
  (fontTools with brotli; from the TTF of 2026-12-11 this reproduces the vendored file
  byte for byte), then raise `CACHE_VERSION` in `www/sw.js`.
- **Shape**: irregular, fixed per-component border-radius presets (`--radius-card`,
  `--radius-card-alt`, …) instead of one uniform radius — alternating between two presets
  on cards so the asymmetry reads as a considered rhythm, not a mistake.
- **Texture**: a small (~1.3KB) generated paper-grain PNG, tiled at low opacity as the
  page background — the design's "visible imperfection" signature element.
- **Icon**: `android/app/src/main/res/drawable/ic_launcher_foreground.xml` — an ensō
  built from actual polar-coordinate stroke geometry (tapering width, wavering
  centerline, deliberate gap), not hand-drawn path data. Legacy (pre-API26) raster
  mipmaps were regenerated at all 5 densities from the same source so old-Android
  devices see the same icon, not a stale default. The script that generated them is not
  in this repository. `www/icons/` (PWA manifest + Home Screen icons) are rendered from
  this exact same path data on a flat `--color-bg` square, so the installed-PWA icon and
  the APK launcher icon are the same mark, not two different logos. The adaptive icon
  (API 26+) draws this vector directly, and its `<monochrome>` layer,
  `drawable/ic_launcher_monochrome.xml`, carries the same path for Android 13+ themed icons.
- **This time, the identity actually changed underneath too**: `applicationId`/`appId` is
  now `com.hazia.penelope` (was `com.personal.marginalia`), and the local storage key is
  `penelope_state_v1` (was `marginalia_state_v1`). When this app was renamed
  Marginalia → Patina, both of those were deliberately left alone, because changing
  `applicationId` alone makes Android treat it as a completely different app for
  signing/update purposes — there was no reason to also eat the storage-key-orphaning
  risk on top of that when nothing required it. The Penelope rename changed the
  applicationId on purpose, which already means any existing install won't receive this
  as an update (a fresh install is required, same as any `applicationId` change) — so the
  storage key had nothing left to protect by staying the same, and renaming it too for
  internal consistency cost nothing extra. If you do have real progress on a
  `com.personal.marginalia`-signed install already on a device, export a backup from it
  *before* installing this version — Backup & Restore reads across the rename (accepts
  files tagged `patina`), but there's no path for a package-identity change to carry data
  across automatically the way an in-place update would.

## How changes land

Changes reach `main` only through pull requests, merged by the owner after CI passes;
nothing is pushed to `main` directly. Releases are tagged `vX.Y.Z` (see `SPEC.md`, R47
and R50).

## Sources

The content is original writing; none of it is quoted from a book (see `SPEC.md`, R14).
Track B draws on two books:

- Cedar R. Koons, *The Mindfulness Solution for Intense Emotions*.
- Steven C. Hayes, Victoria M. Follette and Marsha M. Linehan (eds.), *Mindfulness and
  Acceptance: Expanding the Cognitive-Behavioral Tradition*.

## Licence

The code is licensed under the GNU General Public License v3.0 (`LICENSE`). The content in
`www/data/` is licensed under Creative Commons Attribution-ShareAlike 4.0 International
(`LICENSE-content.md`). The vendored Fraunces font keeps its SIL Open Font License
(`www/fonts/OFL.txt`).
