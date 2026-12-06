# V4 class day (lane L4, gate G4): author evidence, 5 Dec 2026

## P68 fixes after the first independent G4 review (P65 FAILED), branch ai/v4-classday-notice-20261205
| P65 item | Fix | Evidence |
|---|---|---|
| F1 security: `send_batch_announcement` had no broadcast rate limit | Candidate 202612051860 adds `coach_private.claim_broadcast` to new sends (repeat key claims nothing); applied to parentplus-dev only after checkpoint 7a5d24c, read back | `testing/v4/db/classday/s39-send-rate-limit.db.test.ts` 6 PASS (4 shown failing first); PR for branch ai/v4-classday-ratelimit-20261205; `docs/engineering/DATABASE_CHANGES.md` |
| F2 drift: PR #236 open and dirty | Merged origin/MM/development into ai/v4-classday4-20261205 (fixtures take MM's fixed 2027-03-10 date), pushed bf702f0 | class-day DB tests 99 PASS; merge waits for a green `foundation` (base MM/development is red from other lanes) |
| Screens S-35 = S-39 (same top-of-page image) | `snap(page, name, focus)` scrolls the card into view; S-35 and S-39 retaken on their cards; new app screens S-17, S-18, S-19, S-36; prototype screens S-17, S-18, S-19 from coach-plus-prototype-v4.html | `screens/` (md5 differ, see PR body) |
| S-15 control differs from v4 | **PROVISIONAL PM exception (P68, reversible):** keep "first date + number of weeks (1 to 12)" for G4. Reason: the v4 promise (preview lists dates, skips holidays and existing classes, retry creates no duplicates, a changed rule needs a new preview) is met and tested (S-15 B1 to B3, unit); day chips, start/end and "Generate up to" change only how the rule is typed. Options: (A) keep, recommended for G4; (B) build the v4 chips control next in lane L4. Founder may choose B; it is a UI-only change | this row |
| S-34 T2/T3 browser legs blocked (S-33 T1/T3 NOT flipped here: S-33 stays at MM/development's oracle, owned by P70) | S-34: cancelling sends nothing; the class page says "Families have not been told about this change." with "Send notice to N families" (send once per key, in the app only, then `mark_class_notice_sent`), then "In-app notice queued once for connected guardians." S-33: the oracle was rewritten to the exact v4 flow by #251 (test integrity) and `UnwellCard.tsx` goes to P70 (lane L1, one whole-day call), so this branch leaves both unchanged | S-34 T2/T3 flipped blockedPage to test (listed in PR #252); `tests/classes-cancel-notice.test.ts`; CAN-E2E-01 updated to the v4 rule |
| S-16 B1, S-37 B1 need Today data | Spec sent to P61 (owner of src/today and App.tsx): both cards are mounted; S-16 needs an own-slot (private lesson) source passed to buildWeek, S-37 needs fixture rows with two recorded absences | still blockedPage until P61 merges |

## Earlier author evidence (P59, branch ai/v4-classday3-20261205)

Author evidence only. The independent G4 reviewer is requested through P28 after this PR merges. Earlier P58 evidence is in the history of this file (git log).

## Executed
| What | Command | Result |
|---|---|---|
| Strict unit + DB class day | `V4_STRICT=1 npx vitest run testing/v4/unit/classday testing/v4/db/classday` | 207 PASS, 0 FAIL after merging origin/MM/development (S-33 U3 to U6 came with P52) |
| Browser class-day legs | `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium npx playwright test testing/v4/e2e/classday --trace off` | S-15 (4), S-38 (4), timed one-minute (1), S-35/S-39 screens, S-19 PASS; S-16 B1 and S-37 B1 are BLOCKED-BY P52 (cards not mounted on Today) |
| Timed one-minute class | `testing/v4/e2e/classday/s18-timed-one-minute.spec.ts` | 2.2 s on the fixture backend (limit 60 s); steps in `one-minute-timing.json`. Proves step count, not real-network speed |
| Full unit + component | `npm run check` | see PR body |

## Prototype comparison (screens/, app on the left name, `prototype-*` from coach-plus-prototype-v4.html)
| Screen | App | Prototype | Difference |
|---|---|---|---|
| S-15 repeat | S-15-repeat-preview.png | prototype-S-15-repeat.png | App takes first date + number of weeks and shows the dated list; prototype uses day chips, start/end pickers and "Generate up to". Same promise (preview first, retry creates no duplicates). PROVISIONAL PM exception recorded above (P68) |
| S-17 attendance | S-17-attendance-marked.png | prototype-S-17.png | nobody pre-marked; Save button in view |
| S-18 one-minute | S-18-one-minute-notice.png | prototype-S-18.png | three suggested children, absent ones not offered |
| S-19 offline | S-19-offline-draft.png | prototype-S-19.png | offline refusal shown, draft kept, no success |
| S-36 venue | S-36-venue-ends.png | prototype-S-36-venues.png | "Ends within 45 days" on the batch venue card |
| S-35 make-up | S-35-makeup-propose.png | prototype-S-35-makeups.png | states and 7 of 8 / full copy match; layout simpler |
| S-38 block / report | S-38-block-confirm.png, S-38-report-receipt.png | prototype-S-38-messages.png | confirm and receipt copy follow the pack |
| S-39 announce | S-39-announce.png | prototype-S-39-announce.png | count, unconnected child, retry copy present |
| S-16 my week | S-16-my-week.png (retaken 6 Dec by P97, focused on the card on Today, no toast) | prototype-S-16-my-week.png (own screen) | Same heading text, privacy line, day heading, "Only 20 minutes to reach the next place." and "Clash: overlaps Room 1." sentences, and the "Add your own slot" form. Layout differs: the prototype is a full My Week screen with one tile per item and coloured gap/clash banners; the app shows a card on Today with text lines. Visual-only difference, recorded for the G4 reviewer |
| class day | class-day-attendance-marked.png, class-day-close-kit.png | none in v4 file for these exact steps | n/a |

## Still open
S-33 U3 to U6 (P52). Mount of MyWeekCard (call `buildWeek(academies, start, ownSlots)`), CheckinsCard and the whole-day cancel / notice hooks (`cancel_classes_for_day`, `mark_class_notice_sent`) on Today belongs to P52. Hosted apply of the five candidates: see PR body.

## G4 review P79 fixes (P74, branch ai/v4-classday5-20261205)
| Item | Result | Evidence |
|---|---|---|
| F2 drift: candidate 1850 `post_batch_announcement` keeps `claim_broadcast` (hosted already had it) | PASS | `tests/announcement-preview-once-rate-limit.test.ts` (11th post refused 54000) shown failing, then passing; `testing/v4/db/classday` 91 PASS |
| S-37 T3 button reads exactly "Send in Parent Plus" (v4 `V.checkins`) | PASS | S-37-browser 6/6 PASS; S-37 B1 line in `classday/s16-s37-today-cards.spec.ts` changes on #260 (P70) |
| S-16 sentences: short gap on the later item only, clash names the room/place (`label`), `addOwnSlot` | PASS (my side) | `tests/classes-weekclash-v4.test.ts`, `tests/own-slots.test.ts`; S-16 B1, B5-B8 browser legs wait for P70's MyWeekCard changes (warning as its own text, privacy line, "Add your own slot" form, `loadOwnSlots` wiring) |
| S-38 G1-G4 v4 copy | PASS strict | `V4_STRICT=1` S-38-browser + s38-block-report 20/20; `tests/component/MessageThread.v4.interact.test.tsx` 4 PASS |

### PM exception (PROVISIONAL, P74, 5 Dec): S-15 T8
S-15 T8 asks for the button "Preview dates" and the empty line "Nothing new: they already exist or fall on holidays.". The same oracle file's T1 to T7 click "Preview repeating classes" (product copy accepted in `testing/v4/scenarios/S-15-*.md`), so one button cannot satisfy both. Decision: keep "Preview repeating classes" with S-15 PROVISIONAL A (first date + weeks); S-15 T8 stays blockedPage. Options: (A, chosen) keep product copy; (B) rename to "Preview dates" and change T1 to T7 (oracle change by P45); (C) build the v4 day-chip control and its copy together. Reason: the v4 copy belongs with the v4 control (option C), which is a founder/PM choice.

### Screens vs prototype v4 (screens/)
| Screen | App | Prototype | Difference |
|---|---|---|---|
| S-37 check-in | S-37-checkin.png (card on Today; retaken 6 Dec by P97 without the "Signed in" toast) | prototype-S-37-checkins.png (own screen) | Same heading, fact line and "Send in Parent Plus"; app message also names the academy and signs "— Your coach"; app's Dismiss is "Dismiss for <child>" (oracle T4); app shows the card on Today instead of a separate screen. The "Signed in" toast is still visible in the app shot (cause: `snap()` looked for a button named "Dismiss"; fixed by P94 to "Dismiss notification", so the next retake drops it) |
| S-33 I cannot teach today | S-33-unwell.png (card on Today), S-33-cancelled.png (P94, 6 Dec, `classday/s33-s34-screens.spec.ts`) | prototype-S-33-unwell.png, prototype-S-33-cancelled.png | Same heading, "One action for every class left today. No reason about your health is shared.", "Cancel today’s classes", then "Today is cancelled" and "Send each notice yourself." with one notice per batch. App: the card sits on Today (prototype: own screen), the preview line "1 class will be cancelled. No message goes out until you send it." stands in for the separate "Yes, cancel" confirm, the notice button is "Send notice to <batch> families" and sends in the app (prototype: "Open group in WhatsApp (simulated)"), and the app adds "1 class cancelled. No family has been told yet."; no "Arrange make-up classes" / "Schedule" buttons under the notices |
| S-34 class cancelled | S-34-class-cancelled.png (P94, 6 Dec, Schedule day view) | prototype-S-34-class.png | Same: Cancelled pill, reason "Heavy rain", "Families have not been told about this change.", "Send notice to N families" (app: 1 family in the fixture), Restore class. App shows these inside the class card on the Schedule day (prototype: own class page with title, chips and roster), the reason as "Cancelled: Heavy rain" text (prototype: a pill), no "A cancelled class cannot take attendance." banner and no "Write class update" button; the app still lists an Attendance button (greyed) |
