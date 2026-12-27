# Q267: the four states of every screen (session P267, 24 Dec 2026)

**Build:** `v6/integration` @ `df7ca29c8`. **Expected results:** `EXPECTED.md`, committed before the first run. **Data:** fictional; local services and fixtures, nothing hosted. Fixtures were used for the screens that need voice, a photo, an invitation or an exact step.
**Result:** 15 checks: 12 PASS, 2 FAIL (one fault, QA-DEF-13850, S3), 1 NOT RUN. New: 13850 to 13856, one S3 and six S4.

- Repeat: `testing/v6/w7/stack/up.sh <checkout> <folder>`, then `ST_OUT=<folder>/ PLAYWRIGHT_BASE_URL=http://127.0.0.1:18092 npx playwright test -c testing/v6/w7/playwright.config.ts st-` (`st-line` and `st-save` on port 18090). `ST_LATER=1` puts the class later today, for Try this, Ideas, the course and Cancel.
- The container images came from Docker Hub (same versions): the registry named in `up.sh` had reached its download limit.
- Corrected during the run: wrong button names and paths in my own scripts (rows "NOT REACHED" in the evidence files were run again under the right name); one capture that began after the message was already shown.
- `taps.txt`, "try offline": the two buttons stay dim for about 7 seconds before the message. Noted, no defect.
- NOT RUN: the conversation, people and assistants, the signed-in parent app, hosted database, live preview, real phones, a real screen reader. Verify your number is kept out of the live app.
