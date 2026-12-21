# FB16 UX: onboarding after sign-up (founder review of 17 Dec 2026, preview of MM/development @cfd8cd0)

Lane: UX build (Dev + UI/UX). Parent `v4plus/development` @3b755fe1. AI-drafted, **not separately approved**; every choice is PROVISIONAL (A5) with the recommended option marked. Builds on S3 (lean profile: `src/onboarding/profile.ts`, table `coach_profile`, `save_coach_profile`) and S4 (spaces, links, invites). Nothing there is rebuilt.

## 1. What changes for the user (plain)
Sign-up lands on a short guided set-up with three milestones fixed at the top: **Your profile, Your academy, Classes**. Each Next moves to the next screen. No "workspace" word, no address, no justification line under gender, errors under the field.

## 2. Decisions (one line each; options in section 3)
| ID | Decision (RECOMMENDED = built) |
|---|---|
| UX-D1 | FB19 C30 mobile stack: safe area, a header row (Back arrow left, "Step 2 of 3 · 1 step to go" right; last: "Step 3 of 3 · last step"), the 3-step bar with 20px side padding and 12-14px above and below, the title, a scrolling body and a sticky Next button bottom right. Pure model `src/onboarding/steps.ts`. |
| UX-D2 | Role first on step 1 under one "I am" label: chips "Teacher / Coach" / "Academy Owner" / "Both" (FB19 C02; the teacher radio keeps "I am a teacher" in its accessible name because a locked acceptance spec clicks it). teacher = HT (no review), owner = AO, both = AO who also teaches. Every role still creates one own space (the existing academy row, S4-D1), so no existing role, table or screen changes; the choice is stored additively (`coach_profile.role_kind`). Owners and both see the "Invite a coach" card already built in S4b-UI. |
| UX-D3 | Subjects: minimum 1; teacher maximum 3; owner/both maximum 10 (same cap as invites). Fourth pick is refused with an inline message. `src/onboarding/role.ts`. |
| UX-D4 | Subjects in at most 2 rows: a three-row grid that scrolls sideways with a visible scroll bar underneath (FB19 C06a), smaller chips (height 34, font 12). Last chip "Other" opens a "Your subject" box (FB19 C06b): the typed text counts as one of the 1 to 3 subjects, is stored as the code `other` (no migration; the database only keeps `[a-z_]` codes), names the first class when no listed subject is chosen and feeds the academy-name suggestions. |
| UX-D5 | FB19 C03: the "What students usually call you" field is removed from the wizard (UI only). `coach_profile.call_name` stays and is saved empty (null); names use the first name of Your name. May return in profile settings later. |
| UX-D6 | FB19 C04: Gender and its Male / Female bubbles sit on one line. Gender and Your name share one label style, fields aligned to one column width. The justification line under Gender is removed from the screen; the data-minimisation statement stays in the privacy notice/docs only (DPDP). |
| UX-D7 | Phone: country select (ISD) always India +91 by default (FB19 C05: the device locale is ignored; the chip reads "India +91 ▾" and the picker stays) plus a separate number field, `autocomplete="tel-national"`/`country-name`. Web cannot read the SIM, so the user picks from the platform's autofill suggestions; this is stated here and in the decision log, not on screen. E.164 stored additively (`phone_e164`); the legacy 10-digit `phone` column is filled only for India. |
| UX-D8 | Location: no button. The browser/device permission popup fires from the sign-up button and from sign-in when no earlier answer is stored (`askLocationOnce`); denied, unsupported or slow never blocks; the answer is remembered on the device so a refusal is not asked at every sign in; coarse (2 decimals) value is sent with the profile. "Once" means once per sign-in session on a device: every sign-out wipes the stored answer (so a shared phone keeps nothing of the previous person) and the next sign-in may ask again; the browser itself shows the popup only while its own permission is undecided. A person who already has an academy never keeps coordinates: they are replaced by an "asked" marker as soon as the app opens, and an answer that arrives later is stored the same way. The two call sites live in the sign-in screen (lane P236): this lane ships `askLocationOnce` / `takePendingLocation`. |
| UX-D9 | No address anywhere in onboarding (venue stays optional later, S4e). |
| UX-D10 | Step 2 "Your academy" opens with a heading that follows the role (FB19 C07): teacher "Your classes are almost set"; owner and both "You are almost there!". Name prefilled with the best suggestion built from every chosen subject (FB19 C08: 1 "Ajay’s Music Academy", 2 "Ajay’s Music & Dance Academy", 3 "Music, Dance and Chess Academy", 4 or more "Ajay’s Coaching Classes"); below it up to 5 suggestion bubbles (3 shown), editable. Then "Join an academy with an invite" (FB19 C09 phase 1) using the S4b invite flow: paste the whole WhatsApp message or just the link and the app picks the link out into the box; "Skip and continue" leaves the step; a person who arrived through an academy link finds the box already filled ("Invite found"). Opting out continues straight to step 3. Open question (not built): the founder asked to re-think this step because every role already owns a personal academy; phase 2 (link first, personal academy optional) needs a product decision. Class and batch names move to step 3. |
| UX-D11 | Step 3 "Classes": two equal cards, **Add a class** or **Add students**; either one finishes set-up and opens Home (both not required). The academy is created at the end of step 3 (so leaving halfway resumes at step 2, keeping S3's reopen behaviour). |
| UX-D12 | Errors: red text on a light-yellow background directly under the field, never a button-sized block. One shared `FieldError`. |
| UX-D13 | Copy: "Your teaching profile", "Your academy", "Classes"; the word "workspace" is removed from set-up screens. |

## 3. Options considered
- **Milestone bar**: (A) fixed top stepper with numbered dots and "N steps to go", recommended; (B) thin progress line only: weaker for "milestones"; (C) bottom tabs: wastes the thumb zone needed for Next.
- **Role**: (A) one radio group on step 1, recommended (the fewest screens, drives the subject cap on the same screen); (B) separate first screen: one more tap, no extra value.
- **Two-row subjects**: (A) two-row sideways grid, recommended; (B) dropdown with search: hides the choices; (C) wrap with smaller font: 16 chips need 3+ rows at 375px.
- **Name suggestions**: (A) fixed templates over first name + skill, recommended (pure, testable, no AI cost); (B) AI generated: paid/variable, not needed.
- **Phone/ISD**: (A) select + number with autofill hints, recommended; (B) single free-text field: the ambiguity the founder is removing.
- **Location**: (A) popup at Create account and Sign in, recommended (founder's words); (B) separate button (old S3): removed.
- **Link academy**: (A) paste/open invite link then return, recommended (reuses S4b token screen); (B) search academies by name: needs a public directory (parked, D3).

## 4. Name suggestion algorithm (pure, `nameSuggestions.ts`)
Input: call name (else first name), subject codes. Primary skill = first valid subject. Output up to 5, deduplicated, each at most 100 characters: `<Name>’s <Skill> Classes`, `<Name> <Skill> Academy`, `<Name> <Alias> Tuitions` (alias e.g. Art for Drawing; "Tuition Classes" when the subject is Tuition), `<Skill> with <Name>`, `<Name>’s <Skill> Studio`. Name is the first word, letters only, 30 characters max; a profanity or brand word is dropped and the neutral forms `My <Skill> Classes`, `<Skill> Academy`, `<Skill> Classes` are used. No subject, or only "general": no suggestions.

## 5. Data and compatibility
Additive candidate `supabase/candidates/202612171000_fb16_ux_profile_extras.sql` (3 nullable columns + `save_coach_profile_extras`; NOT APPLIED; apply by the integrator; the client falls back quietly when it is missing, as S3 does). Existing users who finished set-up see nothing new. An existing signed-in user mid set-up resumes at step 2 when a profile is saved, else step 1.

## 6. Acceptance (AI-drafted)
| ID | Criterion | Test |
|---|---|---|
| UX-ONB-01 | Three milestones with "N steps to go", forward/back, resume rule. | `tests/fb16-ux-onboarding.test.ts` |
| UX-ONB-02 | Subjects 1 to 3 for a teacher, up to 10 for owner/both; a fourth teacher pick refused; removing always allowed. | same |
| UX-ONB-03 | Name suggestions: Priya + Drawing examples, call name first, at most 5, no duplicates, no profanity or brands, 100 character cap. | same |
| UX-ONB-04 | Phone: device-region ISD default India, optional, autofill forms normalised, non-India stored as E.164 only. | same |
| UX-ONB-05 | Location asked once, remembered, never blocks (denied, throwing, broken storage). | same |
| UX-ONB-06 | Candidate: caller-only write, role/phone/subject-cap checks, anon refused, original function unchanged. | `tests/fb16-ux-profile-extras-candidate.test.ts` |
| UX-ONB-07 | Wizard (PR 2): three steps behind the gate; inline red-on-yellow errors under the field; save order profile, then academy at Finish; reopen at step 2; failed saves keep entries; the invite link is checked inline; no "workspace", address, gender justification or location button on screen. | `tests/component/SetupWizard.fb16ux.test.tsx` (17) |
| UX-ONB-08 | Layout at 375x667 and 1280x800: labels in one style, fields on one left edge, subjects in at most 2 rows, steps 2 and 3 without vertical scroll on a phone (step 1 fits at 375x667 with a few pixels spare; recorded as an annotation, not a failure on shorter screens). | `e2e/ux-onboarding.spec.ts`; screenshots in `docs/product/fb16-account-setup/ux-screens/` |

## 7. Locked tests that this PR breaks (C3, reported to P125)
`e2e/acceptance/login-academy-isolation|login-recovery|login-session-stability|login-signin-verification` pin the heading "Your academy, your way.", the button "Create my workspace" and the textboxes "Your name" and "Academy name" on ONE screen. The founder-requested `ai:contract` PR must change them to: step 1 heading **"Your teaching profile"** (replaces the old heading in every `expectNoWorkspace` and watch list), step buttons **"Next"** and **"Finish"**, the academy textbox **"Your academy name"** on step 2, and this order: radio "I am a teacher", textbox "Your name", radio "F", checkbox "Drawing", Next, (academy name) Next, radio "Add students", Finish. Class name and batch name appear only after choosing "Add a class". `e2e/auth.spec.ts` (not locked) is already updated here.

## 8. Known follow-ups (not in this PR)
- The "Signed in ... Opening your workspace" toast and the "Loading workspace" text belong to the shell lane (P236): the word "workspace" should go there too.
- The sign-up and sign-in screens call `askLocationOnce(deviceStorage)` (P236); until then the wizard asks once on its own when it opens.
- "Add students" starts a first class and opens Home, where the existing card offers the roster scan; a direct hand-off into the scan screen is a later step.
- A user who accepts an academy invite from step 2 stays in the wizard (the invite screen returns here); the academy appears for them after Finish.
- Apply `202612171000_fb16_ux_profile_extras.sql` on `parentplus-dev` (integrator); until then role and "what students call you" are not stored and the wizard still works.
