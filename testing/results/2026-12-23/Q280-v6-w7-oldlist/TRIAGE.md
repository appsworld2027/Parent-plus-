# Old S1 and S2 defects: what is true at `2ca63775c` (24 Dec 2026)

Desk check by lane TRI: rows, later retests, commits and the code itself were read. No app, server or browser was started. Three existing checks were run on a copy of the commit in a scratch folder (word check, course check, screen-size rule). Left out because others test them now: 13583, 13601 to 13617, 13701 to 13703, 13718 to 13720. 13465 and 13466 are already marked Fixed. 13476 to 13485 are S3. There is no S1 in this list.

| Group | Defects | Rows in the register |
|---|---|---|
| A, fixed with evidence | 37 | 41 |
| B, repaired in the code, not retested | 2 | 2 |
| C, old app only | 5 | 5 |
| D, truly open | 8 | 8 |
| E, cannot tell without a run | 0 | 0 |
| Total | 52 | 56 |

The IDs of the report verdict of 2026-12-23 are all in these rows, except the ones left out above. Every row, with evidence and the shortest test: `TRIAGE.csv`.

## D, truly open, most severe first
All are S2 in the register. The order is by harm to a family or child.

1. **QA-DEF-6207.** V6 has the same gap, on another path. A message to a class, and Tell parents, carry a key made from the moment the sheet was opened, so two phones make two keys and families get the message twice. The database function used by V6 has no check for the same words. Cancelling is safe: the second phone is refused. A coach and an owner together are not covered either, because the key counts per person. The old path (V6 off) also still checks before it locks. Where: src/v6/classes/DayActions.tsx:71 and src/v6/classes/service.ts:44-45 (noticeKey with opened); supabase/candidates/202612231980_v6_back_and_paused.sql:238 (send_batch_announcement: only created_by + request_key); old: 202612070610_staff_coach_announcements.sql:29 (duplicate check before the lock in claim_broadcast). No row of the V6 rounds tests this.
2. **QA-DEF-13464.** Left: in the 16 courses without movement an activity marked as not watched by an adult, or with an empty list of things needed, can still be published. Gone: a month without ages, a blank word as equipment, a missing age or a missing mark are refused. In today's courses three glue activities for ages 3 to 5 are marked as not watched (cr-a-paper-chain, cr-a-sticky-window, cr-a-collage-face). Where: Run by this lane on a copy of 2ca63775c: testing/v6/w7/courses-gate.check.ts, block 2 and 9 ("supervision false: let through in 16 of 27", the same for equipment empty and "nobody watches"); src/curriculum/check.ts, guards.ts.
3. **QA-DEF-13463.** Half of it. The check stops 50 of 98 dangerous lines of the second, independent list (17 before), Hindi and Hinglish 19 of 22, and it now also reads tips, parent answers, offers and week names. 48 pass, for example kicking up to the wall on the hands. One harmless line is refused. Protection is the person who reads before Publish. The readers of the 27 courses found no such line in them. Where: Run by this lane on a copy of 2ca63775c: testing/v6/w7/courses-gate.check.ts, block 1 and 9 (app and database agree on every line); src/curriculum/danger.ts, src/curriculum/check.ts:146.
4. **QA-DEF-13409.** Much better, not gone. The word check now stops 40 of the 45 lines of this finding (5 before) and none of the ordinary ones. Five pass: beads for small children in craft, and four about swimming alone, diving or staying under water when they stand in the general course. A word list cannot catch everything; what protects children is that a named person reads each course before Publish. The readers of the 27 courses found no such line in them. Where: Run by this lane on a copy of 2ca63775c: testing/v6/w7/saf-gate.check.ts (caught 40, slipped 5, ordinary refused 0); src/curriculum/danger.ts; Publish asks for the mark of what was read (202612233000_v6_course_library.sql).
5. **QA-DEF-13202.** The repair was announced in the text of pull request #709 but is not in its files. On a laptop window of 1280 x 800 the phone frame is still 882 (Coach) or 900 (Parent) points high, so the bottom bar lies below the window until the page is scrolled. V6 and the Parent app both stand in this frame. Phones are not concerned. Where: src/ui/PrototypeFrame.tsx:34-35 (fixed heights; no window height used); App.tsx:584-585 (Parent and V6 in it); #709 changed only SpeakLauncher.tsx, ParentApp.tsx, ParentBottomNav.tsx, parent/service.ts; last FAIL Q136-RESP-01, Q137-REV-07 at 13467f52.
6. **QA-DEF-2203.** Coach side in V6 is repaired and retested. Parent bottom tabs, child tabs and colour choices are repaired in the code. Still open in the Parent app: Space does nothing on every checkbox (family to-dos, connecting a coach, media consent) and on the tabs of the coach inbox. Enter works. Where: Open: src/parent/ParentApp.tsx:58 (Check, used at :296, :330, :332, :333) and src/parent/ParentInbox.tsx:14 have no Space handling. Repaired: src/ui/v6/kit.tsx:43 with Q280-v6-w7-retest6 Q280Y-13529 PASS at 3532b46b; ParentBottomNav.tsx:31, ParentApp.tsx:270,:311 (b78d49694, f09f31a82), not retested.
7. **QA-DEF-5505.** Known and kept on purpose (a provisional decision, not one by the founder): who copies the address of a class photo can open it signed out for up to 60 seconds. Parent app; V6 coaches cannot share class photos. Where: src/parent/ParentApp.tsx:245 (60 seconds); src/class-media/portfolio.ts:5 (300 seconds, old coach app only); docs/product/coach-v4plus/05-DECISIONS.md:208; still so in Q78 ADV-08.5 at 2182887143.
8. **QA-DEF-13415.** The next step, the tips and the empty line on Today now follow the coach type. The growth ideas do not: the 13 written lists are read by no screen, and Expansion opportunities is the same for every type. The rest is S3 by the project's own record. Where: src/v6/growth/ideas.ts:14-27 (stepsFor takes no coach type); src/v6/coachType/lines.ts:30 (ideaLine, called nowhere); emptyLine is used at one place, src/v6/today/TodayBody.tsx:70; docs/product/coach-v6/TRACE.csv V6-SCR-44; testing/results/2026-12-23/Q280-v6-w7-retest9/RESULTS.csv Q280L-V6-SCR-44 FAIL at d96e5b0d6.

## E, cannot tell without a run
None. Two rows come close: 4101 (group B) can only be proved with answers held back on purpose, and the second half of 13003 (dark red alerts, old app) names no screen.

## B, shortest tests

- **QA-DEF-2104.** Parent, Explore, Add a family plan, 10:00 to 09:00, Save: read the message
- **QA-DEF-4101.** V6: hold one answer for 40 s while opening Students and while saving in Enrolment: a message with Try again must come and no button may stay locked

## C, old app only
2905, 1902, 12905, 13003 and 6205 concern coach screens that V6 replaced or parked. All five can still be seen when V6 is switched off; the causes of 1902, 12905, 6205 and of the pill in 13003 are repaired there but not retested, and 2905 still lacks the Communication report. None is on the parent side.

## Course texts 13451 to 13475
All 49 S2 remarks in the 21 course rows are gone: each was looked up in the last reread and then in the course file at `2ca63775c`. Swimming is held and is not in the app. 13463 and 13464 are not course texts but the check for new texts; they are in group D. The remaining S3 and S4 remarks that were accepted as not done are named in the rows.

## Limits
No qualified teacher has read the courses. A retest counts for the commit it names, not for `2ca63775c`; the screens of group A were not run again. For 1903, 2410, 5805, 5901 and 902 only the retest was read, not the present code. The hosted database was not looked at.
