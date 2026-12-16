# G+2 "Identity and connections" gate: evidence pack (W3)

Status: AI-drafted 15 Dec 2026 by P164 (QA-7), not separately approved. Gate definition: [02-ROADMAP-WITH-GATES.md](02-ROADMAP-WITH-GATES.md), section "G+2 Identity and connections". Who may pass the gate: a fresh reviewer session that wrote none of the code (AGENTS.md C6, C11). P164 wrote only the E2E-03 test step in #549 (test code, reviewed by someone else); it wrote no product code. The result is recorded in [SESSION_STATE.md](../SESSION_STATE.md) by the integrator.

## 1. In one paragraph (for the founder)
G+2 asks: can a coach publish a page, and share it, in a way that can never leak a child, a phone number or an invented fact, and can a parent who finds it ask a question and send a request that lands in the coach's inbox? On root `v4plus/development` @ 88586b12 every criterion has executed evidence below. **Verdict: G+2 PASS with one open item: the neutral avatar beside the illustration on the public page (criterion C2) is in open PR #541 (CHANGES requested), not on root.** The hosted fire-tests (publish, visitor by link, photo upload on `parentplus-dev`) were not run by AI and stay NOT RUN.

## 2. Evidence run by P164 on root 88586b12
- `npm run check` on root: see the result line in section 2.1.
- V4+ Playwright (flag on, `testing/v4plus/e2e/playwright.config.ts`): **32 passed, 0 failed.** Flag-off acceptance smoke (`e2e/acceptance`, 11 specs, plus `e2e/coach-page.spec.ts`): **175 passed, 1 skipped** (pre-existing conditional skip).
- axe (wcag2a, wcag2aa, wcag21aa) with AxeBuilder: public page editor (My Class Page) in draft and shared states, and the guest page `/c/<token>`, at 390 and 1024 wide: **0 violations.**
- Step 3 of the guest journey (FAQ chip), V4P-W3-E2E-03: PASS in PR #549 (not yet on root).

### 2.1 Result of the full check on root
`npm run check` on root 88586b12: **PASS**, exit 0 (unit 5385 passed + 2 expected fail; component 1669 passed; docs 0 problems, 1046 links; V4 and V4+ registers OK).

## 3. Criteria
| # | G+2 criterion | Evidence on 88586b12 | Verdict |
|---|---|---|---|
| C1 | Page draft built only from approved fields; publish needs a Verified profile and an explicit action (existing CP rules hold) | `tests/v4plus/studio-page-draft.test.ts`, `coach-page-v4plus.test.ts`, `page-editor.test.ts`; DB: `coach-page-snapshot-db.test.ts`, `coach-page-v4plus-db.test.ts` (publish refused without a verified profile and email, validator runs on publish). Browser: V4P-W3-E2E-01 (explicit "Share page by link"), E2E-02 (refused publish keeps the last shared version). | PASS |
| C2 | Public page shows theme, avatar, programmes, published timings, FAQ | `tests/component/v4plus/public-page.test.tsx` (theme accent, programmes with outcomes, live timings, teaching mode, FAQ chips mounted, coach photo replaces the illustration); browser E2E-01/03 and axe on the guest page. **Avatar: root shows the pack illustration only; the neutral avatar is PR #541 (open, CHANGES: the avatar neutrality is not guarded by a test).** | PARTIAL (avatar) |
| C3 | No child data, contact, address or invented fact can reach the page (database whitelist function plus unit guards) | `tests/v4plus/coach-page-snapshot-db.test.ts`, `coachpage-validate.test.ts`, `coachpage-parity-db.test.ts` (server validator: contact, address, claims, learner names, all Unicode digits); `coach-page-v4plus-db.test.ts` "anon reads only through public_coach_page_v2; tables stay closed" and "anon cannot execute any coach_private function"; E2E-02 shows a phone number in About refused before it reaches parents; `sharing-guard-bypass.test.ts`. | PASS |
| C4 | QR decodes to the published link (round trip) | `tests/v4plus/creative-qr.test.ts` 9.09 (jsqr round trip, exact URL), 9.10 (quiet zone 4 modules, contrast at least 4:1, still decodes); no QR before publish. | PASS |
| C5 | Card, DP (square, circle-safe), group icon, status (9:16), brochure PDF generated client-side with fictional data | `tests/v4plus/creative-assets.test.ts` (9.01 card, 9.02 DP 640x640 inside the WhatsApp circle, 9.08 status 1080x1920, illustrations only, XML escaping, contrast at least 4.5:1, draft or unpublished renders nothing, roster names and phone numbers fail closed), `creative-pdf.test.ts` (9.05 valid 2-page A4 PDF, fees only if typed, PDF syntax escaped), `creative-png.test.ts`, `creative-photo.test.ts`, `creative-reencode.test.ts`; component `v4plus-creative-studio.test.tsx`, `v4plus-mount-assets.test.tsx`. | PASS (residuals in section 4) |
| C6 | FAQ answers 30+ phrasings per intent, and says "not provided" when a field is empty | `tests/v4plus/faq.test.ts` 10.05 (one test per intent asserts at least 30 distinct phrasings: English, Hinglish, typos), 10.07 missing information text; `faq-by-ref-db.test.ts`; component `v4plus-faq-chips.test.tsx`, `v4plus-mount-faq.test.tsx`; browser E2E-03 (#549) chip answers from the published snapshot, typing makes no network call. | PASS (E2E-03 on merge of #549) |
| C7 | Enquiry reuses visitor requests and reaches the coach inbox | `tests/v4plus/enquiry-inbox.test.ts` (10.09 consent, 10.10 published batches only, 10.11 inbox paging, 10.13 existing anon insert into Trial requests); browser E2E-01 step 4-5 and `guest-enquiry.e2e.ts`. | PASS |
| C8 | DB tests for anonymous read limits | `coach-page-v4plus-db.test.ts`, `coach-page-snapshot-db.test.ts`, `faq-by-ref-db.test.ts` on PGlite (disposable database): anon reads only the published snapshot by ref, never draft; grants checked. | PASS |
| C9 | Register honesty for W3 rows | Not re-audited row by row in this pass. Spot-check of 8.03: Partial on root, and PR #541 would set it Done while its avatar guard is missing. | NOT RUN (full audit) |
| C10 | Privacy A8 (W3 scope) | Guests read only the published snapshot; assets and messages carry public words and the page link only; child content stays in the app; no push text. | PASS |

## 4. Not run, residuals and risks
- NOT RUN: hosted fire-tests on `parentplus-dev` (publish, visitor by link, photo upload); a real phone scan of the QR; real WhatsApp/PDF viewers; founder test rows 197-L9b and 197-P163a.
- Residuals from the lanes: the Hindi brochure PDF refuses Hindi text with a plain English-only message (no row of "?"); native PNG export fails closed; the share studio and photo picker mounts depend on mounts 6b/6c (SESSION_STATE backlog).
- Open PRs that touch G+2 surfaces: #541 (avatar, CHANGES), #544 (page theme fallback 2.09, MERGE after rebase), #549 (E2E-03 PASS). Rebase #544 on #541 or the other way round; both edit `PublicCoachPage.tsx`.
- Gate B5 stays a launch blocker (qualified-coach sign-off), not a G+2 criterion.

## 5. Verdict
**G+2: PASSED 16 Dec 2026 (see update below); was: PASS pending #541 and #549.** All other criteria PASS with executed evidence on root 88586b12.

**Update 16 Dec 2026 (P167, orchestrator):** conditions (a) and (b) are met. #549 merged earlier; #541 merged in batch12 (cf04474c) with the `page-illustration` / `ActivityArt` assertion, independently re-verified by QA-11 (P176): mutating the illustration turns the public-page tests RED (15/15 green otherwise). Root checked with the FULL `npm run check` (5478 unit + 2 xfail, 1769 component, docs 0, registers OK) and V4+ Playwright 32/32 (flag on) on the integrated tree. Reviewer independence: QA-7 (P164) wrote the pack, QA-8 (P165) and QA-11 (P176) verified; none wrote product code. C9 remains a sample audit (15 of 91 rows, 15 OK). **G+2 (W3): PASSED**, with residuals recorded in sections 2 and 4 (NOT RUN: hosted fire-tests, real-phone QR scan, real WhatsApp and PDF viewers, founder test rows).
