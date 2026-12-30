# P467, handover of the page, results, review and doubtful words (30 Dec 2026)

Branch `voice-lab/page`. Orders: the brief of P464, CONTRACT.md sections 1, 2, 7, 9. Steps 1 and 2 are done; **step 3 is NOT STARTED**.

**Done, robot-tested only** (273 unit, 53 of 53 browser tests, typecheck):
- `admin/voice-lab/use.ts` (new): recording, transcript and choice in use, kept on the device; `forget()` clears it. `main.ts` holds it as `using`.
- `privacy()` in `ui.ts`; the header of `/admin/voice/worker.js`; `access.spec.ts`. The event `leave` bubbles to `document`.
- Tabs c and d: `review/engines.ts` tells the desk the engines, so "The engine was not sure" works; noise is always `noisy`; `isMarked` in `doubts.ts`; live rows check nothing; the text about a line and a child. Their specs run on the joined page with `support/words.ts`; `review-room.ts` is gone.

**Next, step 3** (`results.ts` still says "Not built yet."; specs `results.spec.ts`, `tests/voice-lab/page-results.test.ts`):
1. Table, cards on a phone, VL-F-01 to F-06. Wrong words % comes from `hear/score.ts`, only where `truth` is typed. CSV without sound; harmless cells.
2. Delete all: `store.clear()`, caches whose name begins with `voice-lab-`, `inputs.forget()`, `using.forget()`. `Lab` does not hand out the last two: `main.ts` has to give them to `results.ts`. Say before that the model goes too.
3. Save as my choice: from `lab.choice()`; ready = `status()` of the option in `recorders` (P465), `transcribers`, `feedbackProviders` (P468); an edited prompt without a name is refused. Doors `choice`, `choice-save`.
4. Link "Voice lab" in `public/admin/index.html` and `courses.html` (VL-I-07); the page itself already links to both.
5. Widths, keyboard, axe on the page and results (`misfits` in `support/words.ts`); look at the screenshots.

**NOT RUN:** VL-G-03 after a real run in tab b, a real phone, Safari, screenshots seen by a person. Merges only of 6c68e1292; the work of P465, P466 and P468 is not on this branch.
**Known:** Shruti does not start until P466 hands `needle.wasm` over from the page.
**To judge:** tab d compares with ONE other engine, the one under "Checked by" (first the chosen second), not with all others at once as section 2 can be read.

**Open in tabs c and d** (from P461's notes, read after the hand-in):
- Tab d without a second engine: the banner is there, the button to tab b (CONTRACT.md section 2) is not.
- Neither tab listens for `leave`: the player stops only by noticing that its tab is hidden, while playing. Wire `leave` on the host to `audio.pause()`, also for sign-out.
- The time of the transcript in use stands only in the picker above the tab, not in the tab's own text; decide whether that is enough.
- Look by eye at 320 and 390: each word is a 44-pixel button, so long texts may look airy.

**Advice for step 3** (P459, not tried):
- One real table with explicit roles, turned into cards by CSS: `display:block` drops the table's meaning for a screen reader.
- CSV: quote every cell; a leading =, +, -, @, tab or line end gets a ' in front; begin with a byte order mark, so that Excel reads Hindi. `save()` in `ui.ts` gives the file; not tried under the header.
- "Needs download" is not ready either. "Delete one" = the recording with all that hangs on it.
- After the links run `tests/courses-admin-page.test.ts` and the tests of the wording page.
- Notice, inputs, limits and tabs may push the content far down on a phone. No CI workflow runs `test:voice-lab`, as far as P459 saw.
