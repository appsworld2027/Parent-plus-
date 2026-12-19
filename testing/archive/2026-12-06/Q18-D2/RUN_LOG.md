# Q29 Lane D2 run log (6 Dec 2026): parity, responsive, performance, compatibility

- Session: `Claude QA | Q29 | Parity, responsive, performance`, helper of Q18. Reports to Q18 only.
- Branch: `qa/q18-lane-d2`; immediate parent `ccr-864109a0-wy4gpp`; starting SHA `902c58efa346b1d2f351b92d1a0999a07bc9c710`; purpose: lane D2 (247 Performance, Compatibility, Responsive, Visual rows) + V4 screen parity, 4-size responsive sweep, performance; destination `ccr-864109a0-wy4gpp` (Q18 merges).
- Target: `605aba0f8dd605a63aef99edbc566c8ca751b9f1`, preview `dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa` https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app, backend parentplus-dev. Production not touched.
- Browser: Playwright (repo node_modules) driving `/usr/bin/google-chrome --no-sandbox`, headless. Only Chromium exists in /opt/pw-browsers (chromium-1243, headless shell): no WebKit/Firefox.
- Scripts (ad hoc, in `scripts/`; password read from env `QA_PW`, never committed): `proto.mjs` (V4 captures through the prototype's data-cov hook, id chips hidden), `sweep.mjs <WxH> [parity]` (sign-in, every Coach tab, menu destination and Today section; per screen: ms from action to no "Loading/Checking" text, request count, page overflow, controls outside the viewport, screenshot), `combine.py` (side-by-side images), `parent.mjs` (parent sign-up, QA-DEF-502 at 1280x800), `offline.mjs` (network drop during attendance save), `bundle.mjs` (bundle size, cache headers, cold/warm timing), `gen_results.py` (results.csv + in-place pack rows).
- Reused from lane Q22 (`testing/archive/2026-12-06/Q18-D/`, same commit; copied into this folder where named): Parent parity pairs (6), Coach attendance app capture, parent sign-in captures (saved here as Q29-PARENT-signin--*.png), throttled-network numbers, 320/1440/landscape/200% overflow results, parent per-tab timings.
- Decision (one line): rows that need a 500-student / 12-month data set stay NOT RUN (no seeding route; UI creation out of budget); feature rows whose own dialog was not opened stay NOT RUN even when the host screen passes.

## Screens reviewed
Coach (34 V4 views, 33 with an app screen): Today, Schedule, Post, Students, Fees, Menu, Sign in, Sign up, Forgot password, Settings, Reports, My Teaching Path, Trials, Staff, Families, All coach journeys, Child cards, My Class Page, Waitlist, My Week, Packs, Quick start, Messages, Updates, Batches, Profile, Listing, Support, Activity history, Speak feedback, I cannot teach today, Follow-ups, Class attendance, (Children's stories: prototype only); plus Workshops (app only). Parent: Home, Week, Together, Explore, child view, Log moment, sign-in, sign-up, family setup, Add child. Table: PARITY.md.

## Responsive (overflow px / controls outside viewport), Coach, 34 screens x 4 sizes
360x640, 390x844, 768x1024, 1280x800: page overflow 0 and 0 controls outside the viewport on every screen; the only off-screen controls are the Schedule/attendance day strip chips (a horizontal scroller by design). Data: data/sweep-resp-<size>.json, screenshots Q29-RESP-<screen>--<size>.png. Parent: overflow 0 at 8 sizes (Q22); **QA-DEF-502 reproduces** at 1280x800 (Save child y=847, not scrollable).

## Performance
App shell (bundle.mjs, normal network): cold TTFB 112 ms, DCL 407 ms, load 416 ms, 4 requests; warm reload TTFB 40 ms, DCL 187 ms, every asset revalidated (no cache hit, QA-DEF-2903). JS: one file, 484 KB br / 1,773,892 B decoded (**QA-DEF-1101 reproduces**); font BricolageGrotesque TTF 255 KB br / 408 KB. Throttled (Q22, same commit): 400 kbps/400 ms usable 16.8 s (DCL 10.9 s); Fast 3G usable 6.4-6.7 s (DCL 4.1-4.3 s).

Per screen at 390x844 (ms action → settled / requests; 4-size range in data/sweep-resp-*.json): sign-in 1022/3, sign-up 555/3, forgot 1487/3, sign-in → Today 2974/56 (range 1.7-8.5 s over 7 runs), Schedule 918/7, Post 369/5, Students 597/11, Fees ~400/7 (the 15.4 s in the JSON is a detector artefact: a static role=progressbar fee bar), Menu 368/0, Families 355/3, Workshops 651/2, Journeys 347/0, Path 578/11, Cards 566/11, Class page 342/2, Waitlist 343/0, My week 337/4, Packs ~400/7 (same artefact), Quick start 1050/53, Reports 553/2, Messages 343/3, Updates 343/5, Trials 339/2, Batches 525/11, Profile 355/1, Listing 343/1, Staff 914/5 (one run 8-13 s), Support 351/2, Settings 353/1, Activity 337/0, Speak 359/5, Unwell 577/5, Follow-ups 303/0, Attendance 1169/14.
Repeated navigation (26 returns to Today per run, 5 runs): 51-53 requests every time, 0.9-5.9 s to settle, one 15.1 s (**QA-DEF-2904**); request count stable (no growth, no storm beyond the per-visit refetch), leaving early aborts the in-flight requests (net::ERR_ABORTED, no error to the user). Parent: sign-in → first screen 1355 ms / 3 requests; Home 1.3 s / 14-17 requests; tab switches 0.35-0.40 s / 0 requests (Q22).

## Network drop mid-action (offline.mjs, real backend)
Class attendance: Mark all present → setOffline → Save: "Not saved. You are offline. Your marks are kept as an unsent draft." plus offline banner, 0 writes sent; back online → Save: one `rpc/save_class_attendance_checked`, "Attendance saved … Present: 3"; double tap afterwards sent 0 extra writes. No loss, no duplicate. Evidence screenshots/Q29-OFFLINE-01--*.png, data/offline.json. (Q22: Add follow-up offline refused with banner, input kept; wording 2204.)

## Compatibility
Chromium only. All 55 "Chrome, Safari/WebKit, Firefox, real Android/iPhone" rows BLOCKED per their expected result. Real-phone rows NOT RUN.

## Console / network failures
No console errors and no HTTP >= 400 in the sweeps. net::ERR_ABORTED on Today loaders when navigating away (benign). Once: "Holidays could not be loaded" on Settings and "Loading" over 15 s on Quick start/Staff during a run with one ERR_HTTP2_PROTOCOL_ERROR (sandbox proxy suspected); recovered on retry.

## Checks
- `e2e/qa-hosted/q29-performance.spec.ts` on the preview: 3 passed (2 expected-fail pins fail for the stated reason: decoded 1,773,892 > 1,000,000; bundle cache-control max-age=0). data/q29-spec-results.json.
- vitest (7 suites for browserless perf rows): 86 passed, 0 failed, data/vitest-perf-rows.json.
- `npm run check` (this branch, after all changes): exit 0; typecheck, unit and component vitest passed, check:docs 530 files 0 problems, check:v4-register OK.

## Permission notes
The fictional coach password was in early ad hoc scripts in commit 8fd5a3c1; it was rotated through Supabase auth right after (old value no longer works) and scripts now read `QA_PW` from the environment.

## Leftover fictional data (parentplus-dev)
- Coach `qa-q29-r1-coach@example.test`: academy "Q29 Test Academy", class "Q29 Chess Basics" 6 Dec 17:00, students Ria Test, Aarav Test, Tara Test, attendance saved (3 present).
- Parent `qa-q29-r1-parent@example.test`: parent "Q29 Parent Test", family "Q29 Test Family", child Ria Test not saved at 1280x800 (QA-DEF-502); at 390x844 the sign-in went to the existing screen without a child save.
- App offers no delete for these; cleanup needs the write workflow with the dev service key.
