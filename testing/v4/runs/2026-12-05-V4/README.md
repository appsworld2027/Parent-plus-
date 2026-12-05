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
| S-16, S-37, S-36 | S-16-my-week.png | prototype-S-16/37/36 | NOT RUN in app for S-37 and S-36 venue pill (not reachable until P52 mounts the cards) |
| class day | class-day-attendance-marked.png, class-day-close-kit.png | none in v4 file for these exact steps | n/a |

## Still open
S-33 U3 to U6 (P52). Mount of MyWeekCard (call `buildWeek(academies, start, ownSlots)`), CheckinsCard and the whole-day cancel / notice hooks (`cancel_classes_for_day`, `mark_class_notice_sent`) on Today belongs to P52. Hosted apply of the five candidates: see PR body.
