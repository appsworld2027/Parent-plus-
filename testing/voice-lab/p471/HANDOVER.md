# P471, handover of the Results part (30 Dec 2026)

Branch `voice-lab/page`, `feat/voice-lab` of ae8da272d merged in. Orders: the brief of P470. Step 3 of P467 is built, robot-tested only; not reviewed (P473 does).

**Done**
- `admin/voice-lab/results.ts` (screen) and `runs.ts` (new: rows, CSV, reasons, emptying). One Delete for each recording, with all its runs. `main.ts`: `wipe()` empties store, `voice-lab-` caches and local keys, then opens the page anew, so that nothing stays in memory. The names of the engines on the phone stand in the picker too.
- Links between Wording, Courses and Voice lab.
- Tests: `results.spec.ts`, `tests/voice-lab/page-results.test.ts`.

**Choices made**
- Tab e gives no `feedbackProviders` yet. `results.ts` takes it as soon as P472 exports it; until then the fixed rules and the server's list.
- An edited prompt without a name: known from the run taken "Into my choice". Tab e has no way to say it through `Lab.choose`.
- The CSV holds the words heard, really said and corrected, and the coach and parent version: only the sound is left out.
- After Delete all the saved choice and the named prompts stay on the server; the page says so.

**Open, not started**
1. Tab d without a second engine: the button to tab b (CONTRACT.md section 2).
2. Tabs c and d: listen for `leave` on the host and call `audio.pause()`, also for sign-out.
3. Nobody can rate a transcript: only tab e writes ratings, so transcripts read "Not rated".
4. A look by eye at tabs c and d at 320 and 390. Only the results were looked at (320 and 1280).

**Red, not from this branch's files**
- `hear.spec.ts` "fits a small phone": 980 wide instead of 360; the same on ae8da272d without these changes (P466).
- `db-lab.test.ts` "saved, listed newest first": red now and then, when two versions are saved in the same millisecond (owner of the server files).
- `page-built.test.ts`: until P470 builds at the join.

**NOT RUN:** a real phone, Safari, a screen reader by ear, the CSV opened in Excel, the real server, `npm run check:gate`.
