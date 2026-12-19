# Q32 Coach V5–V8 run log · 6 December 2026

Cloud QA helper for Q30. Branch `qa/q30-coach-v5-v8` from `MM/development` at `b92bfa8fbfdbcd7546d090139a5d98556232e2e6`. The lane covers Coach families, money, growth, progress and release-candidate controls. Parent-only and cross-cutting rows have their own lanes.

## Target and retained evidence

Both the existing preview alias and the Dev REST endpoint returned HTTP 000 after the Cloud proxy rejected CONNECT with 403. The existing hosted archive `qa/reports:testing/archive/2026-12-06/HEADLESS-47607962735-1` matches the exact workflow checkout, but all 10 canonical PASS results are auth/recovery scenarios. None covers this lane. The archive names a mutable branch alias and has no immutable deployment ID. Hosted Coach V5–V8 journeys still require an exact preview and Dev verification.

Q15 real-backend results at `4ad87d4e8995c72cd610d97208bcf52c0425ecf9` (preview `dpl_J4gj5qmikoWb5SJYYZkBmbCdqp2D`) and Q20 results at `605aba0f8dd605a63aef99edbc566c8ca751b9f1` (preview `dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa`) retain their original scope, statuses and evidence. Q24's `Q18-B2` and Q25's `Q18-B3` directories have interim logs and screenshots but no `results.csv` or completed remarks file. Product changes since Q20 affect menu routing, Child Cards, Teaching Path, Packs and Support rules.

## Frozen expectations before local browser execution

- S-05 and S-06. The coach controls Teaching Path approval. Drafts stay hidden from parents. Promise language blocks approval.
- S-07. An unapproved profile can preview My Class Page. Publication stays unavailable.
- S-27. Sparse facts produce the prototype's thin-month copy, with no child comparisons. Changed underlying records reopen an approved card for review.
- S-30. A part payment reduces the balance by the correct amount. Reversal restores the amount and keeps the receipt history.
- S-42. The Camps form presents capacity, camp fee and kit separately. Workshop enrolment, invoice lines, cancellation notice delivery and refunds require Dev read-back and separate evidence.
- S-44. An urgent alert that fails presents “Call them now. In immediate danger, call 112.” It does not claim the alert was sent.
- S-45. Closure requests are confirmed, recorded as received, idempotent and do not trigger deletion. Retention timing remains unspecified. A real backend and approved fictional account are needed for a persistence check.
- Prototype menu reaches dedicated Teaching Path, Child Cards, My Class Page and Packs, terms and camps views. Menu evidence alone cannot prove their write or privacy contracts.

Fallback is the web build at the pinned SHA using headless Chromium and existing in-browser fictional fixture transport. This checks the frontend, not hosted integration. No live signup, notification, payment, cleanup or writes are attempted by this lane unless root confirms the exact immutable preview and Dev authorization.

## Historical screenshot spot-check

Opened five Q15 captures from the original lane branch. The Teaching Path click ends on Students; the old Packs click ends on Fees. The staff screenshot shows a Coach role with an empty Schedule and an Add a class button. Parent Home shows an active child's attendance with no fees surface in that capture; the other screens still need review to establish whole-app coverage. The workshop capture shows the cancelled state; it cannot verify Parent inbox delivery. See the original defect record for the full steps and additional images.

## Exact-tip local fixture execution

Q34 shared its Expo production web export of the pinned source and test service configuration. Q32 used Playwright system Chromium with `--no-sandbox` at 390×844 and 1280×800 against that Cloud-local build. Existing tests ran S-42 T7 and S-44 T11–T13, plus seven exploratory menu probes comparing the clicked destination with the prototype. The isolated Playwright command was `node node_modules/@playwright/test/cli.js test --config test-results/q32.config.ts --grep 'Q32-MENU|S-42 T7|S-44 T1'`; the temporary config and probe were excluded from the lane change.

- Playwright completed 22 assertions in 2.9 min. 18 passed and 4 failed. The four failures are the two incorrect menu destinations at two sizes. The waitlist DOM probe passed its title assertion at both sizes. Expert review marked the full waitlist observation FAIL because the clicked destination is a placeholder without the required controls.
- Eleven grouped fixture observations are recorded as 8 PASS and 3 FAIL, with screenshots for each observation and both sizes. The 49 canonical trace entries remain NOT RUN for the full hosted scenarios. Supplemental screenshot IDs are used only in the lane results, so partial fixture observations cannot overwrite canonical statuses.
- Camps creation passed its local display assertion for capacity 10, ₹2,000 fee and ₹300 kit at both sizes. S-44's emergency wording, failed-alert fallback and successful-alert case reference were shown under the existing fictional RPC fixtures at both sizes. No delivery or persistence claims follow from those checks.
- No Chromium console errors or Playwright request failures were recorded by the fourteen exploratory menu probes. This excludes application-level fixture replies: My Class Page shows a load failure on both sizes and is credited only for reaching the dedicated destination. Menu click-to-capture intervals including screenshot overhead ranged from about 0.9 to 3.9 s on this shared Cloud runner. The timing is diagnostic and does not benchmark the hosted app.
- Fresh hosted Coach onboarding, real family invite/approval, staff assignment, UPI claims/reconciliation, notice delivery, data request persistence, and cleanup validation are NOT RUN in Q32. Fictional fixture pages left no hosted data. Existing Q15/Q20 leftovers were outside Q32 ownership and untouched.

## Validation and integration

`npm run check:docs` completed with 0 problems. Q32 stopped duplicate `npm run check` during TypeScript after the orchestrator identified resource contention across lanes. The lane did not push. Q30 can integrate the dated folder and run the full check once on the combined branch. Stable regressions to pin are the two menu redirects and the missing Waitlist/Reports controls once the build lane supplies them.
