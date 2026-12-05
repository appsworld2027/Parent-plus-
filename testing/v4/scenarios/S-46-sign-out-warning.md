# S-46 Sign-out warning and sign out everywhere (CP-A4) - PARTIAL
Source: 05-scenarios.md S-46; prototype `A.signout`, M19, `A.expire`. Tests: `testing/v4/unit/auth/S-46-sign-out-warning.test.ts`.
Fixtures: 2 unsent attendance drafts, 1 unsent observation draft (fictional batch "Batch A sample").
## Given / When / Then (in scope)
1. Given no unsent items, when signing out of this device, then no warning; sign out proceeds.
2. Given unsent items, when signing out of this device, then a warning lists them ("2 unsent attendance drafts", "1 unsent observation draft") and offers Keep editing / Remove drafts and sign out.
3. Given an unreadable draft store, then the cautious warning shows (unknown count).
4. Given Sign out of all devices, then M19 "Sign out of all devices? You will need to sign in again everywhere. Unsent drafts on this device will be removed." needs confirmation; cancel changes nothing; confirm signs out with global scope.
5. Given sign out everywhere offline, then it fails with a clear message and the session stays (prototype: needs network).
## DEFERRED GAP (voice lane)
"Unsent drafts stay locked to that coach up to 7 days" after the session ends (prototype `A.expire`, also another coach signing in on the same device must not see them) belongs to the voice/drafts lane. Not built or tested here: NOT RUN.
