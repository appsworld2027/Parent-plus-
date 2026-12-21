> **Superseded for build order (V4 roadmap, 5 Dec 2026).** Kept for task detail only. Current plan: [coach-build/V4-ROADMAP-WITH-GATES.md](coach-build/V4-ROADMAP-WITH-GATES.md); status register: [SESSION_STATE.md](SESSION_STATE.md); document register: [../MASTER_INDEX.md](../MASTER_INDEX.md).

# Parent Plus: Coach side end-to-end build plan (final)

Date: 4 December 2026. Owner: AI (autonomous on routine work). Founder gates: release to `main` needs `/approve`; no new paid service; real decisions only.
Supersedes `BUILD_PLAN_3_WEEKS.md` (removed in this change). Dates are indicative; the order and dependencies are what matter. Build as fast as quality allows.

## 1. Scope: the full Coach side, no slicing

All 40 Coach sub-features: C1.1 to C11.3 (31 existing, status in `PRD_STATUS_MAP.md`) plus 9 home-tutor additions in PRD section 6A: C10.4, C12.1, C12.2, C12.3, C13.1, C13.2, C13.3, C14.1, C14.2.
Today: 2 built and tested on dev (C7.1, C7.2), 29 partial; of the 9 new, 6 are not touched (C10.4, C12.1 to C12.3, C14.1, C14.2) and 3 are partial (C13.1 to C13.3). Production-ready: 0.
Parent side starts after Coach is done, except the minimum Parent receive path in Wave 1 (a coach feature cannot be proven end to end without a parent seeing it).

Definition of done per sub-feature: acceptance behaviour written first, tests independent of the build, tests pass on `MM/development`, reviewed by a fresh reviewer, status map row updated with evidence. "Good to go in prod" additionally needs hosted verification and founder `/approve`.

## 2. Build order and dependencies

| Wave | Contents | Why here | Depends on |
|---|---|---|---|
| 0 Foundations | Checkpoint; Task 1 keep child content out of WhatsApp (C8.2, C9.3 gate); Task 2 content-free push (C9.2); Vercel previews decision; free transcription provider approved and key supplied | Privacy promise comes first; everything later assumes it | Founder: provider and key |
| 1 Voice feedback | Tasks 4, 5, 7: voice tables and private bucket, `voice-draft` Edge Function (transcribe, split by child), tutor record/review/approve screens (C12.1, C12.2, C12.3, C8.1 voice entry). Minimum Parent receive path: parent sees the approved update in app (P3.3, P7.4 minimum) | Core value of home-tutor product; reuses `save_observation`, `queue_parent_feedback`, `scan-roster` Edge Function pattern | Wave 0, free provider key, `expo-audio` install |
| 2 Daily loop | Close partials in C4.1 to C4.3, C5.1 to C5.3 (holidays beyond fixed, make-up scheduling), C8.3 hosted enablement, C9.1 delivery state, C9.3 | The tutor's daily use must feel finished | Wave 1 |
| 3 Money | C10.4 UPI link (Task 3), C10.1 plan versions, C10.2 dispute path, C10.3 reconciliation | Tutors need to get paid; UPI link is additive | Wave 0 |
| 4 Business rules | C6.1 to C6.3 including seat hold on trial accept (I-7), C3.1, C3.2 pause/resume migration, C2.1 to C2.3 (one own academy per coach, may join others since 21 Dec 2026; suspension), C1.1 to C1.3 (recovery, real email delivery) | Sign-up and roster correctness | Wave 2 |
| 5 Tutor extras | C13.1 skill checklists, C13.2 portfolio and reading clips, C13.3 home practice, C14.1 workshops and camps, C14.2 material kit fees, C11.1 to C11.3 | Differentiators once core is solid | Waves 1 to 3 |
| 6 Hardening | Acceptance and e2e runs, hosted verification, locked `e2e/acceptance/**` (needs written founder authorisation if touched), retention job check (`pg_cron`), privacy review, readiness checklist | Turns "dev built" into "good to go" | All |

Parallel work: waves 3 and 4 can run in parallel with wave 2 on separate branches where files do not overlap. Each wave ends with a merge into `MM/development`, a checkpoint, and a status map update.

## 3. Blockers and who clears them

| Blocker | Owner | Needed by |
|---|---|---|
| Free transcription provider chosen and API key via secure route | Founder | Start of Wave 1 |
| Whether other WhatsApp messages naming a child stay (check-ins, make-up offers, attendance alerts, trial replies, fee reminders) | Founder | Wave 0 end |
| Vercel previews re-enable | Founder | Wave 0 |
| `expo-audio` install (package installs may be blocked in cloud) | AI, try first; else network setting | Wave 1 |
| `pg_cron` availability on hosted project | AI check | Wave 1 end |
| Lawyer review of consent and privacy conditions before real families | Founder | Before any real family |
| Sign-in and pricing conflicts (I-10), seat hold (I-7) | Founder decision | Wave 4 |
| Provider quota, price, Hindi quality unverified | AI test in Wave 1 | Wave 1 |

## 4. Risks

- Free provider quota or quality is too low: Paid adapter already designed and kept off; switching needs founder approval of provider and cap.
- Native recording behaves differently on devices: test on web and native; fallback is upload of a recorded file.
- Scope is large; velocity not measured (earlier peak 35 merged PRs in one day). Re-estimate after Wave 1.
- Locked acceptance tests may block changes: pause and ask for written authorisation.

## 5. Branch discipline

Every working branch records parent, purpose, starting SHA, destination in a register inside that wave's checkpoint. Merge INTO `MM/development` by PR with tests before and after. No force-push, no deleting branches or closing PRs without founder authorisation. `main` untouched until `/approve`.

## 6. Where the detail lives

- **Task-level plan for Claude Code: `docs/product/coach-build/README.md` (read first), `FEATURE_MAP.md`, and `wave-0` to `wave-6` files.** Every Coach sub-feature and the Shared items the Coach app needs have named tasks, files, tests to write first and acceptance.

- Design: `docs/superpowers/specs/2026-12-04-coach-home-tutor-design.md`
- Voice implementation tasks 1 to 8: `docs/superpowers/plans/2026-12-04-coach-home-tutor-voice-feedback.md` (PR #161)
- Status per sub-feature: `docs/product/PRD_STATUS_MAP.md`
- Features list: `docs/product/home-tutor/FEATURES.md`
- Session context: `docs/product/checkpoints/2026-12-04-session-handover.md`
