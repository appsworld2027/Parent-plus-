# Onboarding v2: decision log

Approval reference for every row: **founder chat 21 Dec 2026, "Gemini wins on conflicts"** (the Gemini addendum beats the Vercel comments). Status: APPROVED, AI-drafted, not separately approved; reversible unless marked. Requirements: [SPEC.md](SPEC.md).

## Settled: addendum A1 to A12
| ID | Decision | Replaces or settles |
|---|---|---|
| A1 | Nickname kept: "Display name (optional)", placeholder "e.g. Coach Priya" from the typed first name; empty means first name. | A comment asking to remove the nickname |
| A2 | Subjects: one wrapped grid, all visible, no sideways scroll; check mark on selected; "+ Other" opens a text box (2 to 30 characters, trimmed, no duplicates). | Horizontal chip rows |
| A3 | Subject limit 1 to 3 for every role (config constant). "Up to 3", then "1 of 3 selected"; unselected chips dim at 3. | Role-specific limits |
| A4 | Role label "Your role"; Teacher, Academy Owner, Both. | Earlier role wording |
| A5 | Gender optional; label above pills Male, Female, Prefer not to say; tap to clear; no justification text. | FB18 wording rows |
| A6 | Thin 3-segment progress bar and "Step n of 3", no stage labels; Back top-left; below the safe area. | Stage-labelled progress |
| A7 | Sticky full-width "Continue" (soft blur, hairline top edge, 48 px), disabled until valid. | Inline button |
| A8 | Step 2 heading "Name your academy"; helper "Shown to parents on invites and fees." only if the app really shows the name there; else say what is true. | "Your academy, your way" |
| A9 | Academy name: single line with clear (x), prefill "{First name}'s {Subject} Classes", "Suggestions" with 2 alternates, joining rules for 2, 3 and more than 3 subjects, 60 characters, first name = first word of 2 or more letters; no "Write your own" chip. | Create-academy form (1.1-F4) |
| A10 | Linking another academy inline on Step 2 ("Name, code, or link", Paste, Link, Linked, Unlink); invite card; calm expired and wrong-input line; Continue always available. | Separate join screens |
| A11 | Step 3 launchpad: two cards, no radio, no Skip, no Finish; 1 s check pulse; then Today. | Optional first-class screen |
| A12 | Drafts auto-save, per user, cleared on sign-out and completion, 24 h expiry; onboarding step also saved on the server (additive migration only). | Local-only drafts |

## Other settled decisions
| ID | Decision |
|---|---|
| D-ONB-13 | Home gate: Home opens only after at least one class, or at least one student, or a batch assigned through a linked academy. |
| D-ONB-14 | **"One academy per tutor" (pack decision 5) is REPLACED**: every coach has one own academy and may also join others (requirement 2.1-F1). Supersedes the 3 to 4 Dec 2026 founder directive wording and wave-4 task W4-T6 (guard against a second academy is now a guard against a second OWN academy). |
| D-ONB-15 | Academy lookup by name is allowed under guardrails (R26): discoverable only by the academy's choice (off by default), at least 3 characters, rate-limited, name and area only, private academy never shown even for an exact name, invite codes and links always work. This amends the pack's "no directory" statement: there is still no public directory, ratings or paid placement; a coach-side lookup exists for academies that opted in. |
| D-ONB-16 | Support: `SUPPORT_EMAIL` config constant = the founder's support address (Spngmm@gmail.com); mailto with prefilled subject and body (app version, platform, screen; never passwords or child data). |
| D-ONB-17 | Phone: default +91, country from the device locale (browsers cannot read the SIM), user can change. |
| D-ONB-18 | "Check your email" inconsistency: reproduce and PROVE the cause before fixing; make the path deterministic; explain in plain words. |
| D-ONB-19 | **Location prompt (founder's answer, 21 Dec):** "Allow location to fill in your area automatically. You can type it instead." Sign-up is never blocked if denied; coarse area only; consent recorded. |
| D-ONB-20 | Drafts message after sign-out becomes "You've signed out." |
| D-ONB-21 | Google sign-in: build the button, flow and tests behind a flag; the credential comes from the founder through the secure form only. |
| D-ONB-22 | Logo: the founder supplies the file; a text wordmark "Coach Plus" is used until then. |
| D-ONB-23 | Thread jU10G5FjfUYP (Home) and KQaIhN8SOLOq (Batch) were unclear and skipped by the founder on 21 Dec; A2tC5KvDAv3A is fine, no change. |
| D-ONB-24 | **DEV-ONB (recorded deviation from roadmap rules 1 and 5):** the onboarding views of prototype v4 are superseded; the build follows this spec, not the prototype. Approved by the founder's Vercel comment ids (W2 and W3 lists in the brief) and the founder chat instruction of 21 Dec. |
| D-ONB-25 | The founder's later rule (13 Dec 2026, no scheduled tasks, one in-session orchestrator) overrides the `create_trigger` successor wording of roadmap sections 7 and 10. |
| D-ONB-26 | **W2 finding ONB-R04 / ONB-S21 (why "Check your email" shows only sometimes).** Proved on the sign-up logic (`tests/auth-create-account-outcome.test.ts`): the auth service answers a sign-up four ways and the old code (`createAccount` in `src/auth/flows.ts`, sign-up branch of `AuthForm`) collapsed them into one "ok": (A) new address with e-mail confirmation OFF returns a session, so the session event jumps the app straight to the wizard; (B) new address with confirmation ON returns no session, so "Check your email"; (C) existing address with confirmation ON returns an obfuscated user (`identities: []`), so "Check your email" although no mail goes to anyone new; (D) existing address with confirmation OFF returns `user_already_exists`, which the code deliberately mapped to success, so "Check your email" again with nothing sent. A founder who tests with a fresh address (A) and then reuses it (D), or whose project setting changed between tests, sees both screens. Fix: `createAccount` now returns `next: "signed-in" or "check-email"` from the service answer; the screen follows it, and each path says why in plain words (`SIGNED_IN_WHY`, `CHECK_EMAIL_WHY`). **Unknown:** the live value of the hosted "Confirm email" setting on `parentplus-dev` at the time of the founder's test (DEBT-21 says OFF; it is a dashboard setting, not in `supabase/config.toml`, and not readable from the repository), so which of A or B the founder hit first is not proven; C and D are proven by the pure logic and by `e2e/easy-signup.spec.ts` and `e2e/acceptance/login-signup-password-rules.spec.ts` SU-08 for the neutral screen. | W2 (AI, provisional, reversible) |
| D-ONB-27 | **W2 R05 location:** the founder line is shown on Create account (and on Sign in only if this device never answered) before the tap; the tap triggers the browser prompt from `submit()`; a denial, a dismissal or no API records no consent and never blocks; an allow stores a 2-decimal area (about 1 km) plus `consentAt`. The stored value is wiped to the "asked" marker once the profile has used it (existing behaviour), so the consent time lives on the device only until then. **Unknown:** whether the profile table has a consent column (W3/W4 own saving the area); not added here. | W2 (AI, provisional) |
| D-ONB-28 | **W2 R01:** the locked confirm-password field stays on Create account (e2e/acceptance SU pins and `e2e/easy-signup.spec.ts` fill "Confirm password"); the password hint is now "At least 6 characters." under the field; the "To continue, ..." to-do line was removed from Create account (each problem shows under its own field). | W2 (AI, provisional) |

## Open items (founder only)
| ID | Item | Needed from | Until then |
|---|---|---|---|
| O-ONB-1 | Logo file | Founder supplies the file | Text wordmark |
| O-ONB-2 | Google OAuth credential | Founder, secure form only | Flag off; flow built and tested with a fake provider; "Google sign-in without credentials" stays NOT RUN |
| O-ONB-3 | Real-device checks (phone, Safari, Android, screen reader) | Founder walk-through | NOT RUN |
