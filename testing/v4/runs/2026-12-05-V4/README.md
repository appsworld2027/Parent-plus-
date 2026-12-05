# V4 class day (lane L4, gate G4): author evidence, 5 Dec 2026 (P59, branch ai/v4-classday3-20261205)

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
| S-15 repeat | S-15-repeat-preview.png | prototype-S-15-repeat.png | App takes first date + number of weeks and shows the dated list; prototype uses day chips, start/end pickers and "Generate up to". Same promise (preview first, retry creates no duplicates). Founder/PM to decide whether to match the chips |
| S-35 make-up | S-35-makeup-propose.png | prototype-S-35-makeups.png | states and 7 of 8 / full copy match; layout simpler |
| S-38 block / report | S-38-block-confirm.png, S-38-report-receipt.png | prototype-S-38-messages.png | confirm and receipt copy follow the pack |
| S-39 announce | S-39-announce.png | prototype-S-39-announce.png | count, unconnected child, retry copy present |
| S-16, S-37, S-36 | S-16-my-week.png | prototype-S-16/37/36 | NOT RUN in app for S-37 and S-36 venue pill (not reachable until P52 mounts the cards) |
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
| S-37 check-in | S-37-checkin.png (card on Today) | prototype-S-37-checkins.png (own screen) | Same heading, fact line and "Send in Parent Plus"; app message also names the academy and signs "— Your coach"; app's Dismiss is "Dismiss for <child>" (oracle T4); app shows the card on Today instead of a separate screen. The "Signed in" toast is still visible in the app shot |
| S-33 I cannot teach today | NOT RUN in app (P70's UnwellCard is on #260, not merged) | prototype-S-33-unwell.png, prototype-S-33-cancelled.png | Prototype: "Cancel today’s classes" then a "Yes, cancel" confirm, then "Today is cancelled · Send each notice yourself." with per-batch notices (send shown as simulated WhatsApp; Parent Plus sends in the app only) |
| S-34 class cancelled | NOT RUN in app (#252 not merged) | prototype-S-34-class.png | Prototype: status Cancelled with the reason, "Families have not been told about this change.", "Send notice to 8 families", Restore class |
