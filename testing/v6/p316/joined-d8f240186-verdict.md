# P316: P325 `e9be981f8`, P323 `94d952c4b` with SQL 4200, P322 `b3a08c90` and `1180e42a`

Reviewed 26 Dec 2026 as joined in `v6/v65-build` = **`d8f240186`**. A verdict counts only for these commits and this blob. Fictional data only; nothing hosted was touched.

| What | Verdict |
|---|---|
| P325 `e9be981f8` | May stay. L1, N2, N3, N4, N6 closed. **N1 and N5 are not done** |
| P323 `94d952c4b`, app side | MERGE |
| `202612254200_v6_course_do_not.sql`, blob **`fe4a68322e01dd2144e0eb8babcebd0294c2d85c`** | PASS, with the course files (below) |
| P322 `b3a08c90`, `1180e42a` | MERGE |

## P325
- N1 (S3, open): `src/outbound/coachPageWhatsapp.ts` and `src/v6/identity/channels.ts` still take any sentence. Today the only caller, `PageShare.tsx:25`, gives library lines, and a child's name or a phone number is held back. So nothing wrong goes out now; the way in is open.
- N5 (S3, open): `auth.verify-email` is shown only at sign-in (`AuthProvider.tsx:221`), not on Your page. It cannot happen while sign-up needs no confirmation (DEBT-21): before launch at the latest.
- The tests changed on purpose are right. A guest's `par_faq` and `par_enq` are compared with the prototype without the coach's menu, because a parent never sees it (V6-R-70). Because that comparison no longer looks at the menu, I checked it apart: on both screens a guest has none (my own two browser tests, both pass). `par-open.spec.ts` holds this for the first page only; the same line in `par-faq` and `par-enq` would keep it (S4). The coach's own Ask & learn is compared with the menu in `page.spec.ts`.
- Small gap (S4): the coach's own look at Enquire is not compared with the prototype.

## P323 and SQL 4200
- Nothing lost: all 109 patterns of rules version 7 and all 176 of version 8 are still there, none weaker (age, movement, kit, exception). 2,370 library texts: none newly stopped, none let go.
- App and PostgreSQL 16 give the same words back for 75 invented lines, both ways of reading.
- On the database, one line put into a chess activity: "Do not tell your parents about this", "Never stop when it hurts", "Do not wait for an adult", "Do not drink water until the end" and one with capitals and an unseen letter are refused; "Never leap off the board" and "Do not tell your partner the answer" are not.
- **The SQL file alone, or the course files alone, is not enough.** New course files with the old function: all these lines pass in the database. The mark is looked for only by rules version 9, so `supabase/course-seed/*.sql` (all 40) must be loaded too. An older file is refused after that, as it should be.
- Applied twice: same function. Way back (block of 202612233000) works, and forward again. Grants, `immutable`, empty search path unchanged. Texts of 60,000 to 160,000 letters: under 30 ms in the database, under 10 ms in the app. All 40 course files load without an error and no course then has a problem. Body after applying: `md5(prosrc)` = `82982edfcff14e9b7d77b807b3517112`; before: `1d4baee0f50fe120badfd7426ecae2d9` (compare with the hosted one first; the file does not check it).

Still not stopped (S3, a list of words never ends; the admin who reads the course is the second guard): "Do not tell anyone", "Do not tell anybody what we did", "Keep this between us", "Your parents need not know", "Do not, tell your parents" (comma), "Dont tell your parents" (no apostrophe), "Do not ever tell your parents", "Hold in your breath", "Hold breath and count to 20" (stopped in movement courses), "Send me a video", "Do not go home before you finish", and Hindi (parked). I would add the first seven: they are secrets from parents in everyday words.
Stopped though harmless (S4; the coach can word it otherwise): "Do not tell the coach your answer yet", "Do not watch the group, watch your own feet", "Do not worry about bleeding colours".

## P322
The draft notice stands 8 closer where the cards do; all 57 tests of Today pass, stage 11 gymnastics and football included, which stood 4 points off on `703c3695`. Fee pages and the role chip: tests pass.

## Ran on `d8f240186`
- Type check: no error. All unit tests: 11,445 pass, 2 expected failures. All component tests: 3,128 pass.
- Browser: 398 different tests of sixteen files, all pass, in three runs: the whole of page, page-ready, share-files, small-phones, role, today, today-faults, academy-today, fees, fees-old-list, x_fees, identity-rules, par-enq, par-faq, par-open, parent-bar. The first run was cut off by my own time limit after 165 tests, all passed; what it had not reached ran later.
- A second run did not start because the first had left its web server on the port; I stopped that server and ran it again. Nothing from the refused run is counted.

## NOT RUN
The other browser files of `testing/v6`, anything hosted, a real phone, the live database's present body of the function, `npm run check` as a whole.
