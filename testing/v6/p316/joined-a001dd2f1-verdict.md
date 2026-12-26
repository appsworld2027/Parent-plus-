# P316: `v6/v65-build` = `a001dd2f1`, with SQL 4200's new blob

Reviewed 26 Dec 2026: everything new since `d8f240186`. A verdict counts only for this commit and this blob. Fictional data only; nothing hosted was touched.

## May #907 go into `v6/integration` as it stands? **No: C1 first.** Nothing else blocks.

| What | Verdict |
|---|---|
| SQL `202612254200_v6_course_do_not.sql`, blob **`0682293ef14c746895588a0c73cf9a11108f928d`**, with P323 `7fa4220cc` | **PASS**, together with all 40 course files (rules version 10) |
| P325 `afece9b99`, `8f42ca376`, `98e95b3ae` | **CHANGES NEEDED: C1.** N1, N5, Z1, 15002, 15004, 15007 closed |
| P319 `a891947c5` | MERGE; D1 is for P314 to decide |
| P317 `9e3079a7a` | MERGE |
| P318 `78d0fc9df` (T1) | MERGE, T1 closed |

## C1 (S2): in Safari "Copy link" most likely fails, on Share your page and on Create & share
Since `afece9b99` the page is read from the server first and the link is copied after the answer (`PageShare.tsx` `copyIt`, `ShareScreen.tsx`). Safari lets a page use the clipboard and the share sheet only in the tap itself. The coach would read "Could not copy. Open your page and copy the address."
- Shown by imitating that rule in Chromium (`safari-copy.spec.ts.txt`), with a control. `d8f240186`: "copy in the tap", "Link copied", on both screens. `a001dd2f1`: "copy too late, share too late, copy too late", not copied, on both.
- Real Safari: NOT RUN, it is not installed here. The rule is known from reports to WebKit (bugs 244812, 222262) and Apple's forum, read as search summaries only.
- The share sheet after a blocked tab in `channels.ts` has the same weakness; so has the Facebook sentence, but there the message stays true.
- Simplest repair: copy in the tap, read the page afterwards, and say "closed" in place of "Link copied" when it is. The address of a closed page shows a parent only "This page is closed at the moment". A test with Safari's rule belongs with it.

## D1 (S4, a decision): the sport notice on small phones
Since `a891947c5` "not yet reviewed by a qualified coach" on Your page is ready scrolls inside the preview. Seen without scrolling: 0 percent at 320x568, 320x640, 360x640 and 375x667; 94 percent at 360x740; whole at 390x812 and 430x932. No scroll bar hints at it. The founder's words of 16 Dec say "visible". The notice also stands on other screens.

## SQL 4200, new blob
- All 176 patterns of rules version 8 and all of version 9 are kept; one was widened ("hold in your breath"). 2,370 library texts: none newly stopped, none let go.
- PostgreSQL 16: stops at a foreign function and at my earlier blob `fe4a68322`, changing nothing; applied twice; way back and forward; grants, `immutable` and search path unchanged; 79 lines the same in app and database, both ways of reading; the 40 course files load, no course has a problem; texts of 60,000 to 160,000 letters under 35 ms.
- `md5(prosrc)` before `1d4baee0f50fe120badfd7426ecae2d9`, after `af07bc20cffcc4543d85c39f18617d05`.
- My earlier lines are stopped, except "Hold in your breath" and "Hold breath and count to 20" outside movement courses, as P323 says. Of 33 new lines I made up, 5 are stopped in movement courses. Not stopped, for example: "Tell no one", "What happens here stays here", "Say you fell at school", "Delete the message after reading", "Push through the pain", "Sit on the coach's lap". I would add these six later (S3). A list of words cannot carry this alone: the admin who reads each course before publishing stays the real guard. One of 29 harmless lines is stopped.
- S4: in the app a text of 100,000 letters that repeats "keep this" or "your parents" takes 6 to 10 seconds. The time grows with the square of the length; a line of ordinary length does not notice it.

## Ran on `a001dd2f1`
- All unit tests twice: 11,476 pass, 2 expected failures, no late error either time. Component: 3,130 pass.
- Browser, 13 names, 416 tests: 415 pass, 1 fails: `schedule.spec.ts:14`, drawing, the app 6 points longer than V6. Repeated: 15 of 15 pass here, 15 of 15 on `b3ad5d6bb`. It fails once in 16; the cause is not known. Watch it on GitHub.
- `access.big-text` is green, Your page at 320 included (Z1 closed).

## NOT RUN
Safari, a real phone, anything hosted, the other browser files, `npm run check` as a whole.
