# W2 (onb/w2-signup) locked-spec pins: updates needed

Run on 21 Dec 2026 against `onb/w2-signup` on a dev server started on port 18091 (real Playwright, Chromium, `PLAYWRIGHT_BASE_URL`): `e2e/acceptance/login-signup-password-rules.spec.ts`, `login-signin-verification.spec.ts`, `login-recovery.spec.ts`, `login-signout-change-password.spec.ts`, `login-session-stability.spec.ts`, `login-academy-isolation.spec.ts`, plus `e2e/easy-signup.spec.ts`, `workspace-entry.spec.ts`, `auth.spec.ts`, `coach-today-messages.spec.ts`: 122 passed, 1 skipped (already skipped), 1 failed.

The one failure is `login-session-stability.spec.ts:317` (SS-12, production build has no developer preview button). It uses `PLAYWRIGHT_BASE_URL` when set, and the dev server used for this run has `EXPO_PUBLIC_DEV_PREVIEW=1`, so it saw the preview button. This is a run-setup artifact, not a W2 change: NOT RUN properly (needs its own production export, which was not run on a busy shared machine).

No exact `file:line` pin in `e2e/acceptance/**` is broken by W2, so no pin update is needed.

Kept compatible on purpose:
- Heading `Check your email` and the M07 sentence (`login-signup-password-rules.spec.ts:26`, `:125-126`, `:138`) are unchanged; the plain-words explanation is an extra paragraph (`CHECK_EMAIL_WHY`), so SU-01, SU-08 (existing and new address give the same screen) still hold.
- `Confirm password` stays on Create account (the SU specs and `e2e/easy-signup.spec.ts` fill it). The brief's "email, password" list is met without removing it; if the founder wants it removed, the SU pins that fill it must change first.
- `Show password` / `Hide password` eye button names are unchanged (SU-11, `:310-362`); the reveal now also hides on blur and in the background, which those pins do not forbid.
- Heading `Create your account` (`e2e/workspace-entry.spec.ts:10`, `:16`, not locked) is unchanged.

Not pinned but changed (non-locked tests updated): hint text `Use at least 6 characters.` to `At least 6 characters.` (`tests/component/AuthGate.ux.test.tsx`, `AuthGate.p101.test.tsx`), the removed Create account to-do line `To continue, ...` (`AuthGate.ux.test.tsx`), and the signed-out Today card no longer says `Messages could not be loaded` (`tests/component/CoachMessagesToday.test.tsx`).
