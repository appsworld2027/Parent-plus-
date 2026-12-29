# Review of PR #972 by P436 (independent; wrote none of it), 29 Dec 2026

Head `1ad399a7d5acff13221754eaed04a9e30c5ed42f`, base `de4efbafc4675d3b4ea94dff2bebcffe9eb86d53`. Fictional data, disposable databases.

**Verdict: MERGE** (a candidate file; merging applies nothing).
**SAFE TO APPLY: NO, not now. Only after a release of the app whose picture screen can go on after this question** (finding 1). The SQL itself is sound.

## What stops applying it now
**1. In today's live app a coach loses the shared picture and its caption (lost work; the app's fault, met far more often with this file).** A caption "Reehan danced" beside a Rehan: the phone finds nothing, the recording is saved, then the server answers P0409. The live app (`main` 6f96e060c) shows "The caption may name another child. Your recording is saved." It asks nothing, names no word and has no "try again"; a second call sends the old words again. The picture is in memory only and is dropped when "Saved" closes. So "until then the coach writes the caption otherwise" (PR text and DATABASE_CHANGES.md) does not hold: there is no place to do it.
- Proof: `live-picture.probe.ts.txt`, 1 of 1 passed on `main`. The way out of the memory (`drop`) was read in the code, not clicked in a browser.
- Compared with the base: the dead end is older (any P0409 on a caption); without this file the server lets this caption through.
- #970 (0e3cbfe4f) is open and closes only part: its phone rule asks for "Reehan" and "Reehankhan", not for "Reehanji", "Reehans", "Reehanbhai" (run), which the server asks about. Smallest full step: on P0409 the picture screen keeps the picture, asks with `v6_words_to_ask` and sends again.
- Not a reason against the merge: stopping the wrong child is right, and nothing is applied by it.

## Later list (not blocking)
2. **A class's own name changes for parents without a word to the coach.** `class_name_for_families` also uses the check: "Neel painting" beside a Neil becomes "Your class" wherever parents read a class name (messages, also old ones, attendance, teaching plan, fees, pictures). Nobody can answer for it. Safe for privacy, the known behaviour for doubtful words, but missing in the PR and in DATABASE_CHANGES.md.
3. Correct the sentence about captions in DATABASE_CHANGES.md; it is the condition for applying.
4. A child's card with a doubtful word: the live screen says "Check the connection and try again", which never helps. Older fault, met more often now. The server would accept an answer for the whole text; the screen never gives one.
5. Still no question: "WellDoneReehan", "Ree han", "Ree-han", "R e e h a n", Rihan, Reyhan, and the Hindi and Gujarati long vowel beside a Latin "Rehan". Same on the base.

## Answers to the questions
| Question | Result | Evidence |
|---|---|---|
| Every way refuses a clear child, asks about a doubtful one | PASS for class messages (three functions), private chat, notes, card. Feedback and caption: read in the code, and the builder's test of them passed here; not probed by my own SQL | `probe-972.sql`: base lets "Reehan" go, new answers P0409 |
| Coach goes on after answering | PASS on the server for messages, private chat, notes, card. FAIL in the live app for a caption (1) and a card (4) | same, and the live app's code |
| Live app, other screens | Class messages, private chat and voice notes fetch the server's words and ask; the older screens keep the text and say why. Read in the code, not run | `main` |
| Existing rows | PASS: the triggers fire on insert or on a change of the words only; taking feedback back needs no answer; an old message is still read; a draft is never stopped and stays after a refusal | `probe-972.sql` |
| Rights, search path, SECURITY DEFINER | PASS: no grant differs but for the two new private functions, which nobody outside may call; both with an empty search path, not SECURITY DEFINER | list of all functions before and after |
| Names in errors, second academy | PASS | `probe-972.sql` |
| Invited coach, hidden child | PASS: asked, answered, saved; the same word 24 times locks nobody out | `probe-972-coach.sql` |
| Nothing let go that was stopped | PASS: 1,500 random texts, 0 refusals changed, 0 questions lost, 126 new ones (both files together) | `diff-972.sql` |
| Order, second run, way back | PASS: 1000 without 3700 stops and changes nothing; 1000 twice is the same; 3700 afterwards stops; the way back restores what 3700 leaves; `202612281900` applies before or after it | PostgreSQL 16, live order (281 files) and from empty (284) |
| Speed, best of three | PASS: 200 children 51 / 166 / 231 ms (70 / 1,000 / 2,000 letters), base 82 / 217 / 364; 500 children 168 / 351 / 560; 10,000 odd letters with 500 children 3.9 s, base 5.6. The machine varies; no slowing seen | `speed-972.sql` |
| Hosted project as expected | PASS: `name_check` 4b0bc8de90df58adc30f044284f0ad0f, `names_classmate` 9fb9c0a56197718594845676a69267e2, `share_moment_picture` 3d3e0607e5061db2ffea5abf47506b78, `name_key`, `name_tidy`, `name_capital`, `name_separators`, `name_ended`, `name_bases`, `name_twins`: all as the two files ask for. PostgreSQL 17.11 | one read of the function catalogue; no row of data read, nothing written |
| Builder's test | 37 of 37 passed | `tests/names-long-short-db.test.ts` |

`202612253700` alone: applies cleanly and no fault was found, but it was tested together with the new file. Whether the live phone asks about everything it asks about was not proved, so finding 1 is open for it too.

## NOT RUN
Hosted application; PostgreSQL 17; browser and real phone; a real file store; the full `npm run check`; the live screens other than the picture (read only); PR #971 (no head received).

## Run again
`testing/v6/p318/pg.sh up <port> '202612281900|202612291000'`, copy the database, apply the two files to the copy, load `worldSql()` of `tests/v66-database.ts` into both, then run each `.sql` here on both and compare.
