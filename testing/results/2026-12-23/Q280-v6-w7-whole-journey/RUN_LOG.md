# Q280: V6 wave W7, whole journey (session P280, 23 Dec 2026)

**Tested:** `v6/integration` @ `65be32578e6ab1eb432902054bc39573e9299774`. No product code was changed.
**Where:** a local browser. Real local services (Postgres 16 with every migration and candidate, GoTrue, PostgREST) for journeys, roles, rules and privacy; the repository's fixtures for voice, photo and exact dates. How to run it again: `testing/v6/w7/README.md`.
**Why not the preview (QA README 0.9 rule 3):** the assignment forbids touching the hosted database, and most V6 SQL candidates are not applied there. Everything on the hosted database is BLOCKED until they are.
**Data:** fictional coaches, children and parents, only in the disposable database.

| Lane | Covers | Rows |
|---|---|---|
| PERA | Independent, existing timetable, no students yet, multi-batch, home tutor, part-time, full-time; stages 1 to 10 | `parts/PERA.csv` |
| PERB | Invited, owner, administrator, assistant, multi-location, returning; stages 11 and 12 | `parts/PERB.csv` |
| ACT | 62 actions, every door of the 54 screens | `parts/ACT.csv` |
| RULE | V6-R-01 to 49, V6-FIX, OD-5 to 7 | `parts/RULE.csv` |
| PRIV | Approval, names, sign-out, isolation, public page | `parts/PRIV.csv` |
| A11Y | Names, focus, touch, sizes, contrast, offline, slow, large data | `parts/A11Y.csv` |
| LOOK | 54 screens beside the prototype by eye, bell, kill switch | `parts/LOOK.csv` |

`RESULTS.csv` is the lanes together, with defect ids. `DEFECT_DRAFTS.csv` has one row per defect; the same table is in `testing/QA_SESSION_STATE.md`.

## Existing suites on the same commit
| Suite | Result |
|---|---|
| Unit (`npm test`) | 6,731 passed, 2 expected failures |
| Component | 2,219 passed |
| V6 browser suite (`test:v6`), static build | 703 of 738 passed in the first run; 31 identity specs have port 18082 fixed in them and 4 "Verify your number" specs need a development build; all 35 passed when run that way |
| Earlier app e2e, V6 off | 692 tests: 689 passed, 3 skipped (SS-12 rerun on its own production build) |

## Not done
- Hosted database and preview: BLOCKED (see above). Real push delivery, photo and voice files: BLOCKED locally.
- NOT RUN: a real phone, a real screen reader, real voice and photo reading, the 13 personas on Android or iPhone.
- Contents of tables that are empty for the test academy (photos, workshops, support) were not checked for isolation.
- Under faults: reschedule, broadcast, course, start and end class, publish.
- For 8 failing PERA rows (18, 19, 28, 29, 40 to 43) the expected result was written from the specification after the fault was first seen; the rows say so.
- The local database was down from 12:50 to 12:54 UTC because of the tester's own setup; what ran then was run again.

## Reading the report
`testing/results/reports/2026-12-23/QA_Report.html` covers every run ever recorded, so its totals (5,795 scenarios) are not this run's. This run is the 421 rows whose id starts with `Q280-`. Its "Preview tested" line names the preview of 20 Dec 2026; this run used no preview.

## Correction, 23 Dec 2026
QA-DEF-13307 (the bell never shows its dot) was wrong and is retracted. CORRECTED 23 Dec 2026 (tester error): the dot is there. The saved picture of this very run shows it, and it was not opened before the row was written; "no dot" came from the length of the bell's markup, which was the same at 1 s and 6 s because the dot was already drawn at 1 s. Checked again with and without something waiting: testing/v6/w7/bell2.probe.ts. The cause given with it was wrong too: `src/v6/today/TodayScreen.tsx` already asked what waits. Session P274 found that the dot stayed away only when one of the reads failed, and changed that in #765. Totals are now 295 PASS and 101 FAIL, 75 defects, 18 of them S2.
