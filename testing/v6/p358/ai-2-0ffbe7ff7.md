# `v6.6/ai-2` 0ffbe7ff7, the phone side: MERGE. The MEDIUM of 2f7687820 is repaired

P358, 28 Dec 2026. Only what is new since 2f7687820. The server's own part (services, handler, long notes in parts, real AI) needs its own reader.

- **Another person's difficulty is no skill of the child any more:** my 15 sentences ("Rehan helped a boy who was shy", "Rehan said Aarav was distracted", "Two boys around Rehan were distracted") give Rehan nothing now; before 13 did.
- **A namesake in another class** changes nothing for the exact name (P314's rule): "Rehan was shy" is Rehan's, without a mark. "Meera" where the class has only a Mira is still asked, "Rehan Bose" too.
- Held: 100 of 100 common names in all 7 kinds of note, class of 20: 20; 0 of 154 classmates' names leak; lines without a mark on a doubtful child 32, now 30.

## LOW, `sort.ts` `PEOPLE` and `ofTheChild` (41 further sentences)
- Still taken for the child's own, because the word is not on the list: "helped the shy **ones**", "waited for the **student** with balance trouble", "saw that **nobody** was focused", "comforted his **cousin**, still nervous", "said **they** were distracted", "made his **group** confident".
- Now lost although it is the child's own: "Rehan **is a** shy boy", "is a very confident child", "was the most focused kid", "more focused than everyone", "distracted by his friends". The coach adds it with one tap, and a missing mark is better than a wrong one. Repair: put the words above on the list; "is/was a ... boy" and "than ..." are about the child.

**Ran:** typecheck clean; 1757 unit tests, 139 component tests, 139 of 139 browser tests (class review, check step) PASS. **NOT RUN:** the other suites, real AI, a real phone, Safari, hosted database.
