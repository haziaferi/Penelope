#!/usr/bin/env bash
# sync-check.sh — verifies www/ and android/app/src/main/assets/public/ have not drifted
# apart in any way beyond the known, already-approved Sapere/Ricerca screen divergence.
#
# The project ships two copies of the same frontend (www/ for the PWA, android/.../public/
# for the Capacitor build). Most files are supposed to be byte-identical between them; a
# handful (app.js, strings.js, style.css, index.html) carry a real, permanent divergence —
# www's screen is called "Sapere" (Glossary + Ricerche tabs), android's equivalent is a
# simpler single "Ricerca" list — established back when that reconciliation was flagged as
# out-of-scope follow-up work.
#
# Two checks:
#   1. IDENTICAL_FILES must diff to nothing at all, ever. Any difference is unmirrored drift.
#   2. DIVERGENT_FILES are allowed to differ, but only in the specific way already approved.
#      Rather than trying to hand-write a pattern that recognizes "Sapere/Ricerca content"
#      (fragile: a lot of the divergent CSS/JS is generic-looking code with no distinguishing
#      keyword — see tools/README.md for why a keyword allowlist was tried and rejected), this
#      script freezes today's actual `diff www/X android_copy/X` output as a baseline file per
#      divergent file, and on every run compares the LIVE diff against that stored baseline.
#      Identical diff -> nothing changed about the divergence -> pass. Different diff -> either
#      new unmirrored drift, OR a legitimate new intentional change to the Sapere/Ricerca split
#      that simply hasn't been re-approved yet -> fail either way, until a human runs
#      --update-baseline to consciously accept the new diff as the new normal.
#
# Usage (from the project root — the folder containing www/ and android/):
#   tools/sync-check.sh                 check only, exit 0 if clean, 1 if not
#   tools/sync-check.sh --update-baseline   accept the current divergent-file diffs as correct

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
WWW="$ROOT/www"
PUB="$ROOT/android/app/src/main/assets/public"
BASELINE_DIR="$SCRIPT_DIR/.sync-baselines"

MODE="check"
if [ "${1:-}" = "--update-baseline" ]; then
  MODE="update"
fi

# Files that must be byte-identical between the two copies, no exceptions. If a real,
# permanent divergence is ever intentionally introduced into one of these, move it to
# DIVERGENT_FILES below rather than deleting it from this list silently.
IDENTICAL_FILES=(
  "js/queue-engine.js"
  "js/storage.js"
  "js/markdown.js"
  "js/notifications.js"
  "js/pwa.js"
  "js/export-import.js"
)

# Files with a known, approved, permanent divergence (the Sapere/Ricerca split). Checked
# against a frozen baseline diff rather than an exact match.
DIVERGENT_FILES=(
  "js/app.js"
  "js/strings.js"
  "css/style.css"
  "index.html"
)

fail=0
mkdir -p "$BASELINE_DIR"

echo "== Checking files that must be byte-identical =="
for f in "${IDENTICAL_FILES[@]}"; do
  www_file="$WWW/$f"
  pub_file="$PUB/$f"
  if [ ! -f "$www_file" ] || [ ! -f "$pub_file" ]; then
    echo "MISSING: $f (present in one copy but not the other)"
    fail=1
    continue
  fi
  if ! diff -q "$www_file" "$pub_file" > /dev/null; then
    echo "DRIFT: $f differs between www/ and the android copy — expected byte-identical."
    echo "  --- diff (first 20 lines) ---"
    diff "$www_file" "$pub_file" | head -20 | sed 's/^/  /'
    fail=1
  fi
done

echo ""
echo "== Checking known-divergent files against their approved baseline =="
for f in "${DIVERGENT_FILES[@]}"; do
  www_file="$WWW/$f"
  pub_file="$PUB/$f"
  # Baseline filenames flatten the path's slashes so js/app.js and index.html can share
  # one flat directory without collision (tr maps each '/' to a single '_' — a 2-char
  # replacement set here would silently truncate to its first character, not double up).
  baseline_file="$BASELINE_DIR/$(echo "$f" | tr '/' '_').diff"

  if [ ! -f "$www_file" ] || [ ! -f "$pub_file" ]; then
    echo "MISSING: $f (present in one copy but not the other)"
    fail=1
    continue
  fi

  # diff exits 1 when files differ, which set -e would otherwise treat as a script error —
  # `|| true` here is deliberate, not a mistake: a non-empty diff is the expected, normal
  # case for every file in this list, not a failure by itself.
  live_diff="$(diff "$www_file" "$pub_file" || true)"

  if [ "$MODE" = "update" ]; then
    printf '%s\n' "$live_diff" > "$baseline_file"
    echo "BASELINE UPDATED: $f ($(printf '%s\n' "$live_diff" | grep -c '^[<>]' || true) changed lines recorded)"
    continue
  fi

  if [ ! -f "$baseline_file" ]; then
    echo "NO BASELINE: $f has never been approved. Run with --update-baseline once you've"
    echo "  confirmed today's diff is entirely the intended Sapere/Ricerca divergence."
    fail=1
    continue
  fi

  baseline_diff="$(cat "$baseline_file")"
  if [ "$live_diff" != "$baseline_diff" ]; then
    echo "UNEXPLAINED CHANGE: $f's divergence from android no longer matches the approved baseline."
    echo "  --- what changed in the diff itself (baseline vs. now) ---"
    diff <(printf '%s\n' "$baseline_diff") <(printf '%s\n' "$live_diff") | sed 's/^/  /'
    echo "  If this is a genuine edit you mirrored correctly, or an intentional new"
    echo "  Sapere/Ricerca change, re-run with --update-baseline to approve it."
    fail=1
  fi
done

echo ""
if [ "$fail" -eq 0 ]; then
  if [ "$MODE" = "update" ]; then
    echo "Baselines updated for all divergent files."
  else
    echo "OK — no unexpected drift between www/ and the android copy."
  fi
else
  echo "FAILED — see above."
fi
exit $fail
