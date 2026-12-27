# Onboarding v2: branch and file-ownership register

Written 21 Dec 2026 by the ledger lane (branch `docs/onb-v2-ledger`). Follows `BRANCH_MANAGEMENT.md` and AGENTS.md A7. Source of scope: the founder plan of 21 Dec and addendum A1-A12 (addendum wins over Vercel comments). Comment status per thread: `COMMENT_LEDGER.md`. Decisions log (approval ref "founder chat 21 Dec, Gemini wins"): `DECISIONS.md` (W7 docs lane creates it).

## 1. Parent and order of merging

| Item | Value |
|---|---|
| Destination parent of every `onb/*` branch | `MM/development` |
| Current `MM/development` SHA | `ec1502b66` (verified with `git rev-parse` after fetch, 21 Dec) |
| Base to merge first | `claude/fb19-integration` (PR #724), head `268628725`, 1 PR-merge ahead of `ec1502b66`, merge base = `ec1502b66`. #724 is OPEN (not merged) at writing |
| Starting SHA for the planned branches | `268628725` (FB19 integration) until #724 merges; then the new `MM/development` head, re-recorded in the table below |
| This ledger branch | `docs/onb-v2-ledger`, parent `claude/fb19-integration`, starting SHA `268628725`, destination: merged into `MM/development` with the docs lane (W7) PR; docs only |

Rule: all `onb/*` branches start from `MM/development` AFTER #724 is merged into it (FB19 built parts that Onboarding v2 changes; rebuilding on the pre-FB19 base would conflict). If #724 is still open when W1 starts, W1 starts from `268628725` and is rebased by merge (no force-push) once #724 lands.

## 2. Planned branches

At most five active AI branches at once (AGENTS.md A7 allows ten; the founder plan asks for five; QA pool is separate, `qa/<purpose>`). Order: W1 alone first, then W2, W3, W4, W5, W6 in the waves below, W7 and QA last. A branch is merged INTO `MM/development` by PR with tests before and after; retired by rename to `Delete/<name>`.

| Branch | Workstream | Purpose | Parent | Starting SHA | Destination | Wave | Status |
|---|---|---|---|---|---|---|---|
| `onb/w1-foundations` | W1 | One shared header (logo + "Coach Plus", Back on inner screens, tagline), one shared FieldError, hide dev banner, support mailto (`SUPPORT_EMAIL`), sign-out message, config constants (subject limit 3) | `MM/development` | recorded at creation (Unknown yet) | `MM/development` | 1 (alone) | PLANNED |
| `onb/w2-signup` | W2 | Create account / sign-in: password reveal rules, deterministic "Check your email" vs wizard, location line, Google behind flag, signed-out and demo states | `MM/development` | after W1 merge | `MM/development` | 2 | PLANNED |
| `onb/w3-wizard` | W3 | Wizard rebuild per A1-A12: progress bar, role control, subjects grid, gender pills, Step 2 academy name + inline link, Step 3 launchpad, drafts, server step (additive migration) | `MM/development` | after W1 merge | `MM/development` | 2 | PLANNED |
| `onb/w3b-launchpad` | W3b | Step 3 Launchpad + Home gate (A11, R15): `Launchpad.tsx`, `homeGate.ts`, `HomeGateMount.tsx`, `launchpadModel.ts`; wiring in `AuthGate.tsx` and the Step 2 to 3 hand-off in `SetupWizard.tsx` | `claude/fb19-integration` | `11cf33a83` | `onb/w3-wizard` integrator merge, then `MM/development` | 2 | ACTIVE (pushed, no PR) |
| `onb/w4-profile` | W4 | Profile / Personalise rebuild (R22) | `MM/development` | after W1 merge | `MM/development` | 2 | PLANNED |
| `onb/w5-home` | W5 | Home / Today (R23): live clock, Step 3 hand-off, Home gate | `MM/development` | after W1 and W3 merge | `MM/development` | 3 | PLANNED |
| `onb/w6-batch` | W6 | Batch screens (R24) | `MM/development` | after W1 merge | `MM/development` | 2 | PLANNED |
| `onb/w7-docs` | W7 | `docs/product/onboarding-v2/` (DECISIONS, ACCEPTANCE, SCENARIOS), PM pack and prototype v4 update, MASTER_INDEX, SESSION_STATE | `MM/development` | after #724 merge | `MM/development` | any | PLANNED |
| `onb/qa` | QA | Independent run S01-S31 in the one QA report format (A15); branch pool `qa/` normally, `onb/qa` named by the plan | `MM/development` | after each workstream merge | `MM/development` | gates | PLANNED |

Active count today (verified from the branch list, 21 Dec): see section 3; planned branches add up to 8 names, so W1 runs alone, then at most four more together (W2, W3, W4, W6), then W5 after W3; W7 and QA only when a slot is free. Unknown: whether the founder plan counts `onb/qa` inside the five or in the separate QA pool of five (5 Dec QA directive); proposed: QA pool.

## 3. Open PRs and AI branches found (GitHub API, 21 Dec 2026)

| PR / branch | Head to base | Status | Note |
|---|---|---|---|
| #724 `claude/fb19-integration` | to `MM/development` | ACTIVE (open) | FB19 integration, head `268628725`. Merge FIRST. |
| #720 `claude/fb19-setup` | to `MM/development` | ALREADY INTEGRATED (via #724) | merged into the integration branch; PR still open, close after #724 merges (closing = founder-routine, not done here) |
| #721 `claude/fb19-batch` | to `MM/development` | ALREADY INTEGRATED (via #724, merge b905ebba7) | same |
| #722 `claude/fb19-home` | to `MM/development` | ALREADY INTEGRATED (via #724, merge 634d4c4e6) | same |
| #723 `claude/fb19-profile` | to `MM/development` | ALREADY INTEGRATED (via #724, merge 67c74743a) | same |
| #707 `docs/qa-prompt` | to `MM/development` | ACTIVE (open) | QA prompt template; not part of onboarding. Merge state of its content: Unknown |
| #436 `ci/qa-evidence-archive-cutover` | to `MM/development` | BLOCKED or stale: Unknown | QA archive migration, open long; not checked |
| `docs/fb19-understanding` | no open PR seen | ALREADY INTEGRATED (UNDERSTANDING.md is in #724) | verify content equality: Unknown |
| `docs/consolidation-pass2`, `qa/evidence-archive`, `qa/reports` | no open PR seen | Unknown | not inspected |
| `main` | long-term | n/a | release only by PR + founder approval |
| `MM/development` | long-term | ACTIVE | `ec1502b66` |
| `docs/onb-v2-ledger` | to be merged by the W7 docs PR | ACTIVE (this lane, pushed, no PR opened) | |

Counting against the cap: active AI branches now are #724 plus the five FB19 lane branches that are integrated but not yet retired (retire by rename to `Delete/<name>` after #724 merges), plus #707, #436 and this branch. That is above five if all are counted; the lane branches count as retire-ready, not active. The orchestrator decides the exact count: Unknown.

## 4. File ownership (one owner per file; two workstreams never edit the same file in the same wave)

Derived from the brief (R01-R26) and the code on `268628725`. "Shared" files have the single owner named in section 5.

| Workstream | Owns (edit) | Reads only |
|---|---|---|
| W1 Foundations | new `src/ui/AppHeader.tsx` (shared header, replaces ad-hoc brand rows), `src/ui/CoachTopBar.tsx`, `src/ui/BrandLogo.tsx`, `src/ui/SmallBackButton.tsx`, `src/ui/MenuSignOut.tsx`, `src/ui/NoConnect.tsx`, move `src/onboarding/FieldError.tsx` to `src/ui/FieldError.tsx` (keep a re-export), `src/config.ts` (+ `SUPPORT_EMAIL`, `SUBJECT_LIMIT`), new `src/support/mailto.ts`, `src/auth/AuthProvider.tsx` (sign-out message only), version row in `src/auth/AccountSettings.tsx`, `App.tsx` header and release row lines 329-340, footer line 529, sign-out dock line 532 | everything else |
| W2 Sign-up/auth | `src/auth/AuthGate.tsx`, `src/auth/signinCopy.ts`, `src/auth/googleAuth.ts`, `src/auth/googleOpen.ts`, `src/auth/deepLink.ts`, `src/auth/flows.ts`, `src/auth/rules.ts`, `src/onboarding/location.ts`, `src/messages/inbox.ts`, `src/messages/CoachThread.tsx`, `src/messages/MessageThread.tsx` (signed-out states) | `src/ui/*` (W1) |
| W3 Wizard | `src/onboarding/**` (except `FieldError`, location), `src/onboarding/MilestoneBar.tsx` (becomes progress bar), `SetupWizard.tsx`, `SetupSteps.tsx`, `nameSuggestions.ts`, `inviteText.ts`, `phone.ts`, `role.ts`, `steps.ts`, `wizard.ts`, `service.ts`, `handoff.ts`, new draft store; additive migration + Edge Function for onboarding step and academy lookup (C2: `supabase/candidates/*.sql`, checkpoint first, `parentplus-dev` only) | `src/auth/*` |
| W4 Profile | `src/space/PersonaSettings.tsx`, `src/space/avatarPhoto.ts`, `src/space/mount/PersonaSettingsMount.tsx`, `src/persona/**`, `src/identity/avatars.*`, `src/identity/strings.ts` (persona keys only) | `src/today/TodayTop.tsx` hand-off |
| W5 Home/Today | `src/today/**` (HomeGreeting, TodayTop body, TodayTiles, ownerSetup, needsYou), `src/experience/**` (compose, PersonalHero, RoadmapTeaser, TodayFeed, NextClassCard), `src/ui/CoachBottomNav.tsx`, Home gate | `App.tsx` (see section 5) |
| W6 Batch | `src/roster/**` (RosterScreen, BatchDetail, ProfileCards, InviteScreen), `src/classes/MakeupCard.tsx`, `src/classes/VenueCards.tsx`, `src/teachingpath/**`, `src/trials/**`, `src/space/mount/BatchTemplateTools.tsx` | `src/today/*` |
| W7 Docs | `docs/product/onboarding-v2/**`, `docs/product/coach-plus-pm-pack/**`, `docs/product/coach-v4plus/prototype/**` (prototype v4), `docs/MASTER_INDEX.md`, `docs/product/SESSION_STATE.md`, `testing/**` scenario files | code |
| QA | `testing/results/<date>/Q<n>-*/`, `testing/QA_SESSION_STATE.md` | all code |

Never edited by any build lane: `e2e/acceptance/**` (C3, contract-lock), `.github/**`, `.ai-org/**`, `CODEOWNERS` (A6). Pin updates for locked tests go through a contract PR (see `docs/product/fb19-founder-comments/LOCKED-PIN-UPDATES-*.md`; e.g. wizard headings, the "Post" tab name, "Next" button).

## 5. Collision risks and single owners

| File | Why it collides | Single owner | Rule for others |
|---|---|---|---|
| `App.tsx` (585 lines) | mounts header, menu, Today, wizard gate, sign-out dock, trials host, release row, footer | W1 owns all edits in the first wave. After W1 merges, an edit by another lane is allowed only through the integrator, one PR at a time, with a rebase by merge first. W5 gets the Home-gate lines; W3 the wizard-gate lines, in separate waves | other lanes send the needed change as a one-paragraph request to the owner, or make the logic live in their own folder and expose one prop/hook so `App.tsx` changes by one line |
| `src/today/TodayTop.tsx` (285 lines) | mounts HomeGreeting, PersonaSettings (W4) and the personal space top, homeEditing store | W5 | W4 changes `PersonaSettings.tsx` only; the hand-off prop stays `onEditingChange`; W5 adjusts the mount line after W4 merges |
| `src/auth/AuthGate.tsx` (331 lines) | sign-in, sign-up, check-email, invite, Google, location, wizard hand-off | W2 | W1 touches only the shared header it renders (a single `Page` swap, agreed with W2 before W1 merges) |
| `src/onboarding/SetupWizard.tsx` + `SetupSteps.tsx` | whole wizard | W3 | W1 supplies header and FieldError; W2 supplies deferred invite token via `src/auth/deepLink.ts` only |
| `src/ui/*` shared header and FieldError | every screen imports them | W1 | no other lane edits; others import. Header API frozen at W1 merge |
| `src/identity/strings.ts` | shared copy keys | each lane adds only its own key prefix (W4 `persona.*`) | append-only, merge conflicts resolved by the integrator |
| `src/config.ts` | constants | W1 | add new constants only via W1; W3 uses `SUBJECT_LIMIT` |
| `package.json`, `vitest` and `playwright` configs, `docs/MASTER_INDEX.md` | shared | integrator (orchestrator) | no lane edits except W7 for MASTER_INDEX rows |
| `supabase/migrations`, `supabase/candidates` | numbering | W3 only (additive, one candidate for the onboarding step and the lookup); latest migration seen: `202612051610_observation_other_child_guard.sql` | other lanes need no SQL |
| `docs/product/SESSION_STATE.md` | every lane wants to update it | orchestrator (W7 on its behalf) | lanes report checkpoint text to the orchestrator in their PR description |

## 6. Gates and verification

- Gate G-ONB (brief): S01, S02, S04-S31 pass with real-run evidence; 66 threads each have a ledger status; CI green; before/after screenshots for every changed screen; a fresh independent reviewer verdict per workstream (C6); founder walk-through. NOT RUN honestly: real phone, Safari, Android, screen reader, Google sign-in without credentials.
- Each lane: tests first (shown failing then passing, C1), `npm run check` before commit and PR (A9), `npm run check:docs` 0 problems, merge into `MM/development` by PR, then post-merge `npm run check`.
- Re-list the Vercel threads at every gate and update `COMMENT_LEDGER.md` (statuses there are code-read, not run).

## 7. Not verified here (Unknown)

- Starting SHAs for the `onb/*` branches (created later).
- Whether #707 and #436 are mergeable or stale; contents of `docs/consolidation-pass2`, `qa/evidence-archive`, `qa/reports`.
- The exact count of active AI branches against the cap of five.
- Behaviour in a browser: no app run was done for this register or the ledger.
