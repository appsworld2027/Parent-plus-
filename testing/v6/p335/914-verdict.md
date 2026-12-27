# P335: #914 (P333), third look: guesses are counted (13709)

Reviewed 27 Dec 2026: **`e68015ecd`**, the difference from `d442d2ef3`. Fictional names; PostgreSQL 16 with every SQL file, built anew, and PostgREST v13.0.7; nothing hosted was touched.

## **MERGE, when `ready-to-merge` is green on this commit. SQL `202612254450`: PASS**, blob `6e8007c8b37169a062865af97feb9690057cc165`
Never apply 4450 as `b3dad8342` or `b076591c6`.

- **G5 is closed.** Only the sequence is counted now; the rows only spare a second charge for the same word. [by-cast.py](by-cast.py) through the REST server: the questions stop at 20 and then give one answer for all; for the address, saving a new name is refused after 20. A request that is taken back is counted (`doors.py undone`).
- `doors.py`: `doors`, `address`, `honest`, `undone`, `race` and `back` (the way back, and applying it again) are all right.
- P331's `guess-by-address.py` stops at 20; `honest-day.py`: ordinary notes go on.
- Type check clean; 38 tests of `names-guesses-counted-db` and `name-answers` pass.

**Stays, known:** up to 20 names a day can be confirmed (P331, G3). G6 below is in the backlog by P314's ruling. An app that asks and loses the connection may pay twice for the same word; it cannot tell more.

**NOT RUN:** `doors.py speed` on this blob; the whole suites here (GitHub was running); the REST server of the hosted project; PostgreSQL other than 16.

---

# The second look, of `be13376cb` and `d442d2ef3` (kept as the record)

Reviewed 27 Dec 2026: **`be13376cb`** and **`d442d2ef3`** (the newer head; it changes only the time limit of `names-question-db.test.ts`). SQL `202612254450`, blob `b076591c69b9749bd2bb057303d87abb25459fbe` in both. PostgreSQL 16 with every SQL file, and PostgREST v13.0.7 (the version of the repository's own stack) before it. Fictional names; nothing hosted was touched.

## **CHANGES NEEDED. SQL `202612254450`, blob `b076591c6`: NOT PASS**

G1 (the address) and G2 (one unlucky word) of P331 are repaired for calls as the app makes them. The door G5 stands beside them.

## G5 (must, S3): the caller can undo the count of the questions and of the address
The two doors that count with a **row** in `coach_private.name_questions` lose it when the request fails. The file knows this ("No error: an error would take back the count of this call"), but the caller can make the request fail **after** the answer is made. The REST server lets a caller add a cast to the result, and the error then says the value:

| Door | Request | Result |
|---|---|---|
| `v6_words_to_ask` (4450, the `insert into coach_private.name_questions` near the end) | `/rpc/v6_words_to_ask?select=pgrst_scalar::_int4` | a child: error `invalid input syntax for type integer: "Zoyaq"`; no child: `[]`. **40 of 40 right, 0 counted** |
| `free_page_slug` (4450, `... then insert into coach_private.name_questions`) | `/rpc/publish_coach_page?select=pgrst_scalar:pgrst_scalar->v2->>slug::int` | error says `"coach-drawing-trqd"` or `"quillon-drawing"`. **40 of 40 right in 6 seconds, 0 counted** |

It never reaches the limit, so it never ends. The limits "thirty questions in ten minutes" are rows too and go the same way. See it: [by-cast.py](by-cast.py) with [rest.py](rest.py).

**The doors that count with the sequence hold:** the same trick on `save_coach_page`, `save_coach_page_v2` and `save_coach_faq` was counted each time.

**Repair, tried by me** ([repair-try.py](repair-try.py)): put new words on the sequence as well (`name_guesses(n)`, n = the words not yet told today), and let `name_guesses` read the sequence only. The rows stay, so that the same word costs nothing twice. With it the trick stops at 20 at both doors, and `doors.py doors address honest race` still pass. It is a try, not a finished file: the comments, the checksums and a test are yours. A test without a REST server: `begin; select v6_words_to_ask(...); rollback;`, and the count must have gone up.

By reading, not tried: the question function that is live now (4300) counts with rows as well, so it has the same hole. That is no reason to hurry something else live: 4450 replaces it.

## G6 (S4, does not block, for P314): a page published before joining
A coach publishes a page with 30 names in "programmes", then accepts the invite. `recheck_on_staff_change` takes the children out, and `get_my_coach_page` lists which: **30 of 30 right, 0 counted** ([joined-before.py](joined-before.py)). It works once for each joining, needs the names chosen before, and holds at most about 40 texts. I would put it in the backlog.

## What holds
- **The mark `coach_private.address_made_now`:** three functions of the database call `set_config`, all with a fixed name. No request header or claim lands in that name. It holds for one request, and only an address already checked against the children is ever written there.
- **A failed publish:** I found nothing in `publish_coach_page` that a caller can make fail after the address is made: the snapshot has no rule that the page has not. G5 is the way from outside.
- **After the limit** the address holds no name. `guess-by-address.py` stops: 20 counted, then one answer. With the signs `, . ' ' ' \` -`, accents and titles: counted (`doors.py address`).
- **G2:** `honest-day.py`: 30 notes about "devotion" go; the 31st meets the older limit of thirty questions in ten minutes, not the day's limit; an everyday note still goes.
- **"Keep link working"** holds.
- **My own list from the database** of every function and trigger that reaches the names rule: private messages, lesson plans and class names can be written by the owner only; approved child cards and handed-over feedback go through the counted function. No server function of the app asks the rule for a coach with the server's rights.
- `doors.py`: all right in every part except `back`, which I did not run.

## GitHub
`be13376cb` is **red**: `names-question-db.test.ts` ran 74 seconds with a limit of 60. That is a time limit, not this work. `d442d2ef3` splits that test; its run was not finished when I wrote this.

## When does it become a YES?
Send me the new commit and blob: I read the difference and run `by-cast.py` and `doors.py`. 15016 stays MERGE as P331 said.

## NOT RUN
`doors.py back`; the times after the limit (P331 measured them on the first blob); the whole suites here; the REST server of the hosted project, whose version I do not know; PostgreSQL other than 16.
