# Q302c: retest of QA-DEF-14200, 14203, 14205, 14206, 14207, 14223 (session P302, 24 Dec 2026)

**Build:** `v6/w7-proof` @ `0ef631492` with candidate 202612252100, local services, fictional data. Nothing hosted was contacted.
**Result:** 6 PASS, 1 NOT RUN. All six defects are fixed. V6-SCR-28 and 34 pass. V6-SCR-45 and 49 still wait for QA-DEF-14202, which is not in this build.

- Probes: `testing/v6/w7/q302c-retest.probe.ts`, `testing/v6/w7/q302c-access.py`.
- For the owner: a recording of an invited coach that is not approved yet is no longer seen by the owner; this is by design of the candidate.
- **NOT RUN:** real transcription and storage of the audio (the test answered both), a note for the whole group, a real phone.
