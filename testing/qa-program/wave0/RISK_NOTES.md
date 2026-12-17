# Risk notes (Wave 0, risk analyst)

Target read: `MM/development` tip 21828871 (PR #576, 16 Dec 2026). Companion file: `RISK_REGISTER.csv` (54 rows). All "fixed" statuses below are **UNVERIFIED until retested** on a pinned build. Method: static read of the registers and `git log`; no hosted system was touched, the hosted migration list was NOT re-read (status NOT RUN), and no defect was reproduced in this task.

## 1. Headline
- The last full QA verdict is NOT READY (8 Dec, round 3: 1,644 rows, PASS 714 / FAIL 147 / BLOCKED 323 / NOT APPLICABLE 10 / NOT RUN 450). The founder stopped retests on 8 Dec, so none of the S1/S2 fixes below has been re-verified.
- No S1 has ever been recorded (86 cross-family probes, 80 tables x 5 roles, 153 RPCs all refused, Q21/Q28 on 6 Dec). That claim predates about 50 V4+ PRs and 20 hosted migrations merged 13 to 16 Dec, so privacy has to be re-attacked on the new surfaces (public page, FAQ, enquiry, push, photos, analytics).
- Parse of `testing/QA_SESSION_STATE.md`: 150 defect rows read Open (S2 8, S3 87, S4 55), plus 2702 and 502 tracked in other tables. Duplicates exist (2110 and 2801 duplicate 1909; 2208 duplicates 902), so the true count is lower. GitHub issues were never filed (pending founder approval).
- Order of attack (risk-based, per master plan): money, child data and consent, access control, then daily operations.

## 2. The ten open S1/S2 defects of the 8 Dec handover: where each stands
| ID | Summary | Fix evidence in git (since 8 Dec) | Status |
|---|---|---|---|
| 2001 | Parent has no fee/UPI screen | PR #411 (`fix/p117-parent-fees`), candidate 202612070400 `list_parent_fee_invoices`, applied on dev | fixed-unverified |
| 2702 | Voice audio stays in storage after "deleted" | PR #424 is tests plus a refactor ("behaviour unchanged"); no behavioural fix found | **open** |
| 4101 | Roster load/save hangs | PR #400 (20 s deadline, one retry, busy flag released), PR #405 (settling flag) | fixed-unverified (rerun NOT RUN, "unconfirmed") |
| 502 | Parent Save child off-screen at 1280x800 | PR #412 locks it at 6 sizes, says fixed by #330 clamp; earlier hosted retest failed on a pre-#330 build | fixed-unverified (conflicting evidence) |
| 5211 | Full backup fails for large academy | PR #421, candidates 0500 and 0510 applied; export 39.3 s to 0.91 s warm, 29.5 s cold | fixed-unverified |
| 5505 | Copied media signed URL works signed-out for 60 s | none | open, founder may accept as by design |
| 5805 | Coach-role staff sees no data | PRs #410, #415, #416, #417, #418, #427; candidates 0320, 0330, 0600, 0610 applied | fixed-unverified |
| 5901 | Enrol from trial fails "integer out of range" | PR #408, candidate 202612070300 applied | fixed-unverified |
| 6205 | Holiday fails silently when class cancel fails | none | **open** (BACKLOG, founder freeze) |
| 6207 | Duplicate reminder/announcement from two devices | none (same family as DEBT-07, 4002, 5606) | **open** |

Other merged fixes in #400-#427 that touch money, privacy or access and need a retest: #404 (one-save draft), #406 (sign-in retry), #407 (fee credit lock), #409 (unrecorded drafts author-only RLS, C9), #413 (parent a11y and attendance time zone), #414 (invite message names), #425 (My Week clash source), #426 (confirmed trial keeps seat), #427 (Coach reads class names via `staff_batch_list`).

BACKLOG named in the 8 Dec handover and not built: set form for class_sessions/students/enrolments policies; #427 unknown-role owner-path fallback; coach announcement push; admin writes; Pause/Leave/Transfer shown to Coach; `send_family_message` owner-only; flaky clock tests (S-25); role-cache empty-user key; unmarking stale expected-fail tests.

## 3. Cross-cutting themes (S3/S4, grouped in the CSV)
Silent truncation and raw DB errors (R-016), lost-response and double-submit handling (R-015), ended-session messaging and draft loss (R-014), notices that claim families were told when none are connected (R-018), accessibility (R-020), performance (R-021). These recur across screens, so one fix pattern and one regression sweep is cheaper than per-row retests.

## 4. Database state (docs/engineering/DATABASE_CHANGES.md)
- Applied on `parentplus-dev` only (never production): fix candidates 0300, 0310, 0320, 0330, 0400, 0500, 0510, 0600, 0610, 0700; V4+ 1800 to 1875 and 1825 to 1831 families, 1960, 1970, 1910, 1911, 160109, 160300, 160400, 160700, 160800.
- Docs drift: several ledger headings still say "NOT APPLIED" for items later recorded as applied (R-030). A read-only `list_migrations` against the candidates directory is the L6 check; not done here.
- Genuinely not applied: workspace foundation 015-021 and parent_attendance projection files; migration 063 (DEBT-02); DEBT-14 fee_invoice_disputes (Fees hides Open dispute).
- Advisor WARNs on guest SECURITY DEFINER RPCs are by design; leaked-password protection is off on dev (DEBT-04).

## 5. V4+ residual risk (13 to 16 Dec)
Register shows 167 Done and 6 Partial (1.09, 3.02, 8.14, 15.07, 16.02, 16.06), possibly stale after #568-#576. Gates G+1 to G+4 are recorded PASSED but with NOT RUN items: hosted fire-tests, real phone push, real WhatsApp, real-browser axe on flag-on screens, no Playwright journey into Growth, simulator, schedule-change preview and feedback studio (G3 R2), push body guard accepts the coach's own batch names (a batch named after a child would show that name; G4 R4), unlisted-link versus readable `/c/<slug>` plus SEO head decision (D-V4P-03, check against #547/#568). Enquiry consent is client-side only (D-V4P-L10-04).

## 6. Founder-owned or external blockers that QA cannot clear
QA reports these as BLOCKED with the reason, never as PASS, and lists them in the W4 launch sheet.
| Item | Why QA cannot clear it | Source |
|---|---|---|
| Real push on a phone (DEBT-05 Firebase key; web push on a real device) | needs a device, key and founder | TECH_DEBT DEBT-05; G4 gate |
| Native Hindi review (10 keys, 2 headline pairs) | needs a native reader | G4-W5-GATE C2 |
| Legal review of parent-consent text and provider data terms (DEBT-19; server-side consent record, D-V4P-L10-04) | needs a lawyer; hard stop before any real family | TECH_DEBT DEBT-19 |
| Launch sign-up rules (DEBT-21: email confirmation, real email, S-45 switch in BOTH 202611300075 files, banned-word rule; DEBT-04 leaked-password protection) | founder-only dashboard switch and launch decision; re-check function body after any re-apply | TECH_DEBT DEBT-21, DEBT-04 |
| Voice provider key (DEBT-17) and removal of `VOICE_FAKE_TRANSCRIBER` (DEBT-20) | live voice run NOT RUN until key exists | TECH_DEBT |
| WhatsApp-names-a-child policy (DEBT-18) | founder confirmation | TECH_DEBT |
| Qualified-coach sign-off for gymnastics, skating, martial arts (B5, launch blocker) | external qualified humans | G1-W2-GATE B5 |
| Signed-URL window (5505), unlisted vs indexed public page (D-V4P-03), DEBT-11 support operator screen, DEBT-14 disputes | founder product decisions | register, DECISIONS |
| Separate production DB, store/web release, production deploy | not authorised for AI (A6, C8) | AGENTS.md |

## 7. Process risks for the program itself
Preview target drifts (about 50 PRs merged 16 Dec; PQB-04 Vercel preview gaps) so each wave needs a pinned SHA and READY preview first. Red CI items accepted on 8 Dec (contract-lock, auth-proof, hosted-headless pins of stale expected-fail marks) hide real regressions until cleaned. The founder freeze of 8 Dec ("new findings are BACKLOG, no fix lane") needs confirming before W1 defects are filed. Cleanup RPC was fixed 7 Dec on c29fc28f but must be proven after every write wave.

## 8. Retest set recommended for Wave 1 (pinned to one SHA)
2001, 4101, 502 (1280x800 plus 1024 and 1366), 5211 (cold, 500 children), 5805 (role matrix), 5901, plus fresh attacks on 2702, 6205, 6207, 5505 and the V4+ public surfaces. Use `testing/test-pack` rows where they exist.

Not run in this task: any hosted check, `npm run check`, any reproduction. Statuses above are from documents and git history only.
