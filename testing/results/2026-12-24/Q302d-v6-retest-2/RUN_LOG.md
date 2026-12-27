# Q302d: six screens and five defects on the twelfth batch (session P302, 24 Dec 2026)

**Build:** `v6/batch-dec24j` @ `0cef22728`, all candidates of that commit in a new local database, fictional data. Nothing hosted was contacted.
**Result:** 10 PASS, 1 NOT RUN.

| Screen | Verdict |
|---|---|
| V6-SCR-08, 13, 18, 45, 49 | PASS |
| V6-SCR-28 | PASS; on the hosted database it needs 202612252100 first, else an invited coach sees Voice and cannot use it |

QA-DEF-14000, 14001, 14002, 14012, 14201, 14202, 14204, 14206, 14220 and 14222 are fixed on this commit. QA-DEF-14221 (avatar outfits) is unchanged and open, S4.

- The project's comparison tests of the six screens: 156 pass (153 in one run that reached its time limit, the last group again on its own).
- JIT was off in the local database, as before (known: QA-DEF-13621).
- For 14012 and 14204 the passing of a day was made by moving dates in the local database.
- **NOT RUN:** real transcription and audio storage, a real phone, the hosted preview.
