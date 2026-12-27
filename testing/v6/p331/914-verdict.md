# P331: #914 (P333): guesses are counted (13709), parent Home left open (15016)

Reviewed 27 Dec 2026: **`3da1f188a`**, against `7cdf0cfab`; SQL `202612254450`, blob `b3dad83424820f7d870bc9abbe41bf96500b846e`. A verdict counts only for these. Judged by P314's ruling: the rule stays as strict as it is; the 21st answer tells nothing, by words or by time; an honest coach goes on; parallel calls do not get past the count. Fictional data only, PostgreSQL 16 with every SQL file; nothing hosted was touched.

| Item | Verdict |
|---|---|
| 15016, the parent's Home (`useNow.ts` and its three users) | **MERGE** |
| 13709, `202612254450`, blob `b3dad8342` | **NOT PASS**: one door is not counted |
| The branch | **CHANGES NEEDED** |

## G1 (must, S3): the web address still tells every name, without a count
`page_guesses_counted` reads the call name as it was typed. `free_page_slug` (`202612254100`) reads it otherwise: it takes `. , ' ’ -` and accents out first. "Zo,ya" is two words for the counter and "zoya" for the address.
- An invited coach saves the call name "Zo,ya", empties the address and publishes. No child Zoya: the page gets `zoya-drawing`. A child Zoya in a class that is not theirs: it gets `coach-drawing-nkqq`.
- **40 of 40 guesses right in 9 seconds, 0 counted** ([guess-by-address.py](guess-by-address.py): 30 children, 10 invented names). It never reaches the limit, so it never ends.
- The other spellings I tried (`Zo.ya`, `Zo-ya`, ``Zo`ya``, `Zóyá`, a Cyrillic а) are counted.
- **Repair, not tried:** count the word as the address will use it as well: the same steps as in `free_page_slug`, for `coach_profile.call_name`, `provider_profiles.name` and `profiles.display_name`, whichever of them it can fall back on. Safer still: one private function for "the word of the address", used by both, so that they cannot part again. Test it with every sign that `free_page_slug` takes out.

## G2 (should, S3): an honest coach can lose the day through one ordinary word
A child Dev in another class, and a coach who writes about "devotion" and "devoted": every such note costs one, although the coach has already said that the word is ordinary, and each new word one more. **At the 17th note it stops:** "Too many questions. Try again tomorrow." ([honest-day.py](honest-day.py)). Before this file 40 such notes would have gone.
- How often: in 15 made-up feedback lines and 250 lines of the library, with 40, 100 and 300 made-up children, no line was refused outright; asked about were 0 to 2 lines in 250 up to 100 children, but 17 in 250 and 1 in 15 ("first") with 300. So it needs a large academy or an unlucky name, and the coach can choose another word.
- **Repair:** give the count back when every word asked about was already told to this coach today (`name_questions.words` has them). That tells nothing new.
- P314 may rule that this waits; then it belongs in the backlog. As G1 needs a new blob anyway, I recommend doing both.

## What holds
- **Same answer after the limit:** by words, for a child and an invented name, at every door P333 names (41 checks of `doors.py`, run by me). **By time** too: with 320 children 3.4 and 3.9 ms for a child, 5.0 and 4.5 ms for an invented name; the refusal comes before the children are read.
- **Parallel calls:** sixty guesses, thirty at one moment, 20 told, no deadlock. The count is kept in a sequence, so a refusal cannot take it back; the lock is held for the person until the request ends.
- **Read-only requests** stop before a name is looked at. Nobody signed in can read or move a counter.
- **Every path to the names rule**, listed by me from the database itself, not from the file: notes, class messages, page, answers, names of the coach and both question functions. Class names on the own page tell nothing (every unknown word becomes "Class group", child or not); lesson plans and private messages are the owner's only; a name cut over two fields or two lines of a programme is not heard by the rule, so it tells nothing either.
- The way back brings the old functions back, and the file can be applied again.

## Findings that do not block
| | Sev. | What |
|---|---|---|
| G3 | known, ruling | "No" costs nothing, so up to 20 names a day are still confirmed. A small academy is read out in two or three days. The founder should know this when it is reported as repaired |
| G4 | S4 | The file names `testing/v6/p333/race.py`; the test is `doors.py race` |

## 15016
Right. One clock for the three places; a date the parent chose stays; no new question to the server for a class that ends; one for the new day. The attendance list itself stands only outside production, behind its switch.

## Ran by me on `3da1f188a`
Type check clean; 82 unit tests (the new file, the few questions, the answers); 40 component tests of the parent app; `doors.py` doors, race, speed and back on PostgreSQL 16, with 4400 and 4410 put in before it.

## When does it become a YES?
Send me the new commit and blob: I read that difference and run `guess-by-address.py` again. 15016 needs no second look.

## NOT RUN
The whole suites here (GitHub was still running); PostgreSQL other than 16; anything hosted.
