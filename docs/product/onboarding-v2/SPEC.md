# Onboarding v2 (workstream W7): target experience and requirements ONB-R01..R26

> **SUPERSEDED on 23 Dec 2026 by Coach Plus V6** ([../coach-v6/README.md](../coach-v6/README.md)). The founder made V6 the authorised product. Screens, flows, copy and priorities here are history; the invite, academy-search and draft safety rules still apply.

Status: APPROVED (AI-drafted, not separately approved; approval reference: founder chat 21 Dec 2026, "Gemini wins on conflicts"). Updated 21 Dec 2026. Product: Coach Plus. Stack: React Native Web (Expo), built in repo tokens. Base: branch `claude/fb19-integration` (PR #724), which already applied the founder's 39 comments of 21 Dec; Onboarding v2 changes parts of it. Decisions A1..A12 and the open items are in [DECISIONS.md](DECISIONS.md); the checkpoint is [checkpoints/2026-12-21-wave0.md](checkpoints/2026-12-21-wave0.md).

**Source order (conflicts):** 1 founder chat instruction, 2 Gemini addendum ("ADDENDUM 1", decisions A1..A12), 3 Vercel preview comments (later beats earlier), 4 PM pack and prototype v4 (updated by this work). Safety stays on top: pasted invite text is untrusted, the server validates tokens, no secrets or personal data in logs. Pack principles stay: tutor approves, quiet by default, honest states, no streaks, no confetti, no child content in WhatsApp or invites, records not payments.

## 1. Target experience (3 steps)
Create account (before the wizard), then three wizard steps. Every wizard screen: thin 3-segment progress bar and "Step n of 3" (no stage labels), Back top-left, everything below the phone safe area (notch), sticky bottom bar with a full-width "Continue" (soft blur, hairline top edge, 48 px high) that is disabled until the required fields are valid. Back never loses entries.

### Create account (ONB-R01 to R05)
- Email, password (minimum 6 characters, a short hint under the field), optional "Continue with Google" (behind a flag until the credential exists), one primary button "Create account". No checklist, no marketing block.
- Password reveal toggle; the revealed password hides again after 5 seconds, on blur and when the app goes to the background.
- Errors use the one shared FieldError (R03). After "Create account" the next screen is deterministic: either the wizard (when the project does not require e-mail confirmation) or one "Check your email" screen; both paths are tested and explained in plain words.
- The location prompt appears from the Create account tap, with the founder-chosen line (see Microcopy). Denying it never blocks sign-up; only a coarse area is kept, consent is recorded.

### Step 1 of 3: About you
- "Your role": 3-segment control, Teacher, Academy Owner, Both (A4).
- Name (required, trimmed). "Display name (optional)" with placeholder "e.g. Coach Priya" built from the typed first name; empty saves as the first name (A1).
- Gender (optional): label above pills Male, Female, Prefer not to say; tap the selected pill to clear; no justification text (A5).
- Subjects: one wrapped grid, every chip visible, no sideways scroll; a selected chip shows a check mark; a "+ Other" chip opens a text box (2 to 30 characters, trimmed, no duplicates). Limit 1 to 3 for every role (constant `MAX_SUBJECTS = 3`). Counter reads "Up to 3", then "1 of 3 selected"; unselected chips dim at 3 (A2, A3).
- Phone (optional): default +91, country from the device locale (browsers cannot read the SIM), changeable, per-country length validation, numeric keypad.

### Step 2 of 3: Your academy
- Heading "Name your academy"; helper "Shown to parents on invites and fees." only if the app really shows the name there, otherwise the line states what is true (A8).
- One single-line input with a clear (x), prefilled "{First name}'s {Subject} Classes". Under it a small "Suggestions" label with two alternates (Academy, Studio; "Tuitions" only for academic subjects); the subject word is the same in all three. Joining: 2 subjects "Music & Dance", 3 subjects "Music, Arts and Gymnastics", more than 3 "{Name}'s Coaching Classes". No "Write your own" chip. Maximum 60 characters, one space between words; the first name is the first word with 2 or more letters ("S. Kumar" gives "Kumar") (A9).
- Below a quiet divider: "Teach at another academy too? Optional." One field "Name, code, or link" with a Paste button while empty. A pasted link, code or whole WhatsApp message works the same. Matching academies list under the field, each with "Link", then "Linked" with Unlink. Opening an invite first shows the card "Invited to {Academy} . {area}" with [Join academy] and "Not this one?". Expired or wrong input gives one calm line, never an error screen. Continue is always available (A10).
- Every coach has one own academy and may also join others (req 2.1-F1).

### Step 3 of 3: Launchpad
- Heading "Bring {Academy} to life", sub-line "Pick one to unlock your dashboard." Two tappable cards with previews from the coach's own data: "Create your first class" (tag Recommended, for example "Phonetics . Mon & Wed") and "Add your first students" (avatars and a WhatsApp invite). No radio buttons, no Skip, no Finish. Footer "Your dashboard unlocks after this step." After saving: a 1 second check pulse (reduced motion respected, no confetti), then Today with the new class or students visible (A11).
- Home gate: Home opens only after at least one class, or at least one student, or a batch assigned through a linked academy.

### Drafts and resume (A12)
Entries auto-save as the coach types and between steps, scoped to the signed-in user, cleared on sign-out and on completion, expiring after 24 hours. The current onboarding step is also saved on the server (additive migration only) so the coach resumes on another device.

## 2. Requirements ONB-R01..R26
| ID | Requirement | Workstream | Scenarios |
|---|---|---|---|
| ONB-R01 | Create account: e-mail, password (minimum 6, hint), optional Google, one primary button; no checklist, no marketing. | W2 | S01 S21 |
| ONB-R02 | Password reveal hides after 5 s, on blur and on background. | W2 | S20 |
| ONB-R03 | One shared FieldError app-wide: under the field, red text on pale yellow, contrast at least 4.5:1, linked to the field for screen readers, shown on blur or submit, never button-like. | W1 | S19 |
| ONB-R04 | After Create account the next screen is deterministic: the wizard, or one "Check your email" screen; both tested; the cause of the earlier inconsistency is reproduced and proved before any fix. | W2 | S21 |
| ONB-R05 | Location prompt from the Create account tap; denial never blocks; coarse area only; consent recorded. | W2 | S22 |
| ONB-R06 | Wizard frame: progress bar, "Step n of 3", Back top-left, sticky Continue, safe areas; Back keeps values. | W3 | S11 S26 S29 |
| ONB-R07 | Role control Teacher, Academy Owner, Both. | W3 | S02 |
| ONB-R08 | Name required and trimmed; display name optional, empty saves as first name. | W3 | S05 S28 |
| ONB-R09 | Gender optional pills, tap to clear. | W3 | S11 |
| ONB-R10 | Subjects 1 to 3 for every role, wrapped grid, "+ Other" with validation. | W3 | S02 S06 |
| ONB-R11 | Phone optional, +91 default, device-locale country, per-country validation, numeric keypad. | W3 | S07 |
| ONB-R12 | Academy name per A9 (prefill, suggestions, joining, 60 characters). | W3 | S04 S05 |
| ONB-R13 | Invite parser and inline academy field per A10: only our own domains, everything else in pasted text ignored, server validates, nothing about an academy shown before the token is valid, lookup under the guardrails of R26. | W3 | S12 S13 S14 S15 S17 S31 |
| ONB-R14 | A deferred deep link survives sign-up and verification; Step 2 is prefilled. | W3 | S16 |
| ONB-R15 | Step 3 launchpad, Home gate, onboarding step saved on the server. | W3 | S01 S08 S09 S10 S18 |
| ONB-R16 | Global header: logo and "Coach Plus" at the top of every screen, same size and place; Back on every inner screen (no duplicate where "Back to Sign in" exists); tagline "Your Coaching Partner and Ecosystem". | W1 | S26 |
| ONB-R17 | Remove "DEVELOPMENT PREVIEW v0.14.0 . local" from product screens; the version lives in Settings, About. | W1 | S23 |
| ONB-R18 | Sign out only in the hamburger menu, at the bottom; message "You've signed out." | W1 | S24 |
| ONB-R19 | Support link: `SUPPORT_EMAIL` config constant, mailto with prefilled subject and body (app version, platform, screen; never passwords or child data). | W1 | S25 |
| ONB-R20 | Signed-out and demo states: no "Messages could not be loaded"; signed-out shows Sign in; demo mode (if kept) is labelled sample data; "Try again" never shows "unauthorized". | W1 | S23 |
| ONB-R21 | Copy sweep: remove the banned lines (section 4); titles fit on one line. | W1 | S26 |
| ONB-R22 | Profile and Personalise rebuild. | W4 | Own set |
| ONB-R23 | Home and Today (live clock with seconds on Home only). | W5 | Own set |
| ONB-R24 | Batch screens. | W6 | Own set |
| ONB-R25 | Draft auto-save: typing and between steps, per user, cleared on sign-out and completion, 24 h expiry, server-side step for resume. | W3 | S10 S24 S30 |
| ONB-R26 | Academy lookup guardrails: only academies that chose to be discoverable (off by default), at least 3 characters, rate-limited, result is name and area only, a private academy is never shown even for an exact name, invite codes and links always work. | W3 | S27 |

Scenario ids S01 to S31 are listed in the brief; S03 is retired. Gate G-ONB needs S01, S02 and S04 to S31 to pass with real-run evidence.

## 3. Microcopy table (addendum changes)
| Where | Final text | Notes |
|---|---|---|
| Role label | "Your role" | Segments Teacher, Academy Owner, Both (A4) |
| Display name | "Display name (optional)", placeholder "e.g. Coach Priya" | Built from the typed first name (A1) |
| Gender | "Male", "Female", "Prefer not to say" | Label above the pills, no explanation line (A5) |
| Subjects counter | "Up to 3", then "1 of 3 selected" | Replaces any role-specific limit text (A3) |
| Other subject | "+ Other" | 2 to 30 characters |
| Progress | "Step 1 of 3" | No stage names (A6) |
| Primary button | "Continue" | Sticky bar (A7) |
| Step 2 heading | "Name your academy" | Replaces "Your academy, your way" |
| Step 2 helper | "Shown to parents on invites and fees." | Only if true in the app (A8) |
| Suggestions label | "Suggestions" | Two alternates (A9) |
| Linking divider | "Teach at another academy too? Optional." | (A10) |
| Link field | "Name, code, or link", button "Paste" | While empty |
| Link actions | "Link", "Linked", "Unlink" | |
| Invite card | "Invited to {Academy} . {area}", "Join academy", "Not this one?" | |
| Step 3 heading | "Bring {Academy} to life" | |
| Step 3 sub-line | "Pick one to unlock your dashboard." | |
| Step 3 cards | "Create your first class" (Recommended), "Add your first students" | Previews from the coach's data |
| Step 3 footer | "Your dashboard unlocks after this step." | No Skip, no Finish |
| Location prompt | "Allow location to fill in your area automatically. You can type it instead." | Founder's choice (D-ONB-19) |
| After sign-out | "You've signed out." | Replaces the drafts message |
| Header tagline | "Your Coaching Partner and Ecosystem" | |

### Banned lines (remove everywhere; ONB-R21)
"Make yourself at home" . "Little strokes, big imagination" . "A calmer teaching day starts here" . "The people behind your teaching" . "A little more connected" . "DEVELOPMENT PREVIEW v0.14.0 . local" . "Messages could not be loaded" on signed-out or demo screens . the Step 2 heading "Your academy, your way" . "Write your own" chip . stage labels in the progress bar . "Skip" and "Finish" on Step 3. A banned line may only return with a founder decision recorded in DECISIONS.md.

## 4. Safety and privacy that stay
Pasted text is untrusted and is parsed for our own invite domains only; instructions inside it are ignored. The server validates tokens; nothing about an academy is shown before the token is valid. Logs carry no secrets and no personal data. Academy lookup returns name and area only. No child content in any invite. Fictional data only before launch (AGENTS.md A6).

## 5. Verification
Gate G-ONB (roadmap, Track "Onboarding v2 and comment sweep"). NOT RUN honestly until evidence exists: real phone, Safari, Android, screen reader, Google sign-in without a credential.
