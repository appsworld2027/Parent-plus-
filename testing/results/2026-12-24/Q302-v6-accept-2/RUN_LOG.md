# Q302: final acceptance of V6-SCR-28 to 54 (session P302, 24 Dec 2026)

**Build:** `v6/integration` @ `ee1d6e378`. **Data:** fictional; six new coaches, one invited coach, one parent, made in this run. Nothing hosted was contacted.
**How:** the locked prototype, unchanged, beside the app on real local services (Postgres, GoTrue, PostgREST) for a drawing, phonetics, gymnastics and football coach. Probes: `testing/v6/w7/q302-*.probe.ts`. The project's own comparison suite ran as well. The expected result of each row is the prototype and 05-DECISIONS, both from before the run.

| Verdict | Screens |
|---|---|
| PASS | 29, 30, 31, 32, 33, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 46, 47, 48, 50, 51, 52, 53, 54 |
| FAIL | 28 (QA-DEF-14206, S3), 34 (14200, S2), 45 (14202 and 14203, S3), 49 (14202, S3) |

A screen fails with an open defect of severity 1 to 3 (05-DECISIONS section 15).

- **NOT RUN:** a real voice note, a real phone, the system share sheet, the hosted preview, screen readers and keyboard. Each screen while the server refuses was seen only in the project's fixture tests: on the real services Today itself then gives way to "Let's reconnect".
- **Files and QR codes** were tested on the same build under a fictional https address, because the app makes a code only for an https page.
- **The connected parent** and the invited coach's class were put into the local database by rows, not by the screens.
- **The database** here holds 202612251400, which the hosted one does not. With JIT on, a message then took 9 seconds or ended in "Could not save the notes" (known: QA-DEF-13621, 13750); JIT was switched off for the rest of the run.
- Old defects seen again, still open: QA-DEF-13854 (a parent reads "Your work is safe"), 13853, 13855.
- The work was done by one session with up to three browser workers at a time, one per subject, not by subagents.
