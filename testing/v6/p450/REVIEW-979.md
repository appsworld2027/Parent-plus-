# Review of the release #979, as a whole (P450, 29 Dec 2026)

**Verdict: MERGE, for exactly d9b3c46aa4ce82420eb3e324cca30e2ce057a410, once GitHub's own full run on this commit is green** (at the last look: 9 passed, none failed, 21 still waiting or running). No blocking finding. P450 wrote none of it and changed no product code.

| Question | Result | Proof that was run |
|---|---|---|
| Contents | PASS | The files equal c888279fa; joining it with 6f96e060c again by machine gives the same tree (f596c7476), so nothing of `main` is lost |
| Every part had an independent MERGE on its merged head | PASS | #958 p398, #962 p407, #954 p414, #960 p413 (d717b0567), #955 p428, #970 p429, #967 p421 (04ba18503), #963 with #961 p427. No part is without one |
| Class review by writing, "Kabeer" for Kabir, "Zoya" not on the list | PASS | Two questions stand before Save; "Kabeer" is shown as taken for Kabir; the line with Zoya is marked as harm, stays with the coach and was offered to no parent |
| To parents, answers, send | PASS | All six children opened: no other child's name in any box. "Kabeer" typed by hand holds Approve; "Yes" keeps it held. Two messages sent, each to its own child, under two numbers |
| Doubtful caption ("Rohaan" on Mira S's picture) | PASS | Asked, sharing held, nothing shared. Sharing a clean picture, and one out of a video: 2 of 2 |
| Review saved offline, page closed, opened again | PASS | Sent once, all five lines |
| Another coach's class is never offered | PASS | Unit tests, and the staff-coach tests of `feedback.spec.ts` |
| Voice shows as off | PASS | `feedback.spec.ts`, with a server that answers "off" |
| Open page while another version is published | PASS | The new page went on after the old files were published; `production.spec.ts` 11 of 11 |
| Way back to 6f96e060c | PASS | The old build opened the new one's draft after a lost answer and sent it under the SAME number, so the server can tell it is one message; forward again works. Old code read parked, cleared and numbered drafts |

**Against the live database.** The app calls no database function, table or column that `main` does not call: 203 function names and 62 table names, the same lists. The two changed reads (`academies`, `session_plans`) only moved. The seven files not applied are not newly needed. The new marks for unsure words are optional in the answer, so today's `review-words` still fits. Changes under `supabase/functions` do nothing until they are deployed.

**Runs.** Production builds of this head and of `main`, invented names, a pretend server. Browser: 320 of 322; joined journeys 3 of 3; first download 400, 394 and 541 KB, inside the limits. Units on the joined parts 964 of 964, component tests 122 of 122, typecheck clean.

**Findings, none blocking**
1. The 2 of 322 (`names-seen.spec.ts`, screens 9 and 31) wait for the Personalise screen. They fail the same way on the build of `main`. My build did not set the `EXPO_PUBLIC_PERSONALISED_SPACE` switch those tests normally run with; that this is the cause was not proved. GitHub's run must show them green.
2. A name that is on no list, typed by hand ("Aarav was brave and Zoya clapped"), is not asked about. The same on `main`, so not worse; for the list.
3. `v6-feedback-late-answers.test.tsx` needs 132 seconds alone and passes 38 of 38. It could trip a time limit on a slow machine.

**NOT RUN:** the hosted project was not read, so "not applied" rests on the record; the whole unit and component suites (stopped at my time limit, GitHub runs them); two real coaches at once; a real phone, Safari, a real coach.

**Smoke list for the live address after the release** (invented accounts)
1. Open and sign in: Home comes without an error; Feedback, Voice says it is off and promises no words.
2. Review a class by writing, one child's name spelt differently and one name not on the list: the question comes before Save.
3. Write to a parent from it: only that child's words. Type a classmate's name in another spelling: Approve is held.
4. Turn the connection off, save a review, close, open with a connection: it is saved once.
5. Type a message, reload, open it again: the words are there. Send to an invented parent once; it arrives once.

Probes: `joined.probe.ts`, `caption.probe.txt`, `old-reads-new.test.ts.txt` in this folder.
