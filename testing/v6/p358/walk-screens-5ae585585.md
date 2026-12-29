# `v6.6/walk-screens` 5ae585585 (P354, the slow-phone walk): MERGE

P358, 28 Dec 2026. Two commits on `v6.6/last` aa443602f.

- **Home and Feedback at once.** What was read before is shown only from memory, for the same coach, academy and (Home) day; signing out empties it, also an answer still under way. The server's answer takes over; a refusal takes the old picture away and is said.
- **`useMemory.ts`:** the old rows go when anything was saved (`memoryChanged`), so a class reviewed on this phone is not offered again. Tried: reviewed on another phone meanwhile, slow answers of 2.5 s, "Review Beginners" tapped on the Home of before: the sheet waits for its own facts, the lines join the other phone's review (revision 4), nothing lost, nothing twice.
- **"Approve and send all"** on such a Home waits for the server and sends only when the messages are exactly those the coach read. The lock is taken before the wait, so a double tap sends once. By reading, and the builder's test.
- **End class:** "Please wait…", one request, Home goes on by itself.
- **LOW:** while "Approve and send all" waits for the answer the button is only grey, for as long as that takes; "Please wait…" as on End class would be right there too.

**Ran:** typecheck; 2111 unit, 242 component; browser 252 of 252 (walk-back, today, today-faults, feedback, sent, review) and my case. **NOT RUN:** the full suites, a throttled processor, a real phone, Safari, hosted database.
