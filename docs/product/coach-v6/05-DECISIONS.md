# Coach Plus V6: decisions

Status: **APPROVED** for sections 1 to 3 (founder directive, 23 Dec 2026; rulings marked "ruling" were made by the Product Manager role to apply it). Section 4 is open.

## 1. The directive

23 Dec 2026, 08:38 IST, founder in chat: V6 is the authorised prototype; every pixel guides the real product, including images, characters, themes, features and positions; the journeys direct how personas see the app; earlier work is only pre-built modules; this prototype replaces all other decisions taken earlier.

**How it is applied (ruling)**
1. V6 shows it: build it as V6 shows it.
2. V6 has a defect in section 5: build the corrected version written there.
3. V6 is silent and the product cannot run safely without it (password recovery, errors, data deletion, consent, safety notes): keep the existing module, in V6's look, reached from Settings or in place.
4. V6 is silent and it is optional: keep the code, remove the entry point. Nothing is deleted.

## 2. What V6 replaces

| Earlier decision | Now |
|---|---|
| Prototypes v3, v4, V4+ and V5.1 as visual reference | V6 only |
| Onboarding v2 and its addendum (Gemini): role control, optional gender pills, launchpad as step 3, "Your dashboard unlocks after this step", no gate-skip | V6 steps: Profile, Academy, Classes, then building, page snapshot, Make it yours. The skip link is back. The academy naming, invite reading and academy search code are reused |
| Avatar never follows gender | Gender sets the starting avatar; the coach can change it |
| Coach photo on the profile | Illustrated character and avatars only |
| Theme document of 22 Dec: full-screen subject picture behind the app; loader that moves on by itself; 16 `TBP` requirements | No picture behind the app; the loader ends with a button; the service-layer parts live on as rules V6-R-34 to 40 |
| Class-actions document of 22 Dec: actions on the day | Actions on the tapped class (V6-R-21, V6-R-22) |
| Build plan of 23 Dec morning | [04-BUILD-PLAN.md](04-BUILD-PLAN.md) |
| No streaks (PRODUCT_MASTER C-01, streak part) | The coach's own weekly rhythm is shown. Children still get no scores or stars |
| Six accent colours on one dark base | 12 themes and 20 palettes, by subject |
| Coaches write their own page description and programme text | Library wording only (V6-R-43, V6-R-44); facts, lesson plans and feedback stay in the coach's words |

Not replaced: child privacy (A8), coach approval before anything is sent, no new paid service, fictional data until launch, additive database changes on `parentplus-dev` only, `main` by pull request.

## 3. Built features with no place in V6 (ruling: code stays, entry point goes)

Kept and reachable, because the product needs them: sign-in recovery and change password, download or delete my data, support cases, parent consent, safety notes for sport, assistant and owner permissions, conflict and offline handling.

Parked: holidays card, workshops and camps, monthly and academy reports, child report cards, class photos and portfolio, check-ins, trial-request board, attendance patterns, spotlight, home-practice cards, provider listing, language picker (V6 shows "Language: English").

Wave W0 checks this list against the running app and records any feature missed. Some of these are used by testers today, so they disappear from view only when the V6 screen that replaces them ships.

## 4. Open: the founder decides

Work starts without waiting; each has a safe default already in the plan.

| ID | Question | Recommendation (used until answered) | Needed by |
|---|---|---|---|
| OD-1 | V6 has one character per subject. What does a man who teaches drawing, or a woman who coaches football, see? | Two characters per subject, following the gender chosen. Until the art exists, that coach sees their illustrated avatar in the ring | W3 |
| OD-2 | The four characters are tiny cut-outs and Rahul has no face. Can you share the original full-size pictures? | Yes, please attach the originals you generated. The build uses the current ones until then | W2 |
| OD-3 | Your rule of 22 Dec includes a make-up class and the V6 hint mentions it, but the V6 action list does not have it | Add "Arrange a make-up class" as the fifth action | W4 |
| OD-4 | Is the parked list in section 3 right? | Yes | W3 |
| OD-5 | The invited path verifies a phone number by code. Text messages cost money and you set no budget | Skip the code: the private invite link plus the coach's own sign-in proves who they are | W2 |
| OD-6 | On one phone, tapping a class both selects it and opens it (V6 shows these on two phones) | Tap selects it and shows its actions; the arrow opens the class | W4 |
| OD-7 | Three details V6 does not show: can a past class be cancelled, does Cancel mean one date or all, does adding a class on an empty day repeat every week | Past classes cannot be cancelled. Cancel means this date only. A class added in Classes repeats weekly, like the rest of the week | W4 |

## 5. Fix while building (do not copy these)

| ID | Wave | What is wrong in the prototype |
|---|---|---|
| V6-FIX-01 | W3 | Hero tiles: the right-hand two tiles (Record Feedback, Try this today) are cut off at every text size and subject |
| V6-FIX-02 | W3 | Football roadmap band: the button text is white on white and cannot be read |
| V6-FIX-03 | W3 | Stage 6: the next-class band says "choose a course" although the course is set |
| V6-FIX-04 | W4 | Classes hint promises a make-up but the action list has none (OD-3) |
| V6-FIX-05 | W2 | The coach character does not change with the chosen gender or avatar (OD-1) |
| V6-FIX-06 | W6 | WhatsApp kit and cards use the default avatar, so coach Rahul shows a long-haired woman |
| V6-FIX-07 | W6 | Parent page opened from a link shows two browser address bars |
| V6-FIX-08 | W4 | Prepare: the help card text touches the card edge |
| V6-FIX-09 | W4 | Time format differs: "4 – 5 PM" and "4:00 – 5 PM" |
| V6-FIX-10 | W6 | Football pictures: hard dark strip on the right, no face, poster picture cut at the top (OD-2) |
| V6-FIX-11 | W3 | Fixed sample values to compute for real: next class is always Monday, rhythm counts, dates, fees, "Mon · Wed · Fri" on page and card |
| V6-FIX-12 | W4 | Provide feedback, Broadcast, Cancel and Reschedule only show a confirmation; each needs its real flow |
| V6-FIX-13 | W2 | Welcome: headline and line of text sit under the dark fade and are hard to read; text must sit above it |
| V6-FIX-14 | W1 | Football Purple palette: main button text contrast is 3.96 to 1; it needs at least 4.5 to 1 |
