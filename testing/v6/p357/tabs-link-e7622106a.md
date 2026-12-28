# `v6.6/tabs-link` at e7622106a against 0980bdac9 (QA-DEF-15035): MERGE

P357, 28 Dec 2026. Four files changed.

**The fault is gone, seen with two real tabs.** Shared sign-in, as in the preview: a reset link open with typed words, sign-out through Settings in another tab, then Save or Cancel. (P353's own test removes the stored sign-in by hand.)
- The page and the typed words stay after the sign-out, for both.
- Save: the password is sent, then the sign-in form, with "Your new password was saved. Other devices will need to sign in again."
- Cancel: Welcome, no error. The left-over keys of a sign-in request do not matter. The register said that Cancel stayed on the page; it did not here, in two runs.
- When the sign-in cannot be read (no connection), nothing is thrown away; a component test holds this.

## Findings, both LOW, neither holds the merge
1. `src/auth/AuthProvider.tsx`, `letGo`: a normal sign-out also clears three things that belong to this one tab: the feedback journey, `parentplus.family-child.v1` and the pending location. `letGo` does not. The first two are checked for their owner before use. The location is not (`src/onboarding/location.ts:36`, `takePendingLocation`): the next person who sets up an account in this same tab could get the rough location of the one before. It needs an unfinished set-up, a reset link in that same tab, and a sign-out elsewhere, so LOW, but please repair it next: the same three lines in `letGo`. By reading, not reproduced.
2. `saveNewPassword`: whether somebody is signed in is read before the two requests to the server. If somebody signs in in another tab during them, this tab still shows the sign-in form until it is loaded again. Repair: read once more before `letGo`. By reading.

Note: the message stays 2.3 seconds, as every V6 toast does.

## Ran
Typecheck clean; 183 component tests (`AuthProvider`, `AuthGate`); 19 browser tests (`password.spec.ts`, sign-in per tab); my two-tab test, 4 cases (temporary, not kept). All pass.
NOT RUN: Safari, a real phone, the hosted sign-in service, the full suites, `password.spec.ts` with the shared sign-in, the parent's app.

---

# Second reading, a299e0f78: MERGE, no findings

Both LOW points are repaired. One `emptyTab()` now serves a sign-out and `letGo`, so the pending location, the child and the journey go, and the typed week too, which I had not named. Before letting go, the sign-in is read once more: whoever signed in meanwhile gets the tab.
The two new tests fail with the provider of e7622106a and pass here. Typecheck clean; 185 component tests (`AuthProvider`, `AuthGate`) and the browser tests of `password.spec.ts` and `look-signout.spec.ts` pass. It joins with check-step-2 fa3b3e421 without a conflict.
NOT RUN by me: the shared sign-in and the locked specs on this commit (P353 reports them passed), Safari, a real phone, the hosted sign-in service.
