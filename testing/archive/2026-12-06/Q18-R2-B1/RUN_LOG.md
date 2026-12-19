# Q40 round-2 lane RB1 run log: Coach money and families (6 Dec 2026)

Session: `Claude QA | Q40 | Coach money and families (R2)` (brief issued as Q35; index renamed Q40 by Q18; defect prefix QA-DEF-35xx kept). Reports to Q18 only.

## Branch record
- Branch `qa/q18-r2-b1`, parent `ccr-864109a0-wy4gpp` (Q18 integration), starting SHA `b1ff547f`, destination: merge into the parent by Q18. No PR opened.
- Target product commit `df501d016bc8cc68154e77939e5735f4c1d037e6`; branch differs from it only in `testing/**` and `e2e/qa-hosted/**` (`git diff --name-only`), so local vitest and fixture e2e exercise that commit's product code.
- Preview READY `dpl_EWbeB35HCjg37HooM7o2tdiR3T8n` https://parent-plus-varcel-nfm3tdm5d-appsworld2027.vercel.app ; backend parentplus-dev (fictional data only). Production not touched.

## Method
- Hosted UI: one long-lived Playwright driver (`scripts/driver.mjs`) holding headless Chrome contexts; job modules in `scripts/done/` (j*, k*), outputs in `logs/*.out.json`. Passwords generated in-process (crypto.randomBytes), never written or printed; when the driver stopped (account usage limit, 15:50-17:30 UTC) the first coach account became unreachable and a second one was made.
- Browserless: `vitest/unit.json` (24 files, 251/251 pass), `vitest/component.json` (5 files, 66/66 pass).
- Fixture e2e (Expo web dev server, fixture transport, same product code): 11 spec files incl. locked `e2e/acceptance/coach-needs-you-fees-overdue.spec.ts` (run only), 73/73 passed, list in `e2e/list.txt`; their end screenshots copied as `screenshots/<test_id>--fixture.png`. Rows passed this way say "Local fixture e2e" in `environment`.
- Test data aging by SQL (stated reason: the app can only invoice the current and next two months, due on the 10th, so no overdue invoice can exist on 6 Dec): 3 fee_invoices rows inserted with billing month 2026-11, due 2026-11-10, ₹1,500 (Kiara Test and Ria Test in QA-q40r2-Academy; Ria Test in QA-q40r2c-Academy). An UPDATE of due_on was refused by the immutability trigger (good).
- DB reads (execute_sql, read-only except the 3 inserts above) used to verify counts.

## Timeline (UTC)
- 15:13 clone/branch; vitest started. 15:15 first coach sign-up (`qa-q35-r2-coach`, storage state did not keep the session, abandoned). 15:20 driver; coach `qa-q35-r2b-coach` + academy QA-q40r2-Academy, quick start (4 children).
- 15:22-15:47 roster validation (27 student cases, 14 batch cases), fee plan (15 cases), monthly invoices (double confirm), SQL aging, Needs you, overdue invoice, reminder (no phone), payment validation (13 cases), payment double confirm, receipt view/hide/share, void refused, reversal, dispute, void; student edit, leave one batch (5 cases), pause (6 cases). First push 15:28 (8e98fc69).
- 15:50-17:30 stopped (account usage limit). 17:37 push 77896183.
- 17:38-17:56 second coach `qa-q35-r2c-coach` (QA-q40r2c-Academy): batches/students, archive/restore student and batch, archived-batch edit, offline save + retry, read failures (Fees, roster, Needs you), parent `qa-q35-r2c-parent` sign-up, child, wrong and right code, coach approve, parent sees connection, reminder with phone (WhatsApp link), 1280x800 shots, roster scan (invalid files, real scan, import). Push 7ca7ae49.
- 17:58-18:10 results, defects, remarks, `npm run check`.

## Results (302 rows) - `results.csv`, also written to the pack tester columns
PASS 189 · FAIL 23 · BLOCKED 1 · NOT APPLICABLE 2 · NOT RUN 87. By priority: P0 PASS 50, FAIL 3, NA 1, NOT RUN 11; P1 PASS 139, FAIL 20, BLOCKED 1, NA 1, NOT RUN 70; P2 NOT RUN 6 ("round 2 budget").
NOT RUN reasons: two-device/two-tab conflicts, session expiry, time-zone/midnight simulation, other roles (assistant/parent by URL), large data sets, pre-release data, families fixture specs, WhatsApp-link leg for invalid phones, pause effects before 10 Dec, all P2 rows: "round 2 budget"; one ORACLE-MISSING (core-fees-X-005); one reviewer-process row.

## Screens reviewed (REMARKS.csv, 6 categories each, 90 lines)
Students list; Add a student; Batches; Create a batch; Fees; Fee plan; Create monthly invoices; Invoice detail; Receipt; Today · Needs you; Student detail · Pause; Student detail · Leave a batch; Archived students and restore; Roster scan and review; Families and family detail. Parent home/connect visited for the families leg.

## Timings, console and network
- Sign-up to workspace about 9 s; tab switches about 2.5 s; payment confirm about 7 s (no progress text after the first second); monthly create of 21 invoices under 8 s; roster scan of a small PNG about 15 s.
- Network failures outside injected ones: rpc set_fee_plan 400 for impossible/far dates (QA-DEF-3503); preview_parent_link 400 (wrong invitation code, expected); scan-roster 422 (blank image, expected). Console errors otherwise come from deliberate offline/abort injection.

## Defects
New: QA-DEF-3501..3510 (no S1/S2). Re-checked: 2002 reproduces, 2003 fixed for receipts/reversals (void still raw → 3506), 2007 partly fixed, 2001 open. See DEFECTS.md.

## Leftover fictional data (parentplus-dev; kept per founder decision 6 Dec)
- Auth users: `qa-q35-r2-coach@example.test` (no workspace), `qa-q35-r2b-coach@example.test`, `qa-q35-r2c-coach@example.test`, `qa-q35-r2c-parent@example.test`.
- Academy QA-q40r2-Academy (3f6da649-7a71-4e77-823c-7688354e2e00): batches Q40 Clay (₹1,500), Q40 Fee zero, Q40 Fee decimal, आरव शर्मा, `<script>alert(1)</script>`, 100×"b"; 21 students (Ria/Aarav/Kiara/Tara Test, Q40 Age/Mail/Phone variants, "a", 2×100×"a", आरव शर्मा, Zoë O'Neil-D’Souza, `<script>`); class Q40 Clay today 21:30; UPI q40test@okfictional; 21 Jan invoices + 2 SQL Nov invoices (Kiara: payment ₹500 reversed, dispute open, voided; Ria overdue); Ria pause 10-20 Dec; Ria leaves Q40 Fee decimal after 2026-12-31.
- Academy QA-q40r2c-Academy: batches Q40 Pots, Q40 Arch (archived); students Ria Test, Tara Test (archived then restored), Aarav Test, Q40 Offline Kid, Meera, Ria, आरव; SQL Nov invoice for Ria (d817d5ca); approved parent link Ria Test ↔ family QA-q40r2c-Family (parent Asha Test, child Ria Test).

## npm run check
Passed (exit 0, `logs/npm-check.log`): typecheck; vitest 303 files, 3,039 passed + 2 expected fail; component 119 files, 838 passed; check:docs 0 problems; check:v4-register OK.

Used skills: session-handover (start). verification-before-completion applied (every status from runs read in this session). Not used: writing-plans/TDD (QA only, no product code).
