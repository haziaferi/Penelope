# tools/sync-check.sh

Verifies `www/` and `android/app/src/main/assets/public/` haven't drifted apart beyond the known, approved Sapere/Ricerca screen divergence. Run it after any edit that touches JS, CSS, or HTML in this project, before considering the change done.

## Usage

From the project root (the folder containing `www/` and `android/`):

```
tools/sync-check.sh                  # check for drift — exit 0 clean, 1 not
tools/sync-check.sh --update-baseline   # approve today's divergent-file diffs as correct
```

## What it checks

**Byte-identical files** — `queue-engine.js`, `storage.js`, `markdown.js`, `notifications.js`, `pwa.js`, `export-import.js`. These are supposed to be word-for-word identical between the two copies, always. Any difference at all is reported as `DRIFT` and fails the check — this is the "I edited one copy and forgot the other" case.

**Known-divergent files** — `app.js`, `strings.js`, `style.css`, `index.html`. These carry a real, permanent difference: www's screen is "Sapere" (Glossary + Ricerche tabs), android's equivalent is a simpler single "Ricerca" list. This divergence is expected and fine — the check isn't "are these identical," it's "did the *shape* of the difference change since it was last approved."

## Why a diff-of-a-diff, not a keyword allowlist

The first instinct is usually a keyword filter — grep the diff, ignore any line mentioning "Sapere" or "Ricerca," fail on anything left over. That was tried by hand across several review passes in this project before this script existed, and it doesn't hold up: most of the divergent CSS and JS is generic-looking code with no distinguishing keyword at all (`flex: 1;`, `border: none;`, a plain new class rule). A keyword filter either lets unrelated drift through because it happens not to mention the magic words, or it has to be hand-maintained forever as new divergent content is added, and either way it was already caught missing real drift once in this project's history.

Instead, this script freezes today's actual `diff www/X android_copy/X` output as a baseline file (`tools/.sync-baselines/*.diff`) once a human has looked at it and confirmed it's entirely the intended split. Every future run recomputes the live diff and compares it — not the files — against that stored baseline. If the diff is exactly what it was last time, nothing about the divergence changed, pass. If the diff itself changed in any way, something changed about the divergence — could be new unmirrored drift, could be a legitimate new Sapere/Ricerca change — either way it fails until someone runs `--update-baseline` to consciously accept the new diff as the new normal. This doesn't require the script to understand *why* two files differ, which is what makes it hold up against changes with no keyword to grep for.

## When you'll see `--update-baseline` requested

- The very first time this runs against a fresh clone (no baseline exists yet).
- After a genuine, intentional change to the Sapere/Ricerca split itself.
- After correctly mirroring an edit to a divergent file — even a perfectly correct mirror can shift the diff's line numbers or shape slightly (e.g. adding identical content to the true end of two differently-shaped files doesn't land at the same relative position), so don't be alarmed if a clean mirror still asks for approval. Read the "what changed in the diff itself" output first; if it's just the shape you expected, approve it. If anything in there is a surprise, that's exactly the case this script exists to catch.

## Verification performed before this shipped

Static analysis: `shellcheck` clean, zero warnings. `bash -n` syntax check clean.

Functional tests, run against a disposable copy of the full project (not committed): first run with no baseline correctly refuses to pass; `--update-baseline` correctly writes one baseline file per divergent file; a clean re-run afterward passes; unmirrored drift added to a byte-identical file (`queue-engine.js`) is caught immediately with the offending line shown; unmirrored drift added to a divergent file (`style.css`, a new CSS rule with no Sapere/Ricerca keyword — deliberately chosen as the case a keyword allowlist would have missed) is caught by the diff-of-diff even though the added rule looks nothing like existing divergent content; correctly mirroring that same change to both copies still correctly asks for re-approval (see "shifted shape" note above) rather than silently passing; approving via `--update-baseline` afterward closes the loop and returns to a clean pass; a missing file in one copy is correctly reported and fails.

One bug was found and fixed during review, before any of the above testing: the baseline filename flattening used `tr '/' '__'`, which — since `tr` only maps as many characters from the destination set as are actually available per source character — silently produced a single underscore rather than the intended double (`js/app.js` → `js_app.js`, not `js__app.js`). Cosmetic, not a collision risk (every flattened name stays unique), but the code and its own comment disagreed with what it actually did; fixed to `tr '/' '_'` with the comment corrected to match.
