# P489 to its successor (30 Dec 2026), branch `voice-lab/words`

Goal: the last page points of the Voice lab. Brief: five points, then all browser specs and `tests/voice-lab` once.

**Done, each test seen failing first:**
- 1, VL-D-05: two misheard names side by side are both marked. `doubt/doubts.ts` `nearNames` asks a stranger of several words again word by word. Nine cases in `doubt-marks.test.ts`.
- 2, VL-B-10: the programs of the engines whose models are here are fetched as the page opens (`main.ts` start, `hear/list.ts` `standBy`, `hear/phone.ts` `rise`). A program that cannot be fetched gives OFFLINE and the text `NO_PROGRAM`, never the memory; when the net is back tab b looks again by itself. The Hindi engine still hears only once without a net, since its worker ends after each run; then the page says so. The label on the card stays "Not on this phone", for the contract has only four states; the sentence beside it tells the truth.
- 3: the swallowed checks in `results.spec.ts` run. One of them was wrong in itself: the page's fixed hint reads "For example: Gymnastics". Now the summary line and the emptied fields are asked, also after the reload.

**Pending:**
- 4: typed truth and a correction saved in the same moment. Not begun. `hear/tab.ts` `truth.onchange` and `saveAgain`, and `review/desk.ts` `save`, each read, then write in two steps. Idea: `Store.change(table, id, row => row)` in `store.ts`, one readwrite `step` with get and put, null when the row is gone; wrap it in `main.ts` as `put` is (reread, tell); add it to `Store` in `tab.ts`, to the stand-in stores of `review-desk.test.ts` and `hear-page.ts`, and use it at the three places. A real test needs the browser's database: two changes started together through `/test/store.js`, as in `page.spec.ts:56`.
- 5: the figures can be counted again: huggingface.co answers here (the Shruti model came whole) and piper-tts can be installed. `testing/v6/ai-measure/voices.py` makes the recordings (voices from `rhasspy/piper-voices`), `testing/voice-lab/hear-indic/measure.mts indic|shruti <folder>` measures. It counts with `ai-measure/count.ts`, not with the page's `hear/score.ts`: count with `measure` of `score.ts`. It leaves out English (last loop) and names as keywords, which the page's Shruti text needs. Then correct `MEASURED` in `hear/tab.ts`, `hear-MEASURED.md`, and the two "what was measured" tests in `hear.spec.ts`. If it does not work: the sentence of the brief.

**NOT RUN:** the real engines without a net, a phone, Safari, real voices, coach.
