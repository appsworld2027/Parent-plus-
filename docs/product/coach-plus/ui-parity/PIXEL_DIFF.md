# Coach Plus pixel diff: V3 prototype vs current app (Track N, 2 Dec 2026, Quinn/Dev)

Item 40 of BUILD_LIST.md. Evidence only: no app code changed, no verdict raised to MATCHED.

## Method
- Capture: `UI_PARITY=1 npx playwright test e2e/ui-parity-pixel.spec.ts --workers=1` (guarded by a plain conditional, no skip/only/fixme). Chromium from /opt/pw-browsers, 390x844, deviceScaleFactor 1, e2e fictional backend (Expo web dev server, not a build). V3 = `prototype/coach-plus-prototype.html` `#phone` element opened through its own view buttons; current = full-page viewport screenshots after the 4 s sign-in toast dismissed.
- Compare: `python3 scripts/ui-pixel-diff.py` (PIL + numpy, no new dependency). A pixel differs when any RGB channel differs by more than 24/255. Two ratios per screen: all pixels, and "content only" (pixels that are plain page background in both images are left out, because most of a dark screen is empty and flatters the first number).
- Masked (grey in the diff PNGs): the Expo dev-tools bolt (bottom-left, dev server only, 44x44) on every screen, and the date line under the Today greeting (dynamic text). The sign-in toast was waited out, not masked. Top bar and bottom nav are crops of the Today pair (0-76 px and 768-844 px).
- Outputs in `ui-parity/px/`: `v3-*.png`, `cur-*.png`, `diff-*.png` (V3 | current | red diff), `results.json`.

## Results
| Screen | Differing pixels (all) | Differing pixels (content only) | Worst bands (y range: share) |
|---|---|---|---|
| Today | 23.8% | 31.6% | 168-252: 36%; 420-504: 36%; 84-168: 35% |
| Schedule | 35.0% | 53.4% | 504-588: 75%; 420-504: 61%; 672-756: 48% |
| Post | 23.7% | 33.0% | 252-336: 40%; 672-756: 40%; 588-672: 29% |
| Students | 24.2% | 36.2% | 252-336: 47%; 504-588: 44%; 168-252: 38% |
| Student profile | 24.8% | 35.3% | 168-252: 88%; 420-504: 22%; 336-420: 21% |
| Fees | 22.3% | 33.7% | 420-504: 46%; 336-420: 32%; 588-672: 25% |
| Invoice | 26.8% | 36.9% | 336-420: 49%; 672-756: 44%; 168-252: 38% |
| Menu | 16.1% | 23.2% | 336-420: 21%; 672-756: 20%; 504-588: 18% |
| Top bar | 18.8% | 62.0% | 0-84: 19% |
| Bottom nav | 10.2% | 36.5% | 756-840: 11% |

These numbers are high and honest. They are NOT a pass/fail score: the two renders differ in data (V3 shows "Ria", 18 children, 7 alerts, Nov 28; the fixture shows "Fictional Ria", 1 child, 1 alert, Dec 2), so text and rows never overlap even where the layout is identical, and a one-to-four pixel vertical drift turns every text line red. The useful output is the list of structural differences below. Nothing here supports changing any Look verdict to MATCHED, and the differences are not only dev chrome or fonts.

## What differs, per screen (read from the diff PNGs)
Prototype-only chrome in V3 that is not a product element and is ignored when judging: the 5.1-F1 style requirement tags under each title, the back arrow and compass button in the top bar, the "Prototype controls and requirement coverage" link on Menu.

**Systematic, every screen**
- Vertical rhythm differs: titles are within about 2 px of V3, but the subtitle sits roughly 8-12 px lower in the app and each later block drifts further, which is why bands below y 168 are red on every screen.
- Font: V3 renders Inter-like text; the app renders a different grotesque (wider letters, tighter digits). Every text line differs at pixel level for this reason alone.
- Eyebrow "THE PEOPLE BEHIND YOUR TEACHING" above the Students title (also on student profile) is in the app and not in V3.
- Buttons in the app (Search, Add a student, Refresh invoice, class actions) are full-width light-bordered bars; V3 uses compact chips and plain rows.

**Top bar (62% content):** V3 title block at y 23/46 with back arrow, 7-count bell and compass; app has no back on Today (correct) and no compass, title block sits about 4 px lower, bell emoji larger, icon group sits at the right edge with 8 px gaps where V3 groups three 44 px buttons.

**Bottom nav (36.5% content):** same five tabs and in-flow bar. App labels are small bold (about 11 px) where V3 uses regular 13 px; the white Post box is 2 px shorter and its plus glyph smaller; the whole bar sits about 3 px lower; glyphs (calendar, smiley, rupee) are drawn smaller than V3.

**Today:** V3 greeting is "Good evening, Meera" with a dated line and three tiles showing 61% / 87% / 17%; app greeting has no name, tiles show No data / Not available / 0%. Below the hero V3 has a "Run one-minute class" card, a "Timing clash today" row and a "kind check-in" row before Needs you; the app has none of those and instead shows a red "Messages could not be loaded" card and the Follow-ups form (extra cards K2/K3 and the fixture). The page is a different vertical structure after y 260.

**Schedule:** V3 date strip is a row of pills (Fri 27 Nov, Sat 28 Nov selected, Sun 29 Nov); app pills are smaller, two-line-feel ("Mon, 30 Nov"). V3 Weekly rhythm rows have avatar, name, "Next: Sat 28 Nov 17:00" and a chevron; app rows have no chevron. V3 class rows are a plain list with a Scheduled chip; the app puts four full-width white action buttons (Attendance, Edit, Remind, Cancel) under the class, which dominate the middle of the screen (worst band 504-588, 75%). V3 shows Missing attendance with a "Not marked" chip above the chips; in the app it is pushed below the fold. App adds a "Jump to a date" chip.

**Post:** V3 opens straight on the form (Batch select, Whole batch / One child, Reusable snippets, What happened today?, Skills chips, Milestone, Try at home); app shows an "Observation draft" card first with its own helper text and "Feedback batch" label, the audience chips are smaller and the Selected students counter and a second Reusable snippets block push What happened today? down by about 190 px. Subtitle wording differs ("Write feedback, save it for your students ...").

**Students:** V3 subtitle "18 children · 3 batches", compact Search button, chips on two rows, rows with coloured initials, attendance %, last update and a red Fee overdue chip, no big buttons; app has the eyebrow, "1 child · 1 batch", full-width Search button, chips All batches / batch / Archived, a card row with blue initial and "No attendance yet", then full-width Add a student and Scan student list and the footer line "Thoughtful teaching starts with the little things." V3 has no footer line.

**Student profile:** V3 has an amber Safety fact banner (88% differing band 168-252: amber vs neutral blue-grey and different text), Enrolments card with Active chip and a row of Pause / Leave this batch / Transfer, Edit details and Add to another batch chips, "Disconnect parent" and a consent card with "Permitted" and Record withdrawal. App: neutral safety banner, enrolment card with a full-width "Open batch Fictional Clay Class" button and no Pause, Edit student details and Add batch as separate full-width-ish buttons below the card, "Not connected" chip, and an extra "Connect this parent to Parent Plus" card. Fixture has no guardian or consent, so the cards are not like for like.

**Fees:** V3 chips Oct / Nov / Dec centred at the left, headline "₹24,000 of ₹39,600" with the bar and a "Review all overdue follow-ups" chip; app chips are larger and the bar plus follow-up button is a full-width bar. V3 filter chips wrap to two rows the same way as the app (this part matches in structure). V3 rows are tight (avatar, "Clay Juniors · 2026-11 · ₹2,500", chip at right, about 61 px per row); app rows are about 74 px with a three-line wrap when part paid and a larger gap above the first row (band 420-504, 46%).

**Invoice:** V3 title "Ria · 2026-11" with Paid and Balance chips in a row under the subtitle, Receipts row with Reverse, Corrections with Reason, Void invoice, Open dispute, Preview receipt. The app (an Overdue invoice, so not like for like) wraps the chips, WhatsApp reminder, ledger reference and Record manual payment inside one big card above the Receipts card, with full-width Refresh invoice and Back to fees buttons; V3 has none of those buttons on this screen.

**Menu (closest: 23% content):** same title, "New · proposed" chip, 8 rows with avatar, title, subtitle, chevron. App rows are about 61 px against V3's 60 px so drift reaches 40 px by the last row; avatar colours cycle by position in the app (V3 per-title colours); app adds "Not built yet" chips on two rows (honest, not in V3); chevron glyph is a plain ")"-like text arrow vs V3's drawn chevron; V3 "Prototype controls" link is absent (not product).

## Verdicts
No Look verdict changes. Every screen stays PARTIAL (see GAPS.md "Track N pixel diff pass"). Strongest candidates once the listed differences close: Menu, Fees, Bottom nav.

## Limits
- Single run on the fixture data; V3 and app data differ by design, so even a perfect layout would show red text. A like-for-like pass needs the fixture to carry the V3 sample names (Ria, Aarav, Kiara, 18 children, 28 Nov) and a fixed clock (`E2E_NOW`), which is a follow-up, listed in BUILD_LIST.md.
- Dev-server only: Expo bolt masked, no production build capture (the export has no test backend baked in).
- No Coach-role capture (K4). Hosted/device rendering not covered.
