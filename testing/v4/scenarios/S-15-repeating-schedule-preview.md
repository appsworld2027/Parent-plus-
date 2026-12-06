# S-15 Repeating schedule preview, skip holidays, idempotent retry

Source: `docs/product/coach-plus-pm-pack/05-scenarios.md` row S-15. Features: CP-D2 (REQUIREMENTS 5.1-F2). Level: U B. Phase: V4. Owner lane: P42 (class day). Tests written independently by the P45 test lane, 5 Dec 2026.

> Pack text: Repeating schedule preview lists dates, skips holidays and existing classes; retry creates no duplicates; changing the rule requires new preview

## Given / When / Then
- **Given** a coach with batch "Fictional Clay Saturday" setting a weekly rule: Saturday 17:00-18:00, Asia/Kolkata, first class Sat 2026-12-05, 8 weeks.
- **When** they tap Preview, then Create, then retry after a lost save, then change the rule.
- **Then** the preview lists 6 dates (2026-12-05, 12-19, 2027-01-02, 01-09, 01-16, 01-23) and names the 2 skipped dates (2026-12-12 already scheduled, 2026-12-26 own holiday); nothing is saved by Preview; a retry offers and saves only the missing dates, so no date is ever saved twice; editing any rule input hides the old list and the Create button until Preview is tapped again.

## Fixtures (fictional only)
- Batch id `b1` "Fictional Clay Saturday", room "Studio 1", timezone Asia/Kolkata (UTC+5:30).
- Existing class: batch `b1`, starts 2026-12-12T11:30:00Z (= 17:00 IST). Own holiday: 2026-12-26.
- National holidays in the product list: 01-26, 04-14, 05-01, 08-15, 10-02, 12-25 (none fall on the Saturdays used).
- Month-end rule: first date 2027-01-31, 5 weeks. Count rule: weeks 0, 53, -1, 2.5 refused; 1 accepted.

## Expected screens (prototype v4)
View `repeat` ("Repeating schedule", sub "Preview first. Retrying creates no duplicates."). Prototype copy: card "<n> classes to create", empty "Nothing new: they already exist or fall on holidays.", button "Preview dates", "Create these classes". Product copy under test (existing, accepted): "Repeat a class weekly", "Preview dates", "<n> classes will be created", "Skipped: <date> (holiday, ...)" / "Skipped: <date> (already scheduled)", "Create <n> classes", "No classes to create", "Could not check existing classes. Nothing was created." Loading: buttons disabled while busy. Offline/error: the existing-class check fails, so nothing is created and the message above shows. Answered 6 Dec (P28 option C, built by P97): the product now uses the v4 control: day chips, Start, End, Starting from (today by default), Generate up to (at most 12 weeks) and "Preview dates"; an empty preview also shows "Nothing new: they already exist or fall on holidays.". The weekly planner (`planRepeats`, unit T2 and T8 to T10) is unchanged and shared with the new `planWeekdays`.

## Negative and boundary cases
- N1 0, 53, -1 and 2.5 occurrences refused, nothing planned (S-15 T8).
- N2 month-end start 2027-01-31 gives 01-31, 02-07, 02-14, 02-21, 02-28 (S-15 T9).
- N3 two rules for the same batch overlapping: the second preview skips every date the first created (S-15 T10).
- N4 rule changed after preview: old list and Create disappear until a new preview (S-15 T5).
- N5 offline (existing-class check fails): nothing created, coach told (S-15 T6).
- N6 double tap on Create saves each class once (S-15 T7).
- N7 lost save then retry creates no duplicate (S-15 T3, T4).

## X1 to X10
- X1 Input: weeks 0, 53, -1, 2.5 and a bad date or time are refused with a message (T8, existing planner).
- X3 Safe saving: Preview saves nothing; double tap saves once; a partial failure reports counts and a second preview offers only the missing dates (T1, T4, T7).
- X4 Two devices: the second preview reads existing classes first, so classes created elsewhere are skipped (T10).
- X10 Connection: when existing classes cannot be read, nothing is created (T6).
- Not applicable: X2 (no list that grows), X5 (no cross-user data on this screen), X6 (single card), X7 (no search), X8 (no generated text), X9 (history of a class is not shown here) because the screen only plans and creates dated classes.

## Tests
| id | level | file | title | status now |
|---|---|---|---|---|
| S-15 T1 | unit (component) | testing/v4/unit/classday/S-15-repeat-schedule.test.tsx | preview lists 6 dates, skips holiday and existing class, saves nothing | PASS |
| S-15 T2 | unit | same | pure plan: six dates, two skip reasons, 17:00-18:00 | PASS |
| S-15 T3 | unit | same | lost save then retry creates each class once | PASS |
| S-15 T4 | unit | same | partly saved run: preview offers only the missing date | PASS |
| S-15 T5 | unit | same | changing the rule hides old list and Create until new preview | PASS |
| S-15 T6 | unit | same | offline: nothing created | PASS |
| S-15 T7 | unit | same | double tap on Create saves once | PASS |
| S-15 T8 | unit | same | 0 and 53 occurrences refused, 1 accepted | PASS |
| S-15 T9 | unit | same | month-end start | PASS |
| S-15 T10 | unit | same | overlapping rules, second skips the first's dates | PASS |
| S-15 B1 | browser | none | the repeat card in a real browser | NOT RUN: the card is reachable only through Schedule > Add a class with a batch; the component test drives the same code with injected services, so a browser leg was left out of this pass |
