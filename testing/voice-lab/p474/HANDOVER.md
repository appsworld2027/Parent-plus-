# P474: handover, 30 Dec 2026

**Done and joined:** the six server repairs (30ece8f8d). **Open, NOT begun (no code written):** B1, B2, MIC_BUSY. The token line was reached after reading. `voice-lab/server` = `feat/voice-lab` edfd4cda0 plus this file.

A test that fails first for each. Page tests: `npx playwright test -c playwright.voice-lab.config.ts --trace off <name>`. Build with `node scripts/build-voice-lab.mjs` and commit the built files.

## B1: untrue privacy sentences (words only)
- `admin/voice-lab/inputs.ts`, `mountInputs`, the line above "Done": "They stay on this device. An AI gets them with the names hidden."
- `admin/voice-lab/ui.ts` `privacy()`, feedback with a service: "Your words leave this phone, names hidden. The sound stays."
- True: `feedback/providers.ts` sends the whole input, so names and full words, to our server; `editor.ts` `save` sends the names with a prompt. Our server hides the names before an AI is asked and keeps nothing.
- P473's proposal for the inputs: "Kept on this device only. For AI feedback, and when you save a prompt, our server gets them, hides the names before an AI is asked, and keeps nothing."
- Tests that expect the old label: `tests/voice-lab/page-label.test.ts:7`, `testing/voice-lab/feedback.spec.ts:39`. The same words stand in `docs/product/voice-lab/CONTRACT.md:17`.
- NOT DONE: every other privacy sentence on the page checked against this.

## B2: a fault in the names field, and the old list is used
- `inputs.ts` `read()` keeps the last good names when `bad.names` is set; `lab.inputs()` does not tell anybody.
- Two places must refuse: `feedback/tab.ts` `start` (services only; the fixed rules may still run) and `feedback/editor.ts` `save`. `start` is also what "Run again" calls.
- The fault must reach them: either a new member of `Lab` (`tab.ts`, `main.ts`) or an export of `inputs.ts`. `editor.ts`, `tab.ts` and `main.ts` were not on my list of files: P478 decides.
- Say why, and open the "My inputs" box: it can be closed while the fault stands.
- Test with 31 names and with a forgotten comma (over 40 letters), the new name in small letters; the server must get no call.
- Look at too: after a reload the faulty text is gone and the old list is back without a word (only good values are stored).
- A forgotten comma that gives 40 letters or fewer makes one long name and no fault. How the hiding treats that was not checked.

## MIC_BUSY
- Wording and steps: `testing/voice-lab/p475/HANDOVER.md`, open point 1 (approved by P478).
- `contract.ts`: a line in `LAB_ERRORS` beside MIC_NONE, and in `PHONE_ERRORS`; `tests/voice-lab/contract.test.ts` checks that both agree. Also the type `LabError`, if it does not follow from the list by itself.
- `record/microphone.ts:24`, the catch of `getUserMedia`: NotReadableError, TrackStartError, AbortError. `signal.aborted` must still win (STOPPED).
- `testing/voice-lab/record.spec.ts:101` expects "The microphone is not allowed." today: change it first and see it fail.

## For the contract's owner
CONTRACT.md section 5 (d) should add: a listed name joined to a digit, to another script, or after capitals.

## Known limits of the prompt check
A bare address with a rare ending and no path (`example.museum`, `example.to`) passes; with a path it is refused. "kind.short/warm" is refused as a link; "MIRAculous" is refused for Mira.
