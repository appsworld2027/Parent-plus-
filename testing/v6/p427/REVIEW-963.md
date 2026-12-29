# PR #963, right child (with #961 inside)

## Third look, 29 Dec 2026: MERGE on 547fe0d015e013db3aea394fd4cbe99a1daebe37
- N1 is QA-DEF-15091. The repair is the one tried below, taken unchanged; `pilot/development` de4efbafc is joined. Only that difference was judged.
- My own lines again (11,136): **new leaks against the base 140 -> 0**. Endings (1,030 lines): none new. Name and memory tests: 664 of 664. Typecheck passes.
- Still open and old: the principle of the endings (P432), the unlisted child in Gujarati lines and the many questions (P426). No pilot with a coach who speaks Gujarati before those are in.
- As the repair was my proposal, its idea has been judged by nobody else. The result was measured.

---

# Round two (the head before)

**Head 2343c8280d2cf1c57e7c734b3bef23c3fe7e7263** against `pilot/development` de4efbafc4675d3b4ea94dff2bebcffe9eb86d53. Independent reviewer P427, 29 Dec 2026. Wrote none of the code. All names are invented.

**Verdict: CHANGES. B1 is repaired. One other blocking finding, and it is new in this PR: the base held these lines, the head sends them. A repair of two lines was tried and works.**

## B1, the ending "-નું": repaired
- "રેહાન મીરાનું કામ જોયું" no longer reaches Rehan's parent: 20 of 20 leaks gone with my ten names, on the body and on the sorted line.
- It also closed short-vowel spellings nobody had reported: "-ચિ/-કિ" in Hindi letters, "-નિ", most of Punjabi and Odia. 1,030 lines of mine in nine scripts: leaks 898 -> 698, **none new**.
- Nobody wrong is ticked: 2,176 words against 59 listed names, 17 change. Nine are the ending itself, eight (हेमन्त with a Hem, निशान्त with a Nisha) are asked, not ticked. (Before, the coach was asked too, but without the name in the line.)
- P415's open point about the database: `name_canon` is applied to the text there too (`202612231997`, line 97). Read, not run.
- The PR's ten test files on this head: 700 of 700. Typecheck passes. Joins today's `pilot/development` without conflict.

## Blocking
**N1 (QA-DEF-15091). A child on no list called Samman, Niyam, Shabd or Phool is now named to another child's parent, in plain English, also with a capital. The base held every one of these lines.**
- "Rehan copied Samman", "Rehan saw Niyam and waved", "Rehan liked Phool's drawing", "Rehan and shabd did well": ticked on Rehan and let into the message to Rehan's parent.
- Measured: 80 sentences new as a line, 60 of them also through the sorting; 58 names, 11,136 lines. The check before sending (`namesIn`) says nothing either, 5 of 5.
- Cause: `src/v6/memory/names.ts`, `maybeSomebody`: the PR adds `aThing(k)` to `known`. So the new list of Hindi class words excuses a word everywhere, also "capital inside an English sentence", which the base always held. **89 of the 257 Latin words of that list** open this way; most are no names, these four are.
- P415 saw six such lines, in small letters only, and called it a rare limit. It is wider: with capitals too, and in more places of a sentence.
- Not the known gap of P426: that is Gujarati lines, and it is old. This is English and new.
- **Tried in a throwaway copy** (`pr-963-tried-repair.diff.txt`): in Latin letters only the PR's own `NEVER_CALLED` list excuses. **New leaks 140 -> 0**, and 655 of 655 name and memory tests pass. Dropping `aThing` altogether is too strict ("Helped with cleanup" is held).
- Asked for: that repair or a better one, and a test with these four names, small and capital, in "copied N", "saw N and waved", "N's drawing", "and N did well".

## The principle behind B1 is wrong (old, as on the base, not blocking this PR)
A list of endings decides whether a listed child is heard. Every ending not on it leaks: "મીરાનુ" (without the dot, as many people type), "મીરાનેય", "મીરાભાઈનું", Bengali "মীরাকেও", Telugu "మీరాతో". That is the same fault a third time, so adding endings is not the answer.
- `namesIn` already hears most of them, but only as a question, and `toParent` looks at `.certain` alone. The comment in `fromReview.ts` promises "anything that may be another child's name".
- Tried: `toParent` also holds what `namesIn` would ask about: **698 -> 213 leaks**, none new, 1,906 of 1,907 tests pass (it holds "रेहान ने ध्यान दिया"). The rest are Neil, Isha, Jay and Tanvi, spelt far from the Latin name.
- For most names the coach is still asked before sending. For the others nothing is asked. Proposal: give it to P426 together with the unlisted child.

## Too many questions with common names
**162 of 400 lines ask, 0 on the base** (40 names, 10 everyday Gujarati sentences). "-ની", "-ના" and "-થી" ask for 40 of 40 names, "got a prize" for 35. No wrong tick on either side.
- **For the merge: acceptable.** A question costs one tap.
- **For a pilot with a coach who speaks Gujarati: not acceptable** with #963 alone. P426 has to be in first. English and Hindi were not counted again.

## Later, not blocking
1. "ગીતનું કામ", "ધ્યાનનું કામ", "ખુશીનું કામ": the song's, attention's, joy's. With a listed Geet, Dhyan or Khushi the line is now ticked on that child; before it went under the class.
2. Listed, still sent, as on the base: Himmat in Gujarati ("હિંમતની મદદ કરી"), "after will left" with a listed Will.
3. Unlisted children over all: 3,460 leaks on the base, 1,851 on the head. The PR is a clear gain apart from N1.

**Robot-tested:** the above. **NOT RUN:** the full suite, `check:v4-clock`, `check:v4-launch`, browser, the database guard, `review-sort` as installed. **Phone-tested: NOT RUN. Coach-tested: NOT RUN.** No native speaker has read the Indian sentences, mine included.

Repeat: replace `@T` in `pr-963-api.ts.txt` by a checkout, bundle it with esbuild to `base.cjs`, `prev.cjs` (c1af3069), `head.cjs`, and run the probes beside them. In `pr-963-whole-pr` one line is counted as new for a listed child ("જોય"): the name is hidden there, the letters stand in "જોયું". Not a leak.
