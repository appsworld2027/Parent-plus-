# Q296 round 4: the seventh batch (session P296, 24 Dec 2026)

**Build:** `v6/integration` @ `2ca63775c`. **Expected results:** `testing/v6/w7/smart/expected-batch7.ts`, commit 2ec70546f, before the run. **Data:** fictional, local services, nothing hosted.
**Result:** 9 checks: 6 PASS, 3 FAIL. No new defect. 13513, 13616 and 13617 are fixed; 13618, 13614 and 13615 (all S4) are open.

- Correction to round 3 and to my first runs here: when my script moved a saved plan back in time, the database stamped it with the time of now, so in the browser it looked newer than the approval. Those pictures of 13616 therefore do not prove it. The fault was real: asked by functions, without that slip, the build of round 3 is wrong in 388 of 388 cases (`old-build.txt`). All browser rows here were run after the repair of the script.
- The rows of P280 (13572, 13574, 13576, 13553, 13577, 13578, whole journey) are not here. By functions saving an idea no longer moves the idea of the day (0 of 30,960).
- NOT RUN: voice, photo, a real phone.
