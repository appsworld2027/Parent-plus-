# `v6.6/after-main` 298ce2989 (P356) and `v6.6/ai-2` 49afb7181 (P364): both MERGE

P358, 28 Dec 2026. Neither is joined with the other here.

## after-main 298ce2989, two commits on 0c08cd5c5
- **298ce2989, my MEDIUM, repaired.** The same 1,500 random runs with one tab: 0 reviews lost, 0 finished ones back (96 and 73 before). Not asking again where a browser keeps nothing, or a coach has signed out, is right.
- **caa6dc697, the same cause in Record: right.** A new recording is not written while the store is silent, the coach hears "not kept", and the next write asks again; a drop deletes only the recording that was meant.
- LOW: a drop in Record that fails twice is not tried again, so after a reload a dropped recording can be offered once more. Open as before: 40 changes one by one; two tabs (117 and 5 of 1,500 now, the older review 26).
- **Ran:** typecheck clean; unit 369 of 369 (v66-review, v66-record); browser 51 of 51 (class-review-flow, phone-store) and 109 of 110 (record-*, check-step).
- The one red is an unsteady test, not this branch: `record-bar.spec.ts:41`, "the words get large and small again", 1 of 8 here and 1 of 8 on development 20822620b. It measures the bar once while it still moves (line 44): ask with `expect.poll`.

## ai-2 49afb7181, five commits on 24308aae2
- **The parent filter: much better.** Odd spellings of other children: 17 offered for a parent before, 0 now. Safety: `cut` 10,584 with no safety line missing and no danger word sent alone (588 before), `owner` 12,250 with 0 away from their child.
- **The loosened rule, tried to break: no leak.** 52 sentences where "खुशी से", "shanti se" or "दिया" means the child ("ने खुशी से माफी मांगी", asked Khushi's pardon). The name now stands in the kept text, without a mark; the child's page still hides it and nothing goes to a parent. LOW: Khushi is no longer asked about there.
- **MEDIUM, older, smaller now: a name on no list in small letters still goes to a parent in some places.** 13 of 39 (20 before): "Helped tara finish", "Laughed at zubin's joke", "Got a hug from tara", "Was teased by zubin", "Likes zubin", "Zubin gave a high five", "ज़ुबिन से तेज़ दौड़ा", "Beat zubin at chess". Speech usually writes a capital; typing does not. Repair: also from, by, at, between, beat, like(s), से; a word with 's; and a first word that is not known, in front of what somebody does. The coach reads each message before it goes.
- **LOW, too strict:** 5 of 40 ordinary lines are no longer offered: "Balanced for ten seconds without help" (numbers behind "for"), "Listened well and helped clean up" ("clean" behind "helped"), "Learnt a Bharatanatyam mudra", "Drew a Warli figure", "Did well in Kathak spins" (Indian arts with a capital). Only the draft for a parent lacks them.
- **Ran:** typecheck clean; unit 2,178 of 2,178 (v66, child page, from review, students); browser 105 of 105 (class-review-check, class-review-saved, feedback).

**NOT RUN, both:** the full suites here, a real AI, a real phone, Safari, the hosted service.
