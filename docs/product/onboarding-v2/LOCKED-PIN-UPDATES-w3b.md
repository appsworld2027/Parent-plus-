# W3b locked-spec pins: updates needed (Step 3 Launchpad + Home gate)

Run on 21 Dec 2026 on `onb/w3b-launchpad` (base `claude/fb19-integration` at `11cf33a83`), real Playwright (Chromium, fixture backend): `npx playwright test e2e/acceptance`: **145 passed, 1 skipped, 8 failed**. Of the 8, `coach-needs-you.spec.ts:58` (AC-01) was a first-request timeout (`page.goto`) and passed on rerun, so **7 real pins are broken by design**. Nothing under `e2e/acceptance/**` or `.github/**` was edited; these need a founder-asked contract PR (label `ai:contract`).

Why: Step 3 is no longer two radio cards plus Finish. Leaving Step 2 creates the academy and the Launchpad (two direct-tap cards, no radio, no Skip, no Finish) opens; Home stays closed until the coach saves a class or students (D-ONB-26, D-ONB-27).

| Pin | What it expects now | What the build does | Suggested update |
|---|---|---|---|
| `login-academy-isolation.spec.ts:17` `CREATE = /^(Next\|Finish)$/` | Step 3 has a Finish button | Step 2 `Next` creates the academy; no Finish exists | Keep `Next`; drop `Finish` |
| `login-academy-isolation.spec.ts:19` `SETUP_STEP` heading list | `Add your first class or students` is step 3 | Step 3 heading is `Bring {Academy} to life` | Replace that alternative with `/^Bring .* to life$/` |
| `login-academy-isolation.spec.ts:76` `getByRole('radio', { name: 'Add a class' })` (inside `fill()`) | radio on Step 3 | direct-tap button `Create your first class`, Save class, then a 1 s pulse, then Today | Click the button, fill `Class name`, press `Save class`, wait for the `Today` tab |
| AI-02 (`:97`), AI-03 (`:115`, `:124`, `:143`), AI-04 (`:159`, `:183`) | all six time out in `fill()` waiting for the Step 3 radio `Add a class` or a refusal alert | create happens on the Step 2 `Next` (a failure shows M15 under the academy name on Step 2 with the entries kept); a valid name opens the Launchpad, so neither the radio nor an alert appears | Make `fill()` wait for the Launchpad heading (or the refusal alert) after Step 2 `Next`; assert M15 and the retry on Step 2; the `:166` heading `Add your first class or students` becomes the Step 2 heading `Your classes are almost set` (until the W3 lane renames it) |
| `login-signout-change-password.spec.ts:444` SO-07 | coach B signs in with an empty roster and sees Today, Students, Fees tabs | the gate shows Step 3 for an own academy with no class and no student | Give coach B's fixture server one class (or answer `coach_onboarding_get` with `done`) |

`e2e/support/backend.ts` (not locked) was extended: `/rpc/coach_onboarding_get|set` with state in `sessionStorage`; a fixture academy counts as an onboarded coach (`done`) unless the spec passes `onboardingStep`. This keeps the 74 `academy: true` and `readyClass` call sites that do not care about onboarding on Home.
