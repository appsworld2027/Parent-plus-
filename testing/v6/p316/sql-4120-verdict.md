# P316: SQL `202612254120_v6_page_own_name_stays.sql`

Reviewed 26 Dec 2026. Blob **`6eb45633ce67cd43a47747bbf07a5b8d3f2a9894`** (`v6/v65-server` `ee46565e1`): **PASS**. The verdict counts only for this blob. Founder, 26 Dec 2026, in P316's chat, asked "Should a coach's page link keep working if a child with the same first name joins later?": "Keep link working".

**The founder's decision holds for families only once the app has its part**, which is not built or reviewed yet: with `address_made` true, `hasAddress`, `linkOf` and `safePageUrl` must no longer refuse the address, or the app goes on handing out the 64-character link.

## P318's questions
1. **Is there a later check that should still close it? No.** Of the functions that know the children's names, only `recheck_published_page` and `publish_coach_page` look at the address. Saving the page does not, so a coach with such a child can still correct area, age and FAQ. The visitors' readers do not ask. The page's other words are checked as before.
2. **`got !~ '^coach-'` is right.** `free_page_slug` never takes "coach" as a name.
3. **`address_made` is right**, and no visitor is told it.
4. **A child called Chess and `rohan-chess`: leave it as it is.** The word is a subject from a fixed list of 26, or "classes"; the whole address is made from the coach's name and that list, so it says nothing about a child. To the letter would close printed codes for a chance likeness and protect nobody.

## What was tried (PostgreSQL 16, fictional names)
- `own-name-attack.mjs <port> <folder>` on a fresh database: 20 checks, 0 bad. Child joins later; page corrected and published again; FAQ saved; numbered address; a child in a class the coach only teaches at another academy; typed once, never made; another coach; a guest asks the record (permission denied); applied again; 4100 cannot run over it.
- 25 first publishes against a child joining at the same moment: 11 with the own name, 14 with letters, nothing else.
- P318's `race.mjs`: 96 checks pass. P318's tests: 17 pass.
- My first two runs showed wrong lines: three wrong expectations of my script, then names used up by the run before. The numbers above are from the third, on a new database.

## To know (S4, no change needed)
- Addresses given before this file count as typed and still close. 4100 is live on `parentplus-dev`, so **apply 4120 before real families come**.
- A coach who later goes by another name keeps the old address, also when a child with the old name joins: printed codes go on working.
- An address typed only in a draft, never public, and then made by the server counts as made.

## NOT RUN
Anything hosted, the app's part.
