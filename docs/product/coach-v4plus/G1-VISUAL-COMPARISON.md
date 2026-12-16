# G+1 blocker B4: V4+ app screens compared with the V4+ prototype

**Status:** QA evidence for the W2 gate (G+1), lane QA-E2E (P141), 15 Dec 2026. Fictional data; local stack; personalised space flag on. Not a requirement: the requirements stay in [03-MODULE-SPECS.md](03-MODULE-SPECS.md) and the UI reference stays the [V4+ prototype](prototype/README.md). This file records every difference found so the build lanes and the gate reviewer can decide what to fix and what to accept (record accepted differences in [05-DECISIONS.md](05-DECISIONS.md)).

## Method
- **App:** root `v4plus/development` @ 7eb23d07 plus #466, served locally by `testing/v4plus/e2e/playwright.config.ts`, with the fictional coaches in `testing/v4plus/e2e/fixtures/coaches.ts` (Ananya drawing, Neha phonetics, Arjun gymnastics), browser clock fixed (Monday 12:00 IST; the urgent pair at Tuesday 19:30 IST after two unmarked classes).
- **Prototype:** `prototype/coach-plus-prototype-v4plus.html`, same persona (0 Ananya, 1 Neha, 2 Arjun), lifecycle stage and screen (`#persona`, `#stages`, `#index`).
- **Capture:** `testing/v4plus/e2e/visual-compare.e2e.ts` asserts each pair renders and, with `V4PLUS_E2E_SHOTS=<dir>`, writes the screenshots (app viewport 390/1024/1500 × 1400 high; prototype phone pane plus the studio page at 390/1024/1500) and both screens' visible text. Rerun: `V4PLUS_E2E_SHOTS=testing/v4plus/e2e/evidence/visual npx playwright test -c testing/v4plus/e2e/playwright.config.ts visual-compare` (text dumps are not committed).
- **Review:** an independent visual reviewer (a fresh agent that did not build the screens) compared text and images pair by pair; P141 verified the High items against the text dumps and corrected three rows (noted at the end).

## Evidence (screenshots)
| Pair | App | Prototype |
|---|---|---|
| VIS-01-ananya-today | [390](../../../testing/v4plus/e2e/evidence/visual/VIS-01-ananya-today--app-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-01-ananya-today--app-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-01-ananya-today--app-1500.jpg) | [phone](../../../testing/v4plus/e2e/evidence/visual/VIS-01-ananya-today--proto-phone.jpg) · [390](../../../testing/v4plus/e2e/evidence/visual/VIS-01-ananya-today--proto-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-01-ananya-today--proto-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-01-ananya-today--proto-1500.jpg) |
| VIS-02-neha-today | [390](../../../testing/v4plus/e2e/evidence/visual/VIS-02-neha-today--app-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-02-neha-today--app-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-02-neha-today--app-1500.jpg) | [phone](../../../testing/v4plus/e2e/evidence/visual/VIS-02-neha-today--proto-phone.jpg) · [390](../../../testing/v4plus/e2e/evidence/visual/VIS-02-neha-today--proto-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-02-neha-today--proto-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-02-neha-today--proto-1500.jpg) |
| VIS-03-arjun-today | [390](../../../testing/v4plus/e2e/evidence/visual/VIS-03-arjun-today--app-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-03-arjun-today--app-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-03-arjun-today--app-1500.jpg) | [phone](../../../testing/v4plus/e2e/evidence/visual/VIS-03-arjun-today--proto-phone.jpg) · [390](../../../testing/v4plus/e2e/evidence/visual/VIS-03-arjun-today--proto-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-03-arjun-today--proto-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-03-arjun-today--proto-1500.jpg) |
| VIS-04-arjun-urgent | [390](../../../testing/v4plus/e2e/evidence/visual/VIS-04-arjun-urgent--app-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-04-arjun-urgent--app-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-04-arjun-urgent--app-1500.jpg) | [phone](../../../testing/v4plus/e2e/evidence/visual/VIS-04-arjun-urgent--proto-phone.jpg) · [390](../../../testing/v4plus/e2e/evidence/visual/VIS-04-arjun-urgent--proto-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-04-arjun-urgent--proto-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-04-arjun-urgent--proto-1500.jpg) |
| VIS-05-ananya-plan | [390](../../../testing/v4plus/e2e/evidence/visual/VIS-05-ananya-plan--app-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-05-ananya-plan--app-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-05-ananya-plan--app-1500.jpg) | [phone](../../../testing/v4plus/e2e/evidence/visual/VIS-05-ananya-plan--proto-phone.jpg) · [390](../../../testing/v4plus/e2e/evidence/visual/VIS-05-ananya-plan--proto-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-05-ananya-plan--proto-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-05-ananya-plan--proto-1500.jpg) |
| VIS-06-ananya-try-this | [390](../../../testing/v4plus/e2e/evidence/visual/VIS-06-ananya-try-this--app-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-06-ananya-try-this--app-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-06-ananya-try-this--app-1500.jpg) | [phone](../../../testing/v4plus/e2e/evidence/visual/VIS-06-ananya-try-this--proto-phone.jpg) · [390](../../../testing/v4plus/e2e/evidence/visual/VIS-06-ananya-try-this--proto-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-06-ananya-try-this--proto-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-06-ananya-try-this--proto-1500.jpg) |
| VIS-07-ananya-roadmap | [390](../../../testing/v4plus/e2e/evidence/visual/VIS-07-ananya-roadmap--app-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-07-ananya-roadmap--app-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-07-ananya-roadmap--app-1500.jpg) | [phone](../../../testing/v4plus/e2e/evidence/visual/VIS-07-ananya-roadmap--proto-phone.jpg) · [390](../../../testing/v4plus/e2e/evidence/visual/VIS-07-ananya-roadmap--proto-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-07-ananya-roadmap--proto-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-07-ananya-roadmap--proto-1500.jpg) |
| VIS-08-ananya-glance | [390](../../../testing/v4plus/e2e/evidence/visual/VIS-08-ananya-glance--app-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-08-ananya-glance--app-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-08-ananya-glance--app-1500.jpg) | [phone](../../../testing/v4plus/e2e/evidence/visual/VIS-08-ananya-glance--proto-phone.jpg) · [390](../../../testing/v4plus/e2e/evidence/visual/VIS-08-ananya-glance--proto-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-08-ananya-glance--proto-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-08-ananya-glance--proto-1500.jpg) |
| VIS-09-ananya-settings | [390](../../../testing/v4plus/e2e/evidence/visual/VIS-09-ananya-settings--app-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-09-ananya-settings--app-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-09-ananya-settings--app-1500.jpg) | [phone](../../../testing/v4plus/e2e/evidence/visual/VIS-09-ananya-settings--proto-phone.jpg) · [390](../../../testing/v4plus/e2e/evidence/visual/VIS-09-ananya-settings--proto-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-09-ananya-settings--proto-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-09-ananya-settings--proto-1500.jpg) |
| VIS-10-arjun-plan-gated | [390](../../../testing/v4plus/e2e/evidence/visual/VIS-10-arjun-plan-gated--app-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-10-arjun-plan-gated--app-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-10-arjun-plan-gated--app-1500.jpg) | [phone](../../../testing/v4plus/e2e/evidence/visual/VIS-10-arjun-plan-gated--proto-phone.jpg) · [390](../../../testing/v4plus/e2e/evidence/visual/VIS-10-arjun-plan-gated--proto-390.jpg) · [1024](../../../testing/v4plus/e2e/evidence/visual/VIS-10-arjun-plan-gated--proto-1024.jpg) · [1500](../../../testing/v4plus/e2e/evidence/visual/VIS-10-arjun-plan-gated--proto-1500.jpg) |

## High-severity differences (summary)
- **VIS-01 #4 Avatar**: app: Face with almost no hair (short dark cap), circle backdrop, flat; reads as not female presentation (spec 2.04 avatar / 2.08)
- **VIS-01 #12 Glance card**: app: "A little look at your coaching world / Your week, month and year" with no stats inline (spec 5.x)
- **VIS-02 #3 Avatar**: app: Short hair, no visible female presentation, "Ad"-like card (spec 2.04)
- **VIS-04 #1 Urgent card**: app: Gold-bordered single line "Mark attendance for 2 classes"; no icon, no sub-line, no arrow (spec 3.14)
- **VIS-05 #8 Actions**: app: Use this plan · Another idea (Reuse missing) (spec 11.x)
- **VIS-06 #1 Idea shown**: app: "Drawing · 5 minutes / Draw the sound" (a drawing-pack idea, but not the one on the Today card, which says "Texture rubbing hunt · 10 MIN") (spec 3.05 (the card opens its idea))
- **VIS-07 #4 Holiday**: app: "Friday, 25 Dec · 16:00 / Open session plan" listed as normal (spec 13.x / 5.x holiday)
- **VIS-07 #8 Actions**: app: Approve my roadmap only (spec 13.x)
- **VIS-08 #3 Time estimate**: app: absent (spec 5.x)
- **VIS-08 #4 Milestones**: app: absent (spec 5.07)
- **VIS-09 #1 Placement**: app: Rendered inside Today: "Good afternoon / Monday, 14 Dec", full-width "Back" button, then panel; whole V4 Today stack continues below (spec 2.10)
- **VIS-09 #2 Avatar preview**: app: absent (spec 2.08)
- **VIS-09 #3 Rows**: app: Display name, Subject, Coach type, Avatar, Theme, Language (6); missing Specialisation, Style, Also teaches, Age group, Teaching mode; "Profession" → "Subject" (spec 1.10 / 2.10)
- **VIS-09 #6 Controls**: app: Avatar presentation, Prop (brush/palette/easel/pencil), Theme (6 swatches), Coach type (5 options); missing Skin tone, Teaching style, Language, Also teaches (spec 2.08 / 2.10)
- **VIS-10 #3 Equipment**: app: open floor space, mats, cones, floor tape, beanbags, soft ball (no Low beam/Trampoline/Spotter; lower case) (spec P12 safety)
- **VIS-10 #9 Actions**: app: Reuse missing (spec 11.x)

## High triage (P162, 15 Dec 2026)
| Item | Verdict | Action |
|---|---|---|
| VIS-01 #4, VIS-02 #3 Avatar not female-presenting | By design | Avatar style defaults to neutral: appearance never follows gender (ARCHITECTURE section 12); the coach picks style and prop in "Make it yours". Logged D-V4P-P162-01. |
| VIS-01 #12, VIS-08 #3 Glance without numbers | Real, fixed | Teaser reads "3 batches · 9 weekly classes · about 39 a month" (`src/experience/registry.ts`, `today-discovery.test.ts`). |
| VIS-08 #4 Milestones absent | Accepted | 5.07 is P3 and needs real events (first class taught, 10 classes); never from projections. Row stays Partial in its own lane. |
| VIS-04 #1 Urgent card | Real, fixed | Warning icon, one-line reason, arrow (`src/experience/TodayFeed.tsx`, `v4plus-today-hero.test.tsx`). |
| VIS-05 #8, VIS-10 #9 "Reuse" missing | Info | "Reuse for my other batches" shows only when the coach has another batch to reuse for; the fixtures had one batch. |
| VIS-06 #1 Idea differs from the card | Already fixed | #510 (`cardIdea`). |
| VIS-07 #4 Holiday listed as normal | Already fixed | #510 (`withoutHolidays`, struck-through rows). |
| VIS-07 #8 "Approve my roadmap only" | Info | App label is "Approve my roadmap"; the extra word is a reviewer's reading of the capture. No change. |
| VIS-09 #1 Settings placed inside Today | Held | Moving "Make it yours" to its own screen is a navigation change in `App.tsx`; owner: L1 mount lane (not in P162 rows). Logged D-V4P-P162-02. |
| VIS-09 #2 Avatar preview, #3 missing rows (Specialisation, Style, Also teaches, Age group, Teaching mode), #6 missing controls | Held | Needs new persona fields (declared specialisations, teaching mode, age group) and migrations; belongs with 1.07 optional questions. Not cheap; logged D-V4P-P162-02. |
| VIS-10 #3 Equipment list lacks Low beam, Trampoline, Spotter | Accepted | Physical-pack safety: equipment unlocks supervised ideas only through the gate (P12). The prototype list is a mock; a pack-content owner adds equipment after human safety review (04-EXPERTISE-PACKS item 7-8). Logged D-V4P-P162-03. |

## VIS-C triage of the remaining Medium and Low rows (P201, 16 Dec 2026)
VIS-05 to VIS-10 rows were resolved by VIS-B (#510 and the studio fixes, `v4plus-studio-vis-fixes.test.tsx`). This section decides every remaining row of the generic table (G1-G8) and the Today pairs (VIS-01 to VIS-04). Verdicts: Fixed (test named), By design, Accepted (reason), Held (reason). Fixes are flag-on only (`src/experience`, mounted behind `personalisedSpace`); the V4 shell, nav and the locked acceptance tests are untouched.

| Rows | Verdict | Reason / test |
|---|---|---|
| G1 top bar, G2 bottom nav | By design | V4 shell and nav stay (flag-off behaviour must not change). |
| G3 sign-in toast, G4 double back, G5 footer tagline | Accepted | V4 chrome shared with flag-off screens; not part of the personalised space. |
| G6 FR badges | By design | Studio annotation in the prototype only. |
| G7 font, G8 card surfaces | Accepted | V4 visual foundation (D-V4P-P162-01 family); a gradient or font change touches every V4 screen. |
| VIS-01 #1, VIS-02 #9, VIS-03 #10, VIS-04 #2 greeting block | By design | The V4 Today header (greeting and date) stays above the personalised block. |
| VIS-01 #2, VIS-02 #1, VIS-03 #1 hero headlines | Accepted | Headlines come from each pack's own copy (`src/curriculum`, 16.x) and are checked by pack tests; prototype lines are a mock. A pack-content owner may swap them. |
| VIS-02 #2 part-time line | Info | Already shown for a part-time coach ("Fits around your week."); the Neha fixture is not part-time. |
| VIS-01 #3 wordmark inside hero | Accepted | Kept: `v4plus-today-hero.test.tsx` and the first-batch e2e assert it as the product mark. |
| VIS-01 #5 "Make it yours" link | By design | The only entry to persona settings from Today while the V4 nav stays (2.10, `TodayFeed.onMakeItYours`). |
| VIS-01 #6 "Got it" pill, #15 "Not now" pill | Fixed | `cardParts.tsx` pill; test `v4plus-today-vis-c.test.tsx` (pills, 44 px target and label kept). |
| VIS-01 #6 apostrophe | Accepted | The straight `you've` is asserted by `lifecycle-matrix`, `v4plus-today-p161-first` and the first-batch e2e; no reader-visible harm. |
| VIS-01 #7, VIS-02 #5, VIS-03 #6, VIS-04 #11 next-class time | Fixed | Today card reads "4:00 PM" (`clock12`, `src/experience/context.ts`); test `v4plus-today-vis-c.test.tsx` and `v4plus-today-hero.test.tsx`; first-batch e2e regexes updated. Context label stays 24-hour for roadmap and studio. |
| VIS-01 #7, VIS-02 #5, VIS-03 #6 icons and batch topic line | Held | Needs calendar and arrow icons and the plan topic on the card line; icon set belongs to the V4+ icon pass. |
| VIS-01 #8, VIS-02 #6, VIS-03 #5, VIS-04 #5 Try this picture | Accepted | Photo-style art is a mock; the app uses the pack's flat art (2.06). Idea differs by day through the daily rotation (3.11). |
| VIS-01 #9, VIS-02 #7, VIS-03 #7 roadmap kicker | Fixed | "YOUR NEXT FOUR WEEKS" above the title; test `v4plus-today-vis-c.test.tsx`. Title keeps the spec wording 3.06 ("A month of ... awaits", no full stop); the body keeps "Explore your four-week roadmap". |
| VIS-01 #10, VIS-04 #7 students card copy | By design | D-V4P-L1-02: "Add your students" and "Your class is coming together" are the decided split. |
| VIS-01 #11, VIS-03 #2-3, VIS-04 #8 page card | By design | Spec 3.07 title "Your own page"; page draft is created for every owner-style coach (3.02). Arjun's draft line follows from that. |
| VIS-01 #13, VIS-02 #8, VIS-03 #8, VIS-04 #9 observations and "consider" card | By design | Spec 3.09 (up to two one-line observations) and 3.10 rule (3 days of use or 3 cards opened). |
| VIS-01 #14, VIS-02 #9, VIS-03 #10 V4 stack below | By design | V4 Today kept below the personalised block; the two error tiles come from the QA stack having no families. |
| VIS-03 #4 avatar flatness | Accepted | Flat style is the avatar library's look (2.08); glow is cosmetic. |
| VIS-04 #3 hero wordmark and link after class | Accepted | Same as VIS-01 #3 and #5. |
| VIS-04 #4 first-batch card still shown | By design | D-V4P-L1-09: shown until "Got it" or stored as shown once; the fixture coach had not yet been shown it. |
| VIS-04 #6 confirmed roadmap state | Held | Needs the course-confirmed bridge (W2.7, D-V4P-L1-02). |
| VIS-04 #10 second urgent block | By design | V4 "Wrap up today" stays. |
| VIS-02 #4, #10; VIS-03 #9; VIS-04 #7 fixture counts | Info | Fixture data. |
| VIS-09 #1 Settings placed inside Today | Held | Own screen is a navigation change in `App.tsx` (D-V4P-P162-02, L1 mount lane); unchanged. |
| VIS-09 #6 missing controls (Skin tone, Teaching style, Language, Also teaches) | Held | Needs new persona fields and migrations with 1.07 optional questions (D-V4P-P162-02); unchanged. English-only keys would not help without the fields; Hindi strings belong to lane P204. |

## All differences, pair by pair
Severity: High = a required element missing or wrong meaning; Medium = visible copy, order or structure difference; Low = cosmetic; Info = by design or fixture data.

Fictional data. Reviewer: QA visual (read-only). Names/dates/batch names that differ only by fixture are not listed, or are marked Info.
Global items that apply to every pair are listed once in section 0 and not repeated per pair.

### 0. Global (all pairs)
| # | Area | Prototype | App | Severity | Likely spec |
|---|---|---|---|---|---|
| G1 | Top bar | `coachplus.` wordmark (white + blue "plus.") left, round bell icon right | "Coach Plus / Fictional Test Academy · Owner" text header, emoji bell 🔔 and ☰ menu buttons | Medium | 2.0x shell |
| G2 | Bottom nav | 5 tabs: Today · Classes · Students · Feedback · Profile, outline icons, blue active | Today · Schedule · **+ Post** (white raised button) · Students · Fees, glyph icons (⌂ ▦ ☺ ₹), filled active pill | Medium | shell (V4 nav kept) |
| G3 | Sign-in toast | none | White "✓ Signed in / Your account is connected. Opening your workspace… / Dismiss" toast over the top of every screen | Low | – |
| G4 | Sub-page header | Single blue-ringed ← back + page title | Two backs: header chevron button **and** in-page round ← button | Low | – |
| G5 | Footer | none | "Thoughtful teaching starts with the little things." tagline | Low | – |
| G6 | FR badges | Yellow "FR" note badges on cards | none | Info (studio annotation) | – |
| G7 | Font | Inter-like sans, lighter display weight | Rounded grotesk (heavier, wider) display and body | Low | V4 visual foundation |
| G8 | Card surfaces | Subtle gradient cards, glow behind avatar, gradient Try-this card (violet tint) | Flat navy cards, no gradient/glow | Low | – |

### VIS-01 ananya-today
| # | Area | Prototype | App | Severity | Likely spec |
|---|---|---|---|---|---|
| 1 | Greeting block | none; hero is first card | "Good afternoon / Monday, 14 Dec" above hero | Medium | 2.04 |
| 2 | Hero headline | "Little strokes. / Big imagination." | "Small hands. / Bold ideas." | Medium | 2.04 hero copy |
| 3 | Hero wordmark | none inside hero (wordmark in top bar) | small "coachplus." inside hero card | Low | 2.04 |
| 4 | Avatar | Female, long dark hair, shoulder-length, brushes, soft glow | Face with almost no hair (short dark cap), circle backdrop, flat; reads as not female presentation | High | 2.04 avatar / 2.08 |
| 5 | "Make it yours" link | none on Today | Peach "Make it yours" link under hero | Medium | 2.10 entry |
| 6 | First-batch card | Gold-bordered highlight card, "Got it" as small pill button | Plain card, "Got it" plain text link; apostrophe straight `you've` vs `you’ve` | Low | 3.0x |
| 7 | Next class | "Monday, 14 Dec · 4:00 PM · Drawing · Batch 1 · Wet-on-wet skies" + calendar and → icons | "Wednesday, 16 Dec · 16:00 · Fictional Watercolour 4 PM" + "Peek at your plan: From shapes to characters"; no icons; 24-hour time vs "4:00 PM" | Medium | 3.04 |
| 8 | Try this | "Two-colour sky", photo-style illustration (drawn cats/fish cards) | "Texture rubbing hunt", flat peach tile with brush glyph | Medium | 12.x |
| 9 | Roadmap card | Kicker "YOUR NEXT FOUR WEEKS", "A month of creativity awaits.", "Explore your roadmap →", peach-gradient card | No kicker; "A month of creativity awaits" (no period); "Explore your four-week roadmap"; dark card with small tile | Medium | 13.x |
| 10 | Students card | "Picture your students here / Bring your existing list when you are ready" | "Add your students / Attendance and updates start once your students are in." | Medium | 3.0x |
| 11 | Page card | "Your own coaching page / Made for you. Ready to make yours." | "Your own page / A draft is ready to look at" | Medium | 3.0x |
| 12 | Glance card | Kicker "A LITTLE LOOK AT YOUR COACHING WORLD", stats 3 Batches · 9 Weekly classes · 39 Avg. monthly, "468 hours of scheduled teaching over 52 weeks." | "A little look at your coaching world / Your week, month and year" with no stats inline | High | 5.x |
| 13 | Observations | One card "A closer look at your classes / Observations from your schedule / Not now" | Two inline OBSERVATION cards: "A holiday on a class day" (Christmas) and "A little breathing room?" | Medium | 5.x / 3.13 |
| 14 | Below personal cards | nothing more | Full V4 Today stack follows: "No data" tiles, Next class Open, Run one-minute class, Speak feedback, "Families could not load…", My week, Needs you, "Messages could not be loaded…", Follow-ups, Announce, I cannot teach today, Today’s classes, Parent connections, Teaching workspace, Set up first batch | Medium (by design V4 kept, but two error states visible) | 3.x |
| 15 | "Not now" | Small grey pill | Plain text link | Low | 3.13 |

### VIS-02 neha-today
| # | Area | Prototype | App | Severity | Likely spec |
|---|---|---|---|---|---|
| 1 | Hero headline | "Little sounds. / Big discoveries." | "Listen. Discover. / Say it proud." (3 lines) | Medium | 2.04 |
| 2 | Hero sub | "Hi Neha. Your classes are ready. Fits around your week." | "Hi Neha. Your classes are ready." (part-time line missing) | Medium | 2.04 / 1.10 |
| 3 | Avatar | Female, long dark hair, holding "Aa" card | Short hair, no visible female presentation, "Ad"-like card | High | 2.04 |
| 4 | Card counts | "9 classes a week" | "1 class a week" | Info (fixture has 1 batch) | – |
| 5 | Next class | "…Phonetics · Batch 1 · s, a, t with actions" + icons | "Monday, 21 Dec · 16:00 · Fictional Jolly Phonics / Peek at your plan: Listen. Discover. Say." | Medium | 3.04 |
| 6 | Try this | "Robot words", illustrated ear/apple/cat cards | "Robot words", flat lilac tile | Low | 12.x |
| 7 | Roadmap | "YOUR NEXT FOUR WEEKS / A month of sound adventures awaits. / Explore your roadmap →" lilac gradient | "A month of sound adventures awaits / Explore your four-week roadmap" | Medium | 13.x |
| 8 | Glance + observations | stats tile + "A closer look…" | no stats; OBSERVATION "Not every month looks the same." and "Your week / 1 class and 1 hour a week, across 1 day." | Medium | 5.x |
| 9 | Students / page / greeting / Make it yours / V4 stack | as VIS-01 rows 1,5,10,11,14 | same differences | Medium | – |
| 10 | Accent | Lilac | Lilac (matches) | – | – |

### VIS-03 arjun-today
| # | Area | Prototype | App | Severity | Likely spec |
|---|---|---|---|---|---|
| 1 | Hero headline | "Small moves. / Big confidence." | "Step by step. / Move with confidence." | Medium | 2.04 |
| 2 | First-batch copy | "Your next-class plan and a new idea are waiting." (no page draft) | "…a new idea and a private page draft are waiting." | Medium | 3.0x |
| 3 | Page card | Absent for Arjun (proto has no "Your own coaching page") | "Your own page / A draft is ready to look at" shown | Medium | 3.0x |
| 4 | Avatar | Male, side-swept hair, chest with collar, teal | Similar male, teal shirt; flatter, no glow | Low | 2.04 |
| 5 | Try this | "Balance explorer", photo of beam/cones | "Tuck and stretch", flat mint tile | Medium | 12.x |
| 6 | Next class | "…Gymnastics · Batch 1 · Body shapes on the floor" + icons | "Tuesday, 15 Dec · 17:00 · Fictional Gymnastics Juniors / Peek at your plan: Find your balance" | Medium | 3.04 |
| 7 | Roadmap | "YOUR NEXT FOUR WEEKS / A month of movement awaits. / Explore your roadmap →" | "A month of movement awaits / Explore your four-week roadmap" | Medium | 13.x |
| 8 | Glance | stats + "351 hours…" | no stats; OBSERVATION "A little breathing room?" and "Prepare once. Adapt twice." | Medium | 5.x |
| 9 | Counts | "9 classes a week" | "4 classes a week" | Info | – |
| 10 | Greeting / Make it yours / students wording / V4 stack | as VIS-01 | same | Medium | – |

### VIS-04 arjun-urgent (stage "after")
| # | Area | Prototype | App | Severity | Likely spec |
|---|---|---|---|---|---|
| 1 | Urgent card | Gold-bordered card, ⚠ triangle icon, "Mark today’s attendance" + sub "Your class has finished" + → | Gold-bordered single line "Mark attendance for 2 classes"; no icon, no sub-line, no arrow | High (meaning/affordance) | 3.14 |
| 2 | Urgent position | First card under top bar | Under "Good evening / Tuesday, 15 Dec" greeting | Low | 3.14 |
| 3 | Class complete | Separate hero card "CLASS COMPLETE / A little progress today. / Capture what made this class special." | Same copy (matches) but with "coachplus." mini wordmark and "Make it yours" link after | Low | 2.04 |
| 4 | First-batch card | Removed in "after" stage | Still shown "FIRST BATCH CREATED / Look what you've set up. … Got it" | Medium | 3.0x stage logic |
| 5 | Try this | "Balance explorer" | "Mirror moves" | Low | 12.x |
| 6 | Roadmap | "A month of movement awaits. / Your confirmed roadmap" + sparkle icon + → | "A month of movement awaits / Explore your four-week roadmap" (no confirmed state) | Medium | 13.x |
| 7 | Students card | "Your class is coming together / 4 students" | "Add your students / Attendance and updates start once your students are in." | Medium (fixture has 0 students) | 3.0x |
| 8 | Page card | absent | "Your own page" still shown | Medium | 3.0x |
| 9 | Consider card | "Something to consider / Ideas to explore at your own pace / Not now" | absent | Medium | 5.x |
| 10 | Second urgent | none | Lower in V4 stack: "Wrap up today / 2 classes need attendance" + per-class "Start class" rows | Info (V4) | 3.14 |
| 11 | Next class | "Wednesday, 16 Dec · 4:00 PM · Gymnastics · Batch 1 · Body shapes on the floor" + icons | "Thursday, 17 Dec · 17:00 · Fictional Gymnastics Juniors" | Info/Low | 3.04 |

### VIS-05 ananya-plan
| # | Area | Prototype | App | Severity | Likely spec |
|---|---|---|---|---|---|
| 1 | Plan topic | "Wet-on-wet skies / 60 minutes · Play: Wet-on-wet skies — ending with a game." | "From shapes to characters / 60 minutes · Turn simple shapes into characters with faces and feelings." | Medium (not watercolour-specific; no style framing) | 11.x |
| 2 | Kicker | "DRAWING · BATCH 1 · MONDAY, 14 DEC · 4:00 PM–5:00 PM" (time range) | "DRAWING · FICTIONAL WATERCOLOUR 4 PM · WEDNESDAY 16 DEC, 4:00 PM" (no end time) | Low | 11.x |
| 3 | Hero colour | peach→lilac gradient | flat peach | Low | – |
| 4 | Steps | Numbered circles 1–4, dashed underline; titles "Brush and water warm-up / Wet-on-wet demonstration / Paint your own sky / Dry and share" | No numbers, solid rule; "Shape warm-up / Build a character / Give it a feeling / Gallery walk" | Medium | 11.09 |
| 5 | Step durations | 9 / 26 / 17 / 8 min | 8 / 26 / 17 / 9 min | Low | 11.09 |
| 6 | Have these ready | "Watercolour paper, watercolour paints, brushes, water cups, cloth" | "A4 paper, pencils, crayons" | Medium (specialisation ignored) | 11.x |
| 7 | Look for | "Water control · Colour blending · Patience" (Title case) | "line control · use of shapes · confidence" (lower case) | Low | 11.x |
| 8 | Actions | Use this plan · Another idea · **Reuse for my other batches** | Use this plan · Another idea (Reuse missing) | High | 11.x |
| 9 | Batch chips | "Batch 1 · Drawing" pattern, 2 per row | one batch per row, wider chips | Info/Low | – |

### VIS-06 ananya-try-this
| # | Area | Prototype | App | Severity | Likely spec |
|---|---|---|---|---|---|
| 1 | Idea shown | "Drawing · 10 minutes / Two-colour sky" (the idea on the Today card) | "Drawing · 5 minutes / Draw the sound" (a drawing-pack idea, but not the one on the Today card, which says "Texture rubbing hunt · 10 MIN") | High | 3.05 (the card opens its idea) |
| 2 | Illustration | Large image card (drawn cats/fish/sun) at top | none | Medium | 12.x |
| 3 | Style line | "Playful style: Make it a game: let learners invent one rule." chip | absent | Medium | 12.x / 1.10 |
| 4 | Content | Objective "Practise water control"; Preparation "Watercolour paper…"; Easier "Use one colour."; Harder "Add a silhouette when dry." | "Link sound and line."; "Choose three sounds to make (clap, hum, tap)."; "Two sounds only."; "Draw a whole song as lines." | Info (follows from row 1: a different idea) | 12.x |
| 5 | Time chips | 4 chips on one row, ≤30 selected | wrap to 2 rows at 390 (≤30 min on its own row), ≤30 selected | Low | – |
| 6 | Buttons | Save idea · Add to my next class · Useful · Tried it · Not relevant · Show me fewer… | same set (matches); app primary is white filled | Low | 12.x |

### VIS-07 ananya-roadmap
| # | Area | Prototype | App | Severity | Likely spec |
|---|---|---|---|---|---|
| 1 | Subtitle | "11 suggested sessions for Drawing · Batch 1 · Creative discovery" | "9 suggested sessions for Fictional Watercolour 4 PM" (no theme name) | Medium | 13.x |
| 2 | Week 1 label | "WEEK 1 · YOUR NEXT CLASS" | "WEEK 1" | Medium | 13.x |
| 3 | Week themes | "Wet-on-wet skies / Layers and washes / Colour mixing with water / …" | "Discover shapes and lines / Explore colour and expression / Create characters and stories" | Medium | 13.x |
| 4 | Holiday | "Friday, 25 Dec" struck through + "(Christmas, skipped)" | "Friday, 25 Dec · 16:00 / Open session plan" listed as normal | High | 13.x / 5.x holiday |
| 5 | Session layout | Dates on one line per week, one blue "Open session plan" link per week | One date row + outlined "Open session plan" button per session (9 buttons) | Medium | 13.x |
| 6 | Reorder ↑ ↓ | Small circles right of week title | Large circles under the title, left | Low | 13.x |
| 7 | Week 4 | "Monday, 4 Jan · Wednesday, 6 Jan · Friday, 8 Jan" | only "Monday, 4 Jan · 16:00" | Medium | 13.x |
| 8 | Actions | Approve my roadmap · **Adapt for age and level** | Approve my roadmap only | High | 13.x |
| 9 | Hero | peach→lilac gradient | flat peach | Low | – |

### VIS-08 ananya-glance
| # | Area | Prototype | App | Severity | Likely spec |
|---|---|---|---|---|---|
| 1 | Bar colour | Peach bars (persona accent) | Mint-green bars | Medium (accent wrong) | 5.x / 2.08 theme |
| 2 | Batch rows | "Mon, Wed, Fri · 4:00 PM · 60 min", rows split by dividers | "Monday, Wednesday, Friday · 16:00 · 60 min", wraps to 2 lines, no dividers | Low | 5.x |
| 3 | Time estimate | "Your time, your estimate / Minutes of admin you save per class · 5 / About 0.8 hours a week, by your estimate." | absent | High | 5.x |
| 4 | Milestones | "Milestones (no scores) / Milestones appear from real events, never projections" | absent | High | 5.07 |
| 5 | Action | "Explore possibilities" | absent | Medium | 5.x |
| 6 | Title | One line "Your coaching at a glance" | wraps to 2 lines (larger font) | Low | – |
| 7 | Stats/hours | 3 · 9 · 39, 468 hours, 9 hours a week | same (matches) | – | – |

### VIS-09 ananya-settings ("Make it yours")
| # | Area | Prototype | App | Severity | Likely spec |
|---|---|---|---|---|---|
| 1 | Placement | Own screen: ← "Make it yours" | Rendered inside Today: "Good afternoon / Monday, 14 Dec", full-width "Back" button, then panel; whole V4 Today stack continues below | High | 2.10 |
| 2 | Avatar preview | Large card with avatar in dashed circle + name "Ananya" | absent | High | 2.08 |
| 3 | Rows | Display Name, Profession, Specialisation, Style, Coach Type, Avatar, Theme, Language, Also Teaches, Age Group, Teaching Mode (11) | Display name, Subject, Coach type, Avatar, Theme, Language (6); missing Specialisation, Style, Also teaches, Age group, Teaching mode; "Profession" → "Subject" | High | 1.10 / 2.10 |
| 4 | Provenance | Pill badges "YOUR CHOICE" (green) / "SUGGESTED" (lilac) | Plain grey text "Suggested" / "Not added" | Medium | 2.10 |
| 5 | Values | Display name YOUR CHOICE; Coach type "Independent tutor" YOUR CHOICE; Avatar "Female presentation · Medium skin · brush" YOUR CHOICE; Language YOUR CHOICE | Display name "Suggested"; Coach type "Not added"; Avatar "Not set (neutral) · brush / Not added"; Language "Suggested" (persona choices not carried over) | Info (data: the app fixture is a brand-new coach with no saved choices; the prototype Ananya has declared them) | 1.10 |
| 6 | Controls | Avatar presentation, Skin tone (Light/Medium/Deep), Teaching style (4), Theme, Language (English/हिंदी · Hindi), Also teaches (12 options) | Avatar presentation, Prop (brush/palette/easel/pencil), Theme (6 swatches), Coach type (5 options); missing Skin tone, Teaching style, Language, Also teaches | High | 2.08 / 2.10 |
| 7 | Avatar selection | Female | Neutral selected | Info (data: the app fixture is a brand-new coach with no saved choices; the prototype Ananya has declared them) | 2.08 |
| 8 | Extra copy | footnote "Your own page and identity are yours to publish." | intro "Every personalised value shows where it came from and can be changed or reset."; footnote absent | Low | 2.10 |
| 9 | Display name | – | "Change" button | Info | – |
| 10 | Chip style | Dark outlined chips | White filled chips, mint selected | Low | – |
| 11 | Reset buttons | Reset to suggested · Return to original V4 look | same (matches) | – | – |

### VIS-10 arjun-plan-gated
| # | Area | Prototype | App | Severity | Likely spec |
|---|---|---|---|---|---|
| 1 | Plan | "Body shapes on the floor / 45 minutes · Move: … — ending with a quick challenge."; 45 selected | "Find your balance / 60 minutes · Hold steady shapes…"; 60 selected | Medium | 11.x |
| 2 | Age group options | 3–5, 5–7, 6–8, 8–12, 13+, Mixed ages (6–8 shown selected) | 3–5, 6–8, 9–12, 13+ (no 5–7, no Mixed ages; none selected) | Medium | P12 safety |
| 3 | Equipment | Mats, Low beam, Trampoline, Spotter (second adult), Ribbons | open floor space, mats, cones, floor tape, beanbags, soft ball (no Low beam/Trampoline/Spotter; lower case) | High (safety-relevant items absent) | P12 safety |
| 4 | Gate card | neutral border | gold border | Low | P12 |
| 5 | Steps | numbered 1–4, 7/19/13/6 min (=45) | unnumbered "Animal walks / Balance shapes / Shape game / Cool down and review", 8/26/17/9 min (identical to Ananya template) | Medium | 11.09 |
| 6 | Have these ready | "Clear floor, a taped line" | "Nothing special" | Low | 11.x |
| 7 | Look for | "Body tension · Body control · Balance" | "balance · body control · listening to instructions" | Low | 11.x |
| 8 | Gate wording | "Confirm abilities and supervision before using this plan." + "Add age and equipment to use this plan" | same (matches) | – | P12 |
| 9 | Actions | … Another idea · Reuse for my other batches | Reuse missing | High | 11.x |
| 10 | Batches | 3 batches | 2 | Info | – |

## Responsive
- **App 390**: full-bleed mobile layout, toast at top, bottom nav fixed; Try-this time chips wrap to 2 rows; long titles wrap ("Your coaching at a glance", next-class line breaks "4 / PM").
- **App 1024 and 1500**: identical: the same 390-wide app inside a centred phone frame (~410×880) on a dark gradient; no tablet/desktop layout, ~60% of the viewport empty; toast sits inside the frame; only ~2.5 cards visible before the nav. No layout breakage.
- **Prototype studio 390**: breaks down to a stacked control panel (FR notes / Architecture / Engine / Reset journey buttons wrap to 3 rows, Personas/Current/Destination tabs, persona selects); the phone panes are pushed below the fold, none visible in the first screen.
- **Prototype studio 1024**: left settings sidebar + two phone lanes ("01 · Current experience", "02 · <screen>"); lanes are narrow so the hero headline hyphenates ("imagina-/tion.", "YOUR CLASSES ARE / READY" wraps); header buttons wrap to two lines.
- **Prototype studio 1500**: sidebar + two full 390 phone lanes centred, "Continue in lane 01 →" chip; clean.

## Summary count by severity

High 16 · Medium 45 · Low 23 · Info 8

Reviewer corrections (P141, after the independent pass): VIS-06 row 1 reworded ("Draw the sound" is a drawing-pack idea; the defect is that the Try This screen shows a different idea than the Today card); VIS-06 row 4 and VIS-09 rows 5 and 7 set to Info (data difference, not a defect).

