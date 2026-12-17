#!/usr/bin/env bash
# G+5 integration evidence runner (docs/product/coach-v4plus/G5-INTEGRATION-PLAN.md). Run on the INTEGRATED parent checkout.
# Prints PASS / FAIL / NOT RUN per item with a reason; exit 0 only when no item is FAIL (NOT RUN does not hide: it is listed).
# Never changes hosted state, never uses secrets. Optional inputs (environment):
#   G5_SKIP_SLOW=1          skip the full check and both Playwright runs (they print NOT RUN)
#   G5_PREVIEW_URL=<url>    Vercel preview of the integrated commit; fetched once (HTTP 200 = PASS)
#   G5_CONFIRM_<ID>="..."   a founder or QA confirmation with its evidence text, for a human-only item
#                           (IDs: HOSTED, HINDI, PUSH, PHOTO, DEBT21, FOUNDER_ROWS_RUN)
set -u
cd "$(git rev-parse --show-toplevel)" || exit 2
LOGDIR="${G5_LOGDIR:-$(mktemp -d)}"; mkdir -p "$LOGDIR"
RESULTS=()
record() { RESULTS+=("$1|$2|$3"); printf '%-9s %-4s %s\n' "$2" "$1" "$3"; }
run() { # id, label, command...
  local id="$1" label="$2"; shift 2
  if "$@" >"$LOGDIR/$id.log" 2>&1; then record "$id" PASS "$label (log: $LOGDIR/$id.log)"; else record "$id" FAIL "$label (exit $?, log: $LOGDIR/$id.log)"; fi
}
notrun() { record "$1" "NOT RUN" "$2"; }
confirm() { # id, env suffix, label, reason when absent
  local v; v="$(printenv "G5_CONFIRM_$2" 2>/dev/null || true)"
  if [ -n "$v" ]; then record "$1" PASS "$3 (confirmed: $v)"; else notrun "$1" "$3: $4"; fi
}

echo "G+5 evidence on $(git rev-parse --abbrev-ref HEAD) @ $(git rev-parse --short HEAD) ($(date -u +%Y-%m-%dT%H:%MZ))"
[ -d node_modules ] || { echo "node_modules missing: run npm ci first" >&2; exit 2; }

# E1 integrated parent: the full gate
if [ "${G5_SKIP_SLOW:-0}" = 1 ]; then notrun E1 "full npm run check: skipped (G5_SKIP_SLOW=1)"; else run E1 "full npm run check" npm run check; fi
# E2 / E3 Playwright, flag off then on
if [ "${G5_SKIP_SLOW:-0}" = 1 ]; then notrun E2 "full Playwright flag off: skipped"; notrun E3 "full Playwright flag on: skipped"
else
  run E2 "full Playwright, personalisedSpace OFF (V4 unchanged)" npx playwright test --trace off
  if [ -f testing/v4plus/e2e/playwright.config.ts ]; then run E3 "full Playwright, personalisedSpace ON (V4+ specs)" npx playwright test -c testing/v4plus/e2e/playwright.config.ts --trace off
  else notrun E3 "testing/v4plus/e2e/playwright.config.ts not on this commit"; fi
fi
# E4 preview
if [ -n "${G5_PREVIEW_URL:-}" ]; then
  code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 30 "$G5_PREVIEW_URL" 2>"$LOGDIR/E4.log" || true)"
  if [ "$code" = 200 ]; then record E4 PASS "preview $G5_PREVIEW_URL answers 200 (fictional data and sha match still need a human read)"; else record E4 FAIL "preview $G5_PREVIEW_URL answered '${code:-none}'"; fi
else notrun E4 "no G5_PREVIEW_URL (preview of the integrated commit, see ensure-vercel-preview.sh)"; fi
# E5 founder rows exist (running them is E6)
rows="$(grep -c 'V4+' docs/product/FOUNDER_TEST_SCRIPT.md 2>/dev/null || echo 0)"
if [ "$rows" -ge 1 ]; then record E5 PASS "FOUNDER_TEST_SCRIPT.md has $rows V4+ row lines"; else record E5 FAIL "no V4+ rows in docs/product/FOUNDER_TEST_SCRIPT.md"; fi
confirm E6 FOUNDER_ROWS_RUN "founder rows run on the preview" "founder has not recorded a run"
# E7 hosted state (read-only check by a human or QA lane with hosted access)
confirm E7 HOSTED "hosted state of parentplus-dev read back (migrations list, summary function 202612151970)" "needs hosted read access; this script makes no hosted call"
# Notice checks, then launch items
run N1 "draft notice, non-blocking (sport packs fully usable)" npx vitest run tests/v4plus/g5-draft-notice.test.ts
run N2 "draft notice drawn on plan studio, Today and share (component)" npx vitest run -c vitest.component.config.mts tests/component/v4plus-g5-notice.test.tsx
# Founder reminder before launch (NOT a build or launch gate): a qualified-coach review of the three sport packs is tracked in
# docs/product/TECH_DEBT.md, section "Founder reminders before launch". Printed, never FAIL.
if [ -n "${G5_CONFIRM_COACH_REVIEW:-}" ]; then record R1 PASS "founder reminder: qualified-coach review (confirmed: $G5_CONFIRM_COACH_REVIEW)"; else notrun R1 "founder reminder before launch: qualified-coach review of gymnastics, skating, martial arts (see docs/product/TECH_DEBT.md); the draft notice stays visible until then"; fi
confirm B1 HINDI "native Hindi review (1.09: 10 keys, 2 headline pairs)" "founder or native speaker has not signed"
confirm B2 PUSH "15.07 real browser push" "needs a real browser and a real subscription"
confirm B3 PHOTO "16.06 phone photo upload" "needs a real phone"
confirm B4 DEBT21 "DEBT-21 reminders (S-01 T25/T26, S-45 T7/T23)" "launch-only tests not yet run"

echo; echo "== Summary =="; p=0; f=0; n=0
for r in "${RESULTS[@]}"; do case "${r#*|}" in PASS\|*) p=$((p+1));; FAIL\|*) f=$((f+1));; *) n=$((n+1));; esac; done
echo "PASS $p · FAIL $f · NOT RUN $n"
[ "$f" -eq 0 ]
