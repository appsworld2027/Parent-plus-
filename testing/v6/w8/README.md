# V6.4, independent test (P307)

Section 8 of `docs/product/coach-v6/07-V6.4-CHANGES.md` on real local services with a pretend Groq and Google. Fictional data only; nothing leaves the machine.

1. `testing/v6/w7/stack/up.sh <checkout> <stack folder>` (dockerd first).
2. In the stack folder let `gate.mjs` send `/functions/v1` to port 54400: it answers 503 for functions by itself. Allow `functions` beside `auth` and `rest`, port 54400, with the whole path.
3. `node --experimental-transform-types testing/v6/w8/p8_functions.ts <checkout> <folder>` runs the real `week-read`, `week-voice` and `scan-roster`; `<folder>/mode.json` chooses the provider's fault.
4. `P8_DIR=<folder> P8_STACK=<stack folder> P8_SHOTS=<pictures> PLAYWRIGHT_BASE_URL=http://127.0.0.1:18092 npx playwright test -c testing/v6/w8/playwright.config.ts --trace off --workers=1` (one worker: the fault is shared).
5. `python3 testing/v6/w8/p8_rights.py`: who may read and write. `python3 testing/v6/w8/p8_sentences.py`: P307's own sentences as JSON.

Traps: a photo sent within 10 seconds of the last is refused; a press must be held (60 ms or more) to show QA-DEF-14983, an instant click hides it.
