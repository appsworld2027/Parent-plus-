# #935 `v6.6/review`, commit ca668b7a5: CHANGES NEEDED

P358, 28 Dec 2026. Read against 10-V6.6-CHANGES 4.3 to 4.7, not against the builders' tests. The sorting, `toParent` and queue findings were run again by me on ca668b7a5 (`probes/verify.probe.txt`); the rest was run on f03af527e, one commit earlier, by a helper against the real SQL (`probes/outbox.probe.txt`). To run a probe: copy it to `tests/<name>.test.ts`. No screen calls these parts yet, so nothing reaches a coach today.

## HIGH

| # | Where | How to see it | Smallest repair |
|---|---|---|---|
| H1 | `src/v6/outbox/live.ts:104`, `outbox.ts` (`keep`) | Save L1 offline ("kept"), connect, add L2, the joined save is refused: the phone holds nothing. **L1 is lost** | After a refusal of a joined save keep the item as refused, or put the earlier one back |
| H2 | same | L1 was refused later and stays on the phone; the coach saves L2 for that class: **L1 is replaced without a word** | Never replace a refused review unless its words were taken over |
| H3 | `src/v6/review/sort.ts:64` | "Rehan kicked Aarav during football", "Rehan kicked him after football", "Rehan kicked the ball at Aarav's face": **no safety mark**, ticked. The two free words before "ball" swallow the child | Only listed adjectives before "ball"; no ball rule when another child, him or her is the object |
| H4 | `supabase/functions/voice-draft/splitByChild.ts` (shared list; its owner decides) | "bit", "scratched", "were fighting": no safety mark | Add the words to the shared list and to `reviewSafetyWords.ts` |
| H5 | `src/v6/memory/rules.ts:141` `toParent` | Helped Arav / आरव / Mira (list: Meera) / zoya (left): offered **for another child's parent**; the child's page hides all of them | Also require that `classmates()` changes nothing |
| H6 | `sort.ts:38-46, 78-90`, `_shared/review/names.ts` `labelFor` | Mira Shah and Meera Joshi. "Meera was shy but Mira was confident": one question, text "Shy but **Meera** was confident"; the answer Meera gives her Mira's praise. "Mira hit Meera" becomes "Hit Mira" | One question for each place the name stands, each shown as it was said |
| H7 | `sort.ts:36-46` | List: Rehan Khan. "Rehan Shah was shy": a **ticked** line on Rehan Khan, "A classmate was shy", and a question "A classmate Shah was shy" | A first name followed by an unknown capitalised word is one question |
| H8 | `sort.ts:90` | "Rehan was shy at first but became confident and Aarav was tired": Rehan gets "Shy at first", needs practice, and the idea "Give Rehan more time on confidence". The meaning is turned round. The prototype does it too; 4.4 "each child gets only their own part" does not allow losing half of it | Take the following clauses too, until another child is named |

## MEDIUM

- **M1** `src/v6/outbox/Host.tsx:14`: a review that is sent later falls into the students' sentence: "0 students added" (read, not seen on screen). A sentence of its own.
- **M2** `src/v6/outbox/review.ts:29-32`: the phone's own review is refused as another phone's when the answer is lost twice with more added, or when the lost save held only My teaching lines or only taps. The server has it all, the coach is told it was not saved. Compare reflections too, and keep the revision that was really sent.
- **M3** `live.ts:104`: `find` and `keep` are not under one lock. Two overlapping saves with different words: one is lost, both said "kept". Join inside `change`.
- **M4** `Notice.tsx:44`: always "reviewed on another phone meanwhile", also when the access was removed, the review was deleted, or it was too long. "Open Feedback" marks it told, and no screen shows the words; after that signing out does not ask and deletes them. Keep the hint, say the true reason, count a told review as unsent.
- **M5** `review.ts:16-24`: two valid offline saves can join to more than the limit (20 + 20 My teaching lines, limit 30): all refused.
- **M6** server without V6.6 tables: reading is quiet, a save is refused for good. Treat 42883 and PGRST202 as "later" for a review.
- **M7** `rules.ts:80, 99, 120, 156`: a child who left still stands in "Remember for this class" (and takes one of three places), "Needs attention", "Needed practice here". The prototype goes through today's children. Take the list of children who are in the class now.
- **M8** `sort.ts:52-58`: "no longer confident" and "has no focus" count as going well; "not shy" as needs practice, with an idea from it.
- **M9** `sort.ts:69-70, 100`: "I think the beam walk did not work" makes an activity "I think the beam walk"; "never worked" and "went on too long" count as **worked**. Match a known activity first; add never, wrong, too long.
- **M10** `sort.ts:90-91`: "Rehan was shy with Aarav but confident with Ria" gives Ria "Confidence, going well" and an idea. A skill only where the child is who the clause is about.
- **M11** `sort.ts:75-79`: dictation without a full stop gives one line of 2,633 letters; the database takes 500. Split it before the coach sees it.
- **M12** `sort.ts:98`: "i spent too much time explaining" (small i) goes to The class, which an owner reads, and not to You.

## LOW

- "I did not talk too long" gives the idea "Start with a shorter explanation". `nextFor`: "Next time I will…" stands under a child called Will. `lastTime` writes "aarav and Rehan fought…" with a small letter. Reading stops silently after five pages.

## Held

Every sentence of 4.5 at 1, 2 and 3 classes, up after work, mixed; one class twice; a cancelled class keeps its note; dots; then and now; covered only by the coach's answer; no score or "mastered". Two Miras in separate sentences, Arav for Aarav, Hindi and Marathi names, Ria and Riana, Will, Dev, Khushi, a child of another class, "he" after two names: asked or kept apart. Next time give Rehan more paint goes to Rehan. No idea from a safety line or an open question. One lost answer, double tap online, two phones, class cancelled, child left, another person on the phone, paging over equal times: one review, nothing lost.

**Not a fault of this lane:** `class_memory` gives no row for a class with ticks only (sent to P342). Classes joined meanwhile refused an invited coach on the SQL in this branch; `v6.6/database` 801204c91 has a repair, which I read and did not run.

**Ran:** the lane's own and touched tests on f03af527e, 127 PASS; typecheck PASS. **NOT RUN:** the shared cards beside the prototype in a browser (no screen draws most of them yet), a real phone, the hosted database, two real connections at once.
