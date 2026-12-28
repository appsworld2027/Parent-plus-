# P344 on #930 `v6.6/database` at c0f0cc6c7843bac81b99c7ba90d2b3cb92c3061f: MERGE when its checks are green

28 Dec 2026. Independent: P344 wrote nothing of it. PostgreSQL 17.12 with all 273 live SQL files, then the six files of V6.6. Nothing hosted was touched; nothing is applied. How to repeat: `attacks-930.txt` with `testing/v6/p342/pg.sh`.

**Correction.** I first tested e783ed57a and reported a HIGH for e17571d95: a picture with two children, or of another child, could be shared. e17571d95 had already closed it. On this commit all three ways are refused before the upload.

| Asked | Result |
|---|---|
| Additive only | PASS. Of the whole catalogue (functions, rights, columns, checks, triggers, policies, indexes) only this existing part changes: 3 checks of `class_media`, 4 function bodies with the same signature and rights, 1 view with one more column. In the four bodies the added conditions are true only for the new rows (read line by line) |
| `main` keeps working | PASS: 256 older test files that open a database, V6.6 inside: 3,260 passed, 2 expected failures, 0 failed (run on a4a86ff49; since then only the way back and head comments changed). As P342 says, most of these databases hold the changed objects, not the new tables |
| Run twice, wrong order | PASS: twice gives the same catalogue; 1050 alone stops and changes nothing |
| Way back | PASS: 1050, then 1000 to 1040: the catalogue is exactly as before. (The older text in file 1000 stopped with an error on PostgreSQL 17; replaced in this commit.) Closing file 1900 and its way back: exactly undone |
| Rights | PASS: owner, admin, coach, other coach, removed coach, rival owner, parent, anonymous, on 8 tables and 6 reading functions. My teaching and Recordings: only the coach. No new function for `anon`; every one has an empty search path; nobody signed in writes a table directly |
| Taking over | PASS: another person's review, line or recording cannot be changed, moved or deleted by its id |
| Races | PASS: `race.mts` 12 of 12 |
| Picture | PASS: only the right parent reads it; not after taking back, a no to photos, sharing or (still of a video) videos, disconnecting, leaving the class; the paused family of a whole class gets nothing. Then no address works and the file is on the list; one hour unshared: on the list too. It cannot be used in another message |
| Caption | PASS: other children in 7 spellings, Hindi too, refused or asked; to a whole class no child |

| Severity | Finding |
|---|---|
| LOW | A cancelled class: `prepare_moment_picture` accepts, the picture is uploaded, `share_moment_picture` then answers 22023 without a hint. The sweep removes the file after an hour |
| LOW | `share_moment_picture` sent again after taking back returns the old answer, `parents: 1` |
| LOW | `save_class_review` sent again after a moment joined returns revision 1 while the row is at 2: the same phone is then told "changed on another phone" |
| LOW | A review of a class that has not begun is accepted |
| LOW | A course code of the wrong form answers 23514 without a hint |
| LOW | Refused children answer "not in the class on that date" also when the reason is "two children can be seen" |
| QUESTION | "No child can be seen" with a line about Mira goes to the whole class. Right for a photo of her drawing; wrong if she is in it. The database cannot tell. For P314, the lane may leave it |

**Before it is applied:** file 1050 stops unless four hosted functions have exactly the text of the repository (md5 in its head): compare them read-only first. `202612281060` waits for the Edge Function `picture-cleanup`, which is on no branch yet: until then a picture taken back is out of everybody's sight, but its file stays.

NOT RUN: anything hosted; the real Storage service (here only its table and rules); a real phone; speed with years of data (P342 measured it, I did not).
