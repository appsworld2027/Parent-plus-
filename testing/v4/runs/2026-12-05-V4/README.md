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
