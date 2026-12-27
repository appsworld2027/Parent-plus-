# Onboarding v2: test plan

Status: AI-drafted, not separately approved. Written by an independent test author from the brief (founder plan 21 Dec 2026 and ADDENDUM 1; the addendum wins). No implementation code was read to design these scenarios.

Scenarios: `SCENARIOS.csv` in this folder (ONB-S01 to S31 from the brief, ONB-X01 to X25 added as gap cover). ONB-S03 is retired by the founder plan; its row is kept as NOT APPLICABLE so the ID is never reused. Each row names its requirement ids (ONB-R01 to R26), priority and automation target. All statuses are NOT RUN. Gate G-ONB needs S01, S02 and S04 to S31 to PASS with real-run evidence.

The same scenarios are in `testing/v4/REGISTER.csv` with kind `planned` and result `not run`. They are not kind `scenario` on purpose: `npm run check:v4-register` requires every `scenario` row to point at an existing test file, and none exists yet. When a lane writes the test, it changes the kind to `scenario`, fills `v4_test` and `spec_file`, and records a run under `testing/v4/runs/`.

## Where each scenario is tested
| Layer | Scenarios | What it proves |
|---|---|---|
| Unit (`tests/*.test.ts`, `testing/v4/unit/onboarding/`) | S02, S04, S05, S06, S07, S12 to S15, S17, S20, S25, S28, S30, X06, X07, X13, X17, X18, X22, X25 | Naming engine (1, 2, 3, 4+ subjects, possessives, initials, non-Latin, 60-char cap); subject limit constant; Other-chip rules; phone normalisation per country; invite parser (bare link, whole WhatsApp message, code, foreign domain, injected instructions, replay); draft expiry with a fake clock; mailto builder. |
| Component (`tests/component/*.test.tsx`) | S02, S06, S07, S11, S19, S20, S23, S31, X02, X06, X07, X08, X09, X10, X18, X19, X21 | FieldError wiring and wording, chip grid, counter, Back keeps values, password auto-hide, Paste button and denied clipboard, double-tap guard, RTL and long text, reduced motion, signed-out message. |
| E2E (Playwright under `e2e/` or `testing/v4/e2e/`; never `e2e/acceptance/**`) | S01, S08 to S11, S13 to S18, S21 to S24, S26, S29, S30, X01 to X05, X09, X11, X12, X14, X15, X20, X23, X24 | Full three-step journey, resume on a second clean browser profile, invite before sign-up, joined academy and Home gate, location denied, sign-out clears draft, back/forward, two tabs, offline, expired session, header and Back consistency. |
| Database (disposable DB, `testing/v4/db/`) | S10, S18, S21, S27, X11, X12, X14, X16, X25 | A coach cannot read another academy; a non-discoverable or private academy never appears in lookup, even for the exact name; lookup under 3 characters returns nothing and is rate limited; server onboarding step is owner-only and additive; invite token single use. |
| Accessibility | S19, S26, S29, X08, X09, X10 | FieldError is under the field, 4.5:1 contrast, linked by `aria-describedby`; keyboard order and focus; reduced motion. Automated part by component tests and axe in e2e; screen reader part is manual (see NOT RUN). |
| 320 px viewport | S26, X08, X21 | No sideways scroll, titles on one line, sticky Continue never hides the focused field, 200 percent text. |
| Before/after screenshots | every changed screen (S01 path, Step 1 to 3, Create account, invite card, Check your email, menu, Profile, Home) | One before (from `claude/fb19-integration`) and one after image per screen at 390 px and 320 px, saved under the run's `evidence/` folder and listed in the QA report (A15). |

## Evidence rules
- Statuses are exactly PASS, FAIL, BLOCKED, NOT APPLICABLE, NOT RUN, each non-PASS with a reason.
- A PASS needs a run folder `testing/v4/runs/<date>-ONB/results.csv` with the command, as the register check requires.
- The "Check your email" difference (S21, X12) must first be reproduced and its cause recorded; the test then asserts the deterministic outcome.
- Fictional data only. No real family or child data.

## Honest NOT RUN list (cannot be executed by AI here)
- Real phone (touch, notch, OS keyboard, large OS font): NOT RUN, no device. Emulation covers layout only.
- Safari and iOS WebKit behaviour (clipboard permission, safe-area insets, autofill): NOT RUN.
- Android device and Android Chrome (hardware Back, cutout insets): NOT RUN.
- Screen reader (VoiceOver, TalkBack, NVDA) announcement of FieldError: NOT RUN; automated checks only prove the `aria` wiring.
- Google sign-in end to end: BLOCKED until the founder supplies the credential through the secure form; button, flag and flow tests run against a stub only.
- Real location, real SIM country and real WhatsApp delivery of invites: NOT RUN; locale and mock only.
- Hosted verification on the Vercel preview of the integrated branch: NOT RUN until that branch exists.

## Open points to confirm at build time (Unknown)
- Subject limit constant name and location; academic-subject list used for "Tuitions": Unknown (decided in the build).
- Rate limit numbers for academy lookup and sign-up resend: Unknown (X13 and S27 assert behaviour, not the figure).
- Whether two links in one pasted message use the first or ask: Unknown (S13 says "defined"; build must pick and record).
