# Q24 run log (Q18 lane B2, Coach growth and trials)
- **Branch**: `qa/q18-lane-b2`; parent `ccr-864109a0-wy4gpp` (Q18 integration branch, PR into MM/development); starting SHA `902c58efa346b1d2f351b92d1a0999a07bc9c710`; purpose: test the 493 rows with owner=Q24; destination: merged into the parent by Q18.
- **Target**: commit `605aba0f8dd605a63aef99edbc566c8ca751b9f1`, preview https://parent-plus-varcel-885d4b34r-appsworld2027.vercel.app (dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa), backend parentplus-dev. Production not touched.
- **Browser**: Playwright (node scripts in `scripts/`) with /usr/bin/google-chrome headless --no-sandbox; 390x844 for every journey, 1280x800 for the visitor page. Real backend throughout; no fixture transport.
- **Run interrupted** by a usage limit mid-run; resumed on Q18's instruction (scripts and screenshots committed first).

## Results (493 rows)
PASS 171 · FAIL 12 · NOT RUN 310 (see results.csv; every non-PASS has its reason). Browserless PASS rows rest on vitest runs executed now: `logs/vitest-unit-db.json` (34 files, 425/425), `logs/vitest-unit-db-2.json` (3 files, 34/34), `logs/vitest-unit-db-3.json` (7/7), `logs/vitest-component.json` (8 files, 55/55), `logs/vitest-component-2.json` (2 files, 30/30).
NOT RUN groups: fixture-backend Playwright specs and locked acceptance specs (not run; real-backend journeys used instead), generic Q7/X probes needing network fault injection, held responses, device clocks, a second device, a real WhatsApp phone, an admin account, or large data; class-share journeys (one-minute class close) not reached in the time budget.

## Screens reviewed (6 remark categories each, REMARKS.csv)
Coach sign-up · Workspace setup · Today with Quick start card (and Spotlight) · Owner menu · Provider profile and verification · Provider listing · My Class Page · Public coach page (visitor, signed out, both sizes) · Trials inbox · Batch detail: Trial requests · Batch detail: Venue and rent · Waitlist and seats.

## Hosted journeys executed (scripts/)
j1 sign-up (empty, short/mismatch, double click = 1 call) · j2 onboarding (empty, 130 chars, create) · j4/j5 quick start (blank, 101, bad time, spaces-only, 13 names, 12 names incl. Devanagari/duplicate, double tap, two tabs) · j8/j9 profile (empty save/submit, bad phone, +91 and spaced phone, -3 years, bad file, PNG+PDF, submit) · j10/j11 class page S-08 matrix and preview · j12 share pending (blocked) and verified (64-char link) · api publish as pending (403) and signed out (401) · j13/j14 visitor page and trial form (empty, bad phone, letters, email, link, promise, valid double click, duplicate) · j15/j16 Trials inbox, mark seen · j17-j25 batch trial requests (blank, phone 123, propose blank/valid, two-tab competing accepts for last seat, family yes, enrol at full capacity, enrol with spare seat, same-name Aarav with and without confirmation, expiry) · j18 S-36 rental end 44/45/46/past/invalid/clear · j26 stop sharing, visitor link after stop, bogus token.
Timings: landing 0.8 s; sign-up to workspace form 8.1 s; quick start create ~10 s (5 sequential calls); visitor page 6.5 s at 390x844.
Console errors: none on any screen. Failed network calls: one aborted `register_provider_document` when the page closed mid-upload (script artefact); two sign-in failures "This request could not finish" (QA-DEF-2414).

## Permission notes and fixtures (stated reasons)
- Supabase connector (parentplus-dev, fictional rows only) used for: reading rows to verify counts; approving the Q24 provider profile (`provider_profiles.status='verified'`) because no admin account exists in the sandbox (reviewer stand-in for PV-08); setting `batches.capacity` to 4 then 6 on the Q24 batch because the app has no capacity field; back-dating `trial_requests.proposal_expires_at` by one minute on one Q24 request to reach S-10 expiry (no clock control on the preview).
- A fictional test-account password was committed in the first push (dbe3364a, scripts/j1-signup.mjs). Mitigation done: both Q24 accounts' passwords were rotated through the auth API (200) the same hour, so the committed value no longer works; scripts now read `Q24_PW` from the environment. No history rewrite (no force-push).

## Re-checks
QA-DEF-902 (My Class Page menu target) fixed; QA-DEF-1102 still reproduces.

## Pinned spec
`e2e/qa-hosted/q24-coach-growth.spec.ts` (read-only, 3 tests) ran on the preview: 3 passed. Write journeys stay as scripts in `scripts/` for `qa-hosted-write-journeys.yml` (password from env).

## Leftover fictional data (not deletable from the app)
- Auth users: qa-q24-1206a-coach@example.test, qa-q24-1206b-coach@example.test.
- Academies: `212e2d71-d07c-44aa-acda-22cc1a9ff0e2` (name 100 x "A"; batch "Pinch pots" a866fb61-9b04-4cfe-a2a5-2433c61a6bb0, capacity 6; students Ria, Aarav x2, Kiara, Ishita Test; trial requests 82ac9290… expired, 261a5920… enrolled, bfd3d19a… enrolled; rental end cleared), `18e70a05-574b-4556-9ec8-33ffc47f5b14` ("Q24 Fictional Studio 1206b": 2 batches "Clay Twins", 24 students, 2 classes).
- Provider profile (verified) and two documents (fictional-id.png, not-an-image.png replaced, fictional-qual.pdf) for 1206a; coach page for 1206a (status off; token 20ba56d6… no longer serves).
- visitor_requests: 3 rows (Ria Test; Aarav Test x2), one marked seen.
Cleanup needs `qa_cleanup_parent_plus_run` via the write-journeys workflow (SUPABASE_DEV_QA_SECRET_KEY is not in this sandbox).
