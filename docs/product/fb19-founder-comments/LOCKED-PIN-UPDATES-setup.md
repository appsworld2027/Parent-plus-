# FB19 locked-pin updates needed by the setup lane (for the integrator; contract PR, label `ai:contract`)

Nothing under `e2e/acceptance/**` was edited.

| File:line | Old pin | New pin | Why |
|---|---|---|---|
| `e2e/acceptance/login-academy-isolation.spec.ts:19` | `SETUP_STEP = /^(Your teaching profile\|Your personal academy is almost set\|Add your first class or students)$/` | `/^(Your teaching profile\|Your classes are almost set\|You are almost there!\|Add your first class or students)$/` | C07: the step 2 heading now depends on the role. The spec signs in as a teacher, so "Your classes are almost set" is what it will see. Until the contract PR lands, `setupShown` on step 2 fails and `setupGone` passes without proving anything (the old heading no longer exists). |

Kept compatible without a pin change: `login-academy-isolation.spec.ts:62,87` click `getByRole('radio', { name: 'I am a teacher' })`; the teacher radio's accessible name is "I am a teacher (Teacher / Coach)" and Playwright matches names by substring.

Executed on this branch (Playwright, local web server): 6 of 8 tests in `login-academy-isolation.spec.ts` pass; the 2 that fail are `AI-03 the app refuses spaces-only names ...` (line 132, fails at `setupShown`, line 153) and `AI-03 the app refuses a 101-character academy or owner name ...` (line 143). Both fail only on the `SETUP_STEP` heading above; the contract PR regex change fixes them.
