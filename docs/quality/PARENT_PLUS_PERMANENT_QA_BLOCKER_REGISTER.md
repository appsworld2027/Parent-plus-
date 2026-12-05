# Parent Plus permanent QA blocker register

Owner: independent QA role (`qa/ai-qa/README.md`). Created 5 Dec 2026 from the founder-supplied QA consolidation of 1 to 4 Dec 2026.

IDs here are `PQB-nn`. They are not the `QA-nn` ids of the earlier [3 Dec register](../../testing/QA-BLOCKER-REGISTER.md) (15 blockers, baseline run 46961301547), which stays as the historical baseline; this register extends it with the 1 to 4 Dec history and adds regression guards. Update both only through this file from now on for new blockers.

**How to read this.** "Position" is the status recorded at the 4 Dec 2026 checkpoint and has **not been re-verified in this session**. Counts such as 1,837 BLOCKED are a historical checkpoint, not live status, and mostly mean test-infrastructure dependencies, not product defects. A blocker closes only when its regression guard exists and a run on the exact commit shows it holds. Closure approval is the founder's, recorded in the last column.

Priority: P0 stops all trustworthy testing, P1 stops a journey family, P2 degrades coverage.

## A. Environment, access and deployment
| ID | Blocker | Position (4 Dec) | Permanent correction | Regression guard | Pri | Closed by |
|---|---|---|---|---|---|---|
| PQB-01 | No verified Coach, Parent, Staff test credentials | Improved: run-scoped provisioning works | Provision disposable role accounts every run | Provisioning step fails the run if any role cannot sign in | P0 | open |
| PQB-02 | Passwords unavailable to browser tests | Improved | Ephemeral credentials; never written to reports | Report scanner fails on credential-shaped strings | P0 | open |
| PQB-03 | Supplied URL resolved to production or older build | Current preview verified | Require immutable deployment URL and exact commit | `qa:ai:target` (NO_PREVIEW, STALE_DEPLOYMENT, PRODUCTION_ONLY) | P0 | guard added 5 Dec; wiring into runs pending |
| PQB-04 | Vercel did not always create a preview for the latest development commit (issue #142) | Open | Fix Git deployment or add deterministic preview-provisioning gate. **Seen again 5 Dec**: MM/development tip 7e95465 has no Vercel status (state pending, zero statuses), so the `qa-lab` PR check on PR #185 failed at its exact-base-commit Vercel step. **Workaround proven 5 Dec**: create the preview through the Vercel MCP `create_deployment` with the Git source for the exact SHA (READY in about 55 s, GitHub status `Vercel` success). Root cause of the missing push-triggered builds still open (still no auto-build after about six more merges on 5 Dec). **Permanent correction added**: `.github/workflows/vercel-preview-ensure.yml` + `scripts/ensure-vercel-preview.sh` create the preview for each pushed commit when Vercel has not within about 80 s (preview only; needs repository secret `VERCEL_TOKEN`; its existence is NOT VERIFIED, the API proxy hides secret names). Live run NOT RUN until merged | Run refuses to start without READY preview for the SHA | P0 | open |
| PQB-05 | Missing `VERCEL_TOKEN` and branch Vercel config | Earlier blocker | Minimum deployment access in protected CI environments | Preflight reports missing capability by name | P1 | open |
| PQB-06 | Hosted-test approval bound to an earlier commit | Corrected in later runs | Bind approval to application SHA and deployment id | Approval record includes both; mismatch fails | P1 | open |
| PQB-07 | Supabase dev access and environment verification | Improved | Keep project-id and backend-identity checks | `qa:ai:target --expect-backend parentplus-dev` | P1 | guard added 5 Dec |
| PQB-08 | Chrome connection read-only, exhausted or absent | Headless Playwright is the repeatable path | No dependence on an attached browser session | Runs use headless Playwright only | P1 | open |

## B. Authentication and test-data preparation (issue #136)
| ID | Blocker | Position | Permanent correction | Regression guard | Pri |
|---|---|---|---|---|---|
| PQB-09 | Coach signup and email verification not exercised | Incomplete | Controlled test mailbox (Mailpit) | Scenario captures the message and opens the link | P1 |
| PQB-10 | Password recovery lifecycle not tested | Incomplete | Test full recovery | S-02 browser leg | P1 |
| PQB-11 | Resend verification (delivery, expiry, retry) | Incomplete | Test all three | S-02 | P1 |
| PQB-12 | Parent invitation and approval one-sided | Incomplete | Both sides of the journey | S-13 | P1 |
| PQB-13 | Parent-child link persistence unverified | Incomplete | Assert the stored relationship | S-13 database leg | P1 |
| PQB-14 | Staff invitation, redemption, assigned-batch access | Incomplete | Verify allowed and forbidden access | S-40 | P1 |
| PQB-15 | Attendance records not created in last write report | Defect evidence | Verify persisted attendance rows | S-17 | P1 |
| PQB-16 | Cross-account isolation lacks independent evidence | Open | Independently evidenced forbidden-access tests | Isolation tests with sanity guard | P0 |
| PQB-17 | Sign-in success treated as proof auth works (12 sign-ins, 0 signup/recovery/resend) | Open | Do not count sign-in as auth coverage | Gate counts journeys, not requests | P1 |

## C. Test-data dependencies
| ID | Blocker | Position | Permanent correction | Regression guard | Pri |
|---|---|---|---|---|---|
| PQB-18 | Prerequisite records missing, tests blocked | Much of the chain provisioned | Fixture dependency manifest: each test declares what it creates and consumes | Manifest check fails undeclared dependencies | P0 |
| PQB-19 | Per-test ad hoc data | Practice | Shared dependency-ordered fixtures, never per-test unrelated data | Same | P1 |

Dependency chain: coach account, academy, batch, student, enrolment, class schedule, attendance, parent family and child, coach-parent connection, fee invoice, synthetic payment and reversal, staff invitation with assigned batch.

## D. Workbook and scenario reconciliation (issue #135)
| ID | Blocker | Position | Permanent correction | Regression guard | Pri |
|---|---|---|---|---|---|
| PQB-20 | Workbooks, master scenarios and builder catalogue disagreed | 80/80 workbooks matched; 2,974 scenarios; 3,210 data records; zero errors (4 Dec) | Every feature has requirement, contract, scenario file, data file, master id, workbook entry, test or manual classification, evidence | Build rejects duplicate ids, missing scenarios, unexplained aliases, mismatches | P1 |
| PQB-21 | 27 source folders outside builder catalogue | Open | Add or classify them | Reconciliation check | P2 |
| PQB-22 | Orphan scenario files under `testing/v4/scenarios` (S-01, S-02, S-33, S-34, S-46 alternates, V1 notes) | Found 5 Dec by `qa:ai:lint`; kept, not deleted | Owner reconciles or merges into the referenced spec | `qa:ai:lint` lists orphans | P2 |

## E. Test-harness defects (fix the test, not the product)
| ID | Finding | Correct treatment | Link |
|---|---|---|---|
| PQB-23 | TILE-03 expected one class, fixture created two | Fix fixture | Issue #124 |
| PQB-24 | Needs-you keyboard expected Feedback, correct is Post update | Fix assertion | PR #137 (review gate pending) |
| PQB-25 | Schedule attendance locator, parent identity assertion | Fix locator and assertion | PR #156 (review gate pending) |
| PQB-26 | VIS-03 time-of-day flake | Freeze clock and timezone | open |
| PQB-27 | Second-student timeouts (3 journeys) | Inspect traces: product, selector or timeout | open |

## F. Genuine UI and accessibility findings (run 47035930276)
| ID | Finding | Action | Pri |
|---|---|---|---|
| PQB-28 | Add second student timeouts (solo, small academy, edge data) | Investigate | P1 |
| PQB-29 | Schedule tab missing expected Class heading | Investigate route and selector | P1 |
| PQB-30 | Coach Fees unnamed progress bar (`aria-progressbar-name`) | Fix accessible name, retest | P1 |
| PQB-31 | Schedule contrast and enlarged-text failure | Separate accessibility investigation | P1 |
| PQB-32 | QA lab used `continue-on-error`, so GitHub showed success with 30 of 36 passing | **Addressed 5 Dec**: `qa-lab.yml` now writes a "REPORT-ONLY, NOT A QUALITY GATE" banner and an error annotation per failed lab step | P0 |

## G. Screenshot and evidence
| ID | Blocker | Position | Permanent correction | Regression guard | Pri |
|---|---|---|---|---|---|
| PQB-33 | Screenshots not captured, exported or linked to scenario ids | 57 screenshots, 14 ids linked; authenticated write report 11 of 2,974 | Every UI scenario captures state, action, result named by id | `qa:ai:gate` UI_PASS_WITHOUT_SCREENSHOT | P0 |
| PQB-34 | Traces overwritten, stale JSON read as fresh | PR #162 merged | Apply to every workflow, not one runner | Gate STALE_RESULT; per-run output dirs | P1 |
| PQB-35 | Four partial areas: password paste/autofill, keyboard focus and dialog trap, screen-reader announcement, landscape | Partial | Complete with evidence | Register rows | P2 |

## H. Coverage gaps
| ID | Blocker | Position | Permanent correction | Pri |
|---|---|---|---|---|
| PQB-36 | Authenticated report: 9 PASS, 2 FAIL, 2 BLOCKED, 2,961 NOT RUN of 2,974 | Incomplete | Execute in dependency order: smoke, P0, P1, P2 | P0 |
| PQB-37 | Coach Plus V3 trace: 54 steps, all NOT RUN; parity gaps P0 7, P1 55, P2 39, P3 1 (static findings, not confirmed runtime failures) | Incomplete | Convert to executed, evidence-backed results; V4 baseline now supersedes V3 for new work | P1 |

## I. Non-functional and J. integrations
| ID | Blocker | Permanent correction | Pri |
|---|---|---|---|
| PQB-38 | 320 px layouts, Parent Home semantics, control names, modal contrast, colour-picker radios | Accessibility scan and manual evidence | P2 |
| PQB-39 | Cross-browser, native/mobile, performance and load, failure recovery | Run on disposable backends only, never hosted dev | P2 |
| PQB-40 | Simulated AI, voice, photo reading, QR, WhatsApp | Test as simulated experiences, not live integrations | P2 |
| PQB-41 | Excluded features (plan/billing, paid placement, sample star reviews, connection map, founder-decision pages) | Keep out of scope without renewed approval | P2 |

## K. Database, security, cleanup
| ID | Blocker | Position | Permanent correction | Pri |
|---|---|---|---|---|
| PQB-42 | Staff permission boundaries need browser verification | Open | Allowed and forbidden journeys | P0 |
| PQB-43 | `get_student_safety_card` rejected by QA DEV write guard | PR #159 merged; live CI execution pending | Run it in CI and record | P1 |
| PQB-44 | Cleanup must be proven after failed journeys | Open | Cleanup in a `finally` path with residual-row query | P0 |
| PQB-45 | Five vulnerable transitive package families (seven advisories) | Separate remediation decision; never counted as a QA pass | P1 |

## L. CI and reporting reliability
| ID | Blocker | Position | Permanent correction | Pri |
|---|---|---|---|---|
| PQB-46 | Escaped checkout expressions, concurrency cancellation, missing report directories, missing Vercel config, stale approvals, exit-code handling | PR #162 fixed the runner; 2,167/2,167 browserless checks | Enforce the same safeguards in every QA workflow | P1 |

## Exit conditions
Taken unchanged from the founder summary: every approved requirement mapped to scenarios; zero unexplained mismatches; every in-scope feature has a working dependency chain; no unresolved auth or environment blockers; all P0 and P1 scenarios executed; the rest executed or justified; every UI PASS has screenshots; every non-UI PASS has verifiable evidence; no open critical or high defects; all Staff, Coach and Parent boundaries verified; cleanup verified after success and failure; no false-positive CI; post-merge verification on the exact commit; every working branch merged and verified. Production launch stays on HOLD until these hold.
