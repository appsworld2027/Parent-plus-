# W1 locked-spec pins: updates needed

Run on 21 Dec 2026 against `onb/w1-foundations` (real Playwright, Chromium): `e2e/acceptance/login-signout-change-password.spec.ts`, `login-signup-password-rules.spec.ts`, `login-session-stability.spec.ts`, `login-academy-isolation.spec.ts`, `login-signin-verification.spec.ts`, `login-recovery.spec.ts`: 98 passed, 1 skipped (already skipped), 0 failed.

No exact `file:line` pin in `e2e/acceptance/**` is broken by W1, so there is nothing to update there.

Kept compatible on purpose:
- The header Back keeps the accessible name `Back` (login-session-stability.spec.ts:261, login-academy-isolation.spec.ts:60 and 169).
- `Back to sign in` stays a button on Create account and recovery (login-academy-isolation.spec.ts:176).
- Field errors stay `role=alert` (announced) under their field.
- The new sign-out sentence "You've signed out." still matches the success scan `/signed out|have been cleared|.../i` (login-signout-change-password.spec.ts:180); that scan only records success toasts, so the sentence is compatible.

Specs not run (not touched by W1): all others under `e2e/acceptance/`.
