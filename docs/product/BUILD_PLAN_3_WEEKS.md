# Parent Plus build plan: Coach side first, then Parent side (4 December 2026)

Status: PROPOSAL for founder approval. Nothing here is started. Author: Maya (AI PM). Basis: `PRD.md` (with section 6A), `docs/product/PRD_STATUS_MAP.md`, `docs/product/BACKLOG.md`, `docs/product/OPEN_ISSUES.md`, `docs/product/TECH_DEBT.md`, the approved design `docs/superpowers/specs/2026-12-04-coach-home-tutor-design.md` and the plan `docs/superpowers/plans/2026-12-04-coach-home-tutor-voice-feedback.md`.

## 1. The honest starting point
| Side | Sub-features | Built and tested (dev) | Partial | Not touched |
|---|---|---|---|---|
| Coach (31 PRD + 9 new) | 40 | 2 | 32 | 6 |
| Parent (30 PRD + 4 new) | 34 | 3 | 24 | 7 |
| Shared platform | 13 | 0 | 7 | 6 |
| **Total** | **87** | **5** | **63** | **19** |

- Good to go in production today: **0 verified**. `main` is untouched; release needs the founder's `/approve`. Export, device, screen reader and several hosted checks have never been run.
- Most of the product is "partial", not missing. The work is mostly finishing and hardening what exists, which is why this can be done in weeks rather than months. Reusing the existing design is the plan's core rule.

## 2. What fits in three weeks (my call, for you to change)
The whole PRD (87 sub-features) is not safely achievable in 3 weeks. I propose a **Launch scope for a home tutor pilot**: a tutor can run classes, give voice feedback, get paid by UPI, and parents can see everything privately in Parent Plus.

| Tier | Meaning | Count (approx.) |
|---|---|---|
| **Must** | Needed for a safe pilot with real families | 53 sub-features |
| **Should** | Built if time allows, before release if cheap | 19 |
| **Could** | Only if ahead of schedule | 6 |
| **Deferred** | Not in these 3 weeks (section 7) | 9 |

The tier of every sub-feature is in the appendix.

Capacity evidence: 71 pull requests merged into `MM/development` between 27 Nov and 4 Dec (peak 35 on 1 Dec, 10 to 14 a day since). I plan at **10 merged PRs a day**. Estimated Must scope, with hardening and QA, is about 135 PRs (my estimate, not measured), about 13 to 14 working days, which leaves roughly a third of the 3 weeks as buffer for founder gates, failed checks and rework.

## 3. Milestones and dates
Day 1 is Saturday 5 December (the AI works every day; founder gates are what can stall). Dates move if a gate slips.

| Milestone | Window | What is true when done | Gate |
|---|---|---|---|
| **M0 Ready to build** | 5 to 6 Dec | Plan and design merged; execution mode chosen; Free provider chosen; test debts that block CI fixed; scope confirmed | Founder: approve plan and scope |
| **M1 Private and paid** | 5 to 8 Dec | No child content on WhatsApp; content-free push; UPI link in fee reminders | Founder check: sample reminder |
| **M2 Voice loop on dev** | 7 to 13 Dec | Tutor records, reviews, approves; parent sees it in-app; audio deleted | Founder: Free key (needed by 8 Dec) |
| **M3 Coach complete** | 9 to 16 Dec | All Coach Must items built, tested and independently reviewed | Founder walkthrough rows |
| **M4 Coach release candidate** | 16 to 18 Dec | Coach hosted behaviour tests, device and accessibility checks run; safety and closure debts closed | Founder: manual checks |
| **M5 Parent complete** | 13 to 21 Dec | Parent Must items built, including private reports, fees view and notifications | Founder walkthrough rows |
| **M6 Integrated release candidate** | 21 to 24 Dec | Full end-to-end run, privacy review done, release PR ready | Founder: `/approve` |
| Buffer | 24 to 25 Dec | Slack for gates and defects | |

Coach side is built first as you asked. Parent work starts on 13 Dec, after the voice loop exists, because the Parent feed contract does not change; a few Parent items that Coach features depend on are pulled forward (section 5).

## 4. Build order: Coach side
**Wave 1: Private and paid (M1).** C8.2 audience controls, S3.1 content-free delivery, C10.4 UPI link, C10.3 payment follow-up. Plan Tasks 1 to 3.

**Wave 2: Voice loop (M2).** C12.1 capture, C12.2 split by child, C12.3 review, approve, delete audio. Plan Tasks 4 to 7 (Task 6 is the provider gate). This is the product's differentiator and the longest dependency chain.

**Wave 3: Finish daily operations (M3).** In this order, each sub-feature is one to three small PRs:
1. C1.1 to C1.3 onboarding closure: confirm email delivery, listing fields per the prototype (K1), profile verification.
2. C3.1 to C3.2 batches and roster closure: founder checks 35 and 36 (DEBT-03).
3. C4.1 to C4.3 Today dashboard: remaining prototype cards, needs-you, metrics.
4. C5.1 to C5.3 scheduling: make-up parent response path, holiday handling.
5. C6.1 to C6.3 trials: seat hold on accept (decision I-7), safer enrolment (DEBT-08, DEBT-13).
6. C9.1 to C9.3 messaging: delivery state, idempotent retry (DEBT-07), templates.
7. C10.1 to C10.2 fees: plan versions, credit notes, dispute migration (DEBT-14, parked until you say).
8. C11.1 to C11.3 insights and settings: per-batch and fee reports, support operator screen (DEBT-11).
9. C13.1 to C13.3 skill checklists, home practice, portfolio with consent (Plan Task 8).
10. C2.1 to C2.3 workspace and staff: one academy per tutor kept; staff role editing is Could.

**Wave 4: Coach hardening (M4).** Independent reviews of everything self-built before 29 Nov (I-13), the 2,358 test scenarios (about 1,900 are NOT RUN, I-8), hosted real-login behaviour tests, native Android and screen reader checks, safety card emergency contact and pick-up (I-6), leaked-password protection (DEBT-04), retire fictional test accounts (DEBT-01).

## 5. Build order: Parent side
**Pulled forward into Coach weeks (dependencies):**
- P7.4 and in-app monthly report (by 12 Dec). Without it, removing WhatsApp from the monthly report leaves it with nowhere to go.
- P3.3 make-up request view and P10.1 notice for coach-unwell and schedule changes (by 14 Dec), since Coach features already send these.
- P9.1 fee view and P9.3 pay by UPI link (by 15 Dec), so the UPI link has a parent-side home.

**Parent waves (13 to 21 Dec):**
1. P1.1 to P1.4 account entry on email (OTP deferred; multi-guardian is Could), P11.1 consent centre, P11.2 data export and closure.
2. P7.1 to P7.2 progress: enable attendance view (currently behind a non-production flag), reviewed feedback and home activities.
3. P2.1 to P2.3 home and action queue, P3.1 to P3.2 calendar views.
4. P5.1 to P5.3 trial request and enrolment lifecycle, P4.2 public provider page view.
5. P8.1 to P8.2 portfolio and consented media; P10.2 messaging delivery state; P10.3 content-free notifications; P11.3 report and support.
6. P6.1 to P6.2 activities: polish only.

## 6. Shared platform
- **Must:** S1.2 authorization checks across every API surface (negative tests for unrelated children), S4.2 retention and deletion on closure for children's data, S5.2 legal review of privacy conditions (not engineering; a lawyer).
- **Should:** S1.1 account states, S3.1 delivery state, S3.3 media verification, S4.1 audit events, S5.1 support casework.
- **Could:** S2.1 data model tidy-up, minimal S6.1 analytics events.
- **Deferred:** S2.2 event contracts, S3.2 payment gateway, S6.2 product outcomes.

## 7. Deferred beyond 3 weeks (and why)
Nine sub-features are deferred (P4.1, P4.3, P7.3, P12.1, C14.1, C14.2, S2.2, S3.2, S6.2). Other items outside the sub-feature list are also deferred:
P4.1 provider search and P4.3 moderation (marketplace; needs more users first) · P7.3 development-history sharing · P12.1 referrals · C14.1 workshops and camps · C14.2 material kit fees · phone OTP (needs a paid SMS provider) · payment gateway S3.2 (shelved, founder decision) · native push (needs a Firebase key, DEBT-05) · multi-academy workspaces (candidates 015 to 021, not applied) · lunar holiday calendar (DEBT-06) · S2.2, S6.2.

## 8. Dependencies (what blocks what)
1. Free provider approved and key supplied, by **8 Dec**, blocks voice Tasks 6 and 7 (the critical path; if late, voice slips day for day).
2. Parent in-app monthly report blocks the WhatsApp removal being useful (section 5).
3. Voice approval reuses `save_observation` and `queue_parent_feedback`, so those contracts must not change; Parent feed work depends on this staying true.
4. Migrations go one at a time (migration lock); each needs a checkpoint before applying and read-back after. Voice, UPI and Parent tables are sequenced to avoid two open at once.
5. Native recording needs the `expo-audio` package; web recording works without it. If package installs are blocked in the build environment, Android voice slips.
6. Parent fees view depends on UPI settings and the existing invoice model; Parent portfolio depends on the audio consent flag (Plan Task 8).
7. Release depends on every Must item being independently reviewed, hosted tests run, and your `/approve`.

## 9. Blockers and who clears them
| # | Blocker | Owner | Needed by |
|---|---|---|---|
| 1 | Approve plan, scope and execution mode | Founder | 5 Dec |
| 2 | Approve Free provider and supply key (secure route) | Founder | 8 Dec |
| 3 | Re-enable Vercel previews (disabled since the free plan hit 100 deployments a day, DEBT-15), or accept no hosted preview walks | Founder | 6 Dec |
| 4 | Decide whether other WhatsApp messages that name a child stay (check-ins, make-up, alerts, trial replies, fee reminders) | Founder | 6 Dec |
| 5 | Decide seat hold on trial accept (I-7) and sign-in method and pricing conflicts (I-10) | Founder | 9 Dec |
| 6 | Manual founder checks: rows 35, 36, 32, parent screens, real phone (I-3) | Founder | 17 Dec |
| 7 | Leaked-password protection in the Supabase dashboard (DEBT-04) | Founder | 17 Dec |
| 8 | Lawyer review of privacy conditions | Founder | 22 Dec |
| 9 | Trademark check for "Coach Plus" (I-11) | Founder | before launch |
| 10 | `/approve` for release to `main` | Founder | 24 Dec |
| 11 | Locked tests (`e2e/acceptance`) that conflict with privacy changes need a written contract-change authorisation | Founder | as raised |
| 12 | Tests that compute dates in UTC fail after 18:30 UTC (DEBT-16) | AI | 6 Dec |
| 13 | CI takes about 15 to 20 minutes per PR and merges go one at a time | AI | continuous |
| 14 | Hosted database drift: some hosted objects have no source in the repo; ledger is stale | AI | before M4 |

## 10. Risks and mitigations
| Risk | Likelihood | Effect | Mitigation |
|---|---|---|---|
| Free speech service handles Hindi-English mixed speech poorly | Medium | Voice feels slow to correct | Quality gate on fictional recordings; typing fallback; Paid option is built but off, you decide |
| Founder gates arrive late | Medium | Slips M2 and M4 | Gates listed above with dates; work continues on non-blocked items |
| CI and one-at-a-time merges throttle throughput | Medium | Fewer PRs per day than 10 | Small PRs, batches of independent work in parallel branches, merged in order |
| Hosted behaviour never run before | High | Late surprises | Run hosted tests from M3, not only at the end |
| Real families join before safety debts close | Low if gated | Child-safety harm | Pilot only after DEBT-02, DEBT-03, DEBT-04, I-6 closed |
| Scope creep from the full PRD | High | Misses 3 weeks | Tiers above; anything new goes to Deferred unless it replaces something |
| Cost surprise | Low | Budget | No paid service without your approval; Paid provider parked |

## 11. Definition of done for each sub-feature
Acceptance file and scenarios written; tests written first and passing; independent review by someone who did not build it; hosted behaviour check where it touches the database or login; founder walkthrough row; checkpoint written; PR merged into `MM/development` and verified; branch register updated. Nothing is called "good to go in prod" until it passes the release checklist and you approve the release.

## 12. Decisions needed from you now
1. **Approve the Launch scope** in section 2 (recommended), or tell me what to add or remove.
2. Execution mode for the build: subagent-driven (recommended) or native.
3. Items 3 and 4 in the blocker table.

## Appendix: tier of every sub-feature
**Must (53):** Parent P1.1, P1.2, P1.3, P2.1, P3.1, P3.3, P5.1, P5.2, P5.3, P7.1, P7.2, P7.4, P8.2, P9.1, P9.2, P9.3, P10.1, P10.2, P10.3, P11.1, P11.2 · Coach C1.1, C1.2, C1.3, C2.1, C3.1, C3.2, C4.1, C4.2, C5.1, C5.2, C5.3, C6.1, C6.2, C6.3, C7.1, C7.2, C8.1, C8.2, C8.3, C9.1, C9.2, C10.2, C10.3, C10.4, C11.2, C11.3, C12.1, C12.2, C12.3 · Shared S1.2, S4.2, S5.2.
**Should (19):** Parent P2.2, P2.3, P3.2, P4.2, P8.1, P11.3 · Coach C2.2, C4.3, C9.3, C10.1, C11.1, C13.1, C13.2, C13.3 · Shared S1.1, S3.1, S3.3, S4.1, S5.1.
**Could (6):** Parent P1.4, P6.1, P6.2 · Coach C2.3 · Shared S2.1, S6.1.
**Deferred (9):** Parent P4.1, P4.3, P7.3, P12.1 · Coach C14.1, C14.2 · Shared S2.2, S3.2, S6.2.
Check: 53 + 19 + 6 + 9 = 87.
