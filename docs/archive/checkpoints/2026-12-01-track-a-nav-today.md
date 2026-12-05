# Checkpoint 2026-12-01 Track A: V3 navigation and Today

- Branch `ai/coach-v3-nav-today`; parent `origin/MM/development`; start SHA `1b7df9277f7cd2d4656af81975f382db0895ae95`.
- Purpose: Coach Plus V3 bottom navigation (Today, Schedule, Post, Students, Fees; Fees hidden for role Coach), V3 parity evidence, fix the floating + button covering the label, reserved slot for Track B's Parent messages item.
- Skills used: test-driven-development, verification-before-completion (see below), writing-plans (plan is this file plus GAPS.md; no separate plan file). Roles: Dev, Quinn.

## Done
1. UI parity evidence: `docs/product/coach-plus/ui-parity/{v3,current}/*.png` and `GAPS.md` (pushed first, commit 03c660f).
2. `src/ui/CoachBottomNav.tsx`: in-flow V3 bar, glyph tabs, `aria-current` (also `aria-selected`), `navTabsFor(role)`.
3. `App.tsx`: Profile and Listing are no longer tabs; both open from the menu screen ("Your account"). `data-testid parent-messages-slot` placeholder on Today for `CoachMessagesToday` (Track B, `src/messages/inboxToday.tsx`, wired by the controller).
4. Tests first, shown failing (5 of 5 red) then passing: `e2e/coach-v3-nav.spec.ts`; `tests/component/CoachBottomNav.test.tsx`. `e2e/prototype-visuals.spec.ts` VIS-02 nav now compares against the V3 prototype (Parent checks untouched). Non-locked specs renamed tab Feedback to Post.
5. `docs/product/coach-v3-nav-today/SCENARIOS.csv`, workbook `testing/workbooks/coach-v3-nav-today.xlsx`, FOUNDER_TEST_SCRIPT row 104 (number may need renumbering if another track also took 103).

## Not done (honest)
- Today stat tiles, next-class hero, bell/back/compass top bar, V3 heading size: PARTIAL/MISSING in GAPS.md. No screen is claimed MATCHED.
- Coach-role app view cannot be screenshotted (no Coach role in the app, K4 open).
- Screenshots of the new bar after the change were not re-captured into ui-parity/current (the capture spec still expects the old tab names); the e2e tests assert the DOM and layout instead.

## Open conflicts (kept as current behaviour)
K2/K3 Needs-you and overdue wording stay. Locked acceptance specs name tabs Feedback, Profile, Listing (login-session-stability, login-signout-change-password, provider-listing-publish, provider-profile-verification): they fail until a human-requested contract PR renames them. I did not edit e2e/acceptance.

## Verification (run in this worktree)
- `npm run check`: typecheck, unit and 292 component tests passed (final re-run after all edits: 1458 unit + 292 component passed).
- Playwright non-acceptance suite: 250 tests, 239 passed and 2 skipped before I fixed 9 specs that opened Profile/Listing as tabs or used "Feedback" (coach-page, foundation, provider-revoke); those 18 tests (with coach-v3-nav) pass after the fix. The rest was not re-run in full after that fix.
- Locked `e2e/acceptance`: 131 of 167 pass, 36 FAIL (login-session-stability 5, login-signout-change-password 6, provider-listing-publish 14, provider-profile-verification 11). Cause: they click tabs Feedback, Profile, Listing, which V3 removes. Not edited. A human-requested contract PR must rename these steps (Post, menu entries) before this branch can go to MM/development gate checks that include acceptance.
- Not run: Android/iOS device, export:android, export:web after the change.

## Update after Track B merge
- Merged origin/MM/development (Track B f9cf0a3); founder-script row renumbered to 104 (Track B keeps 103).
- CoachMessagesToday mounted in the Parent messages slot; tap opens the student's profile (RosterScreen got openStudentId/onStudentOpened). e2e/coach-today-messages.spec.ts MSG-T01..T04 red first (slot empty), then green.
- observations.spec.ts line 57: the "no notification/message call" check now ignores the read-only list_message_inbox call (intent unchanged: nothing is sent).
- Screenshots re-captured after the nav change (current/, before-nav/ holds the old ones); GAPS.md nav and Today rows updated.
- Results: npm run check 1482 unit + 303 component pass. Non-acceptance Playwright 251 pass, 2 skipped, 1 fail (observations.spec.ts:48, fixed afterwards; file re-run 10/10 pass). Locked acceptance not re-run (36 expected failures unchanged).

## Review fixes and contract change (founder-requested, 1 Dec 2026)
- K4 plainly: the app has one owner identity and no Coach role yet. CoachBottomNav receives role="Owner" explicitly; the Coach-role tab set (no Fees) is covered by unit tests only, not by any app screen.
- Founder script: rows ordered 103 (parent messages) then 104 (this feature), with sample data, empty case and failure case.
- observations.spec.ts:48 exclusion now ignores only read RPCs (`/rpc/list_*`); any other notification/message call still fails the test.
- MSG-T02 asserts the opened student's profile (profile-only control, name, no list button, Students tab current). Today error text colour changed to #FFB4AB for contrast on the dark card.
- Contract edit: only the 17 tab-navigation lines in 4 locked files, listed in docs/product/coach-v3-nav-today/CONTRACT_CHANGE.md.
- Results: e2e/acceptance 166 passed, 1 skipped, 0 failed (167); non-acceptance 252 passed, 2 skipped, 0 failed; npm run check 1482 unit (2 expected fail) + 303 component passed. Earlier 36/37 locked failures are gone. NOT RUN: device, export builds.
