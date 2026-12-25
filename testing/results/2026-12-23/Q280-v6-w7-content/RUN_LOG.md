# Q280 round 3: content for each coach (session P280, 23 Dec 2026)

**Tested:** `v6/integration` @ `ad447620ec71ab58bd87970925d1726f23c8c436`: the starting point, before the course library of 06-CONTENT-LIBRARY.md section 9 is built. No product code was changed. Local services and fixtures as in rounds 1 and 2; the hosted database and the preview were not used.
**Expected results** were committed before the first run: `testing/v6/w7/content/expected.ts`, commit 605a5c3e. They were not changed afterwards. The testers found some stricter than V6's own pictures (CS-1; coach types p2, p4, p5, p9); those rows say so.

| Lane | Covers | Rows |
|---|---|---|
| CNT | 24 subjects by age band on 8 surfaces, 9 rules, 15 course files read as a tutor would | `parts/CNT.csv` |
| TYP | 13 coach types; 255 sample values of the prototype searched | `parts/TYP.csv` |
| SAF | Safety of everything the app tells a coach to do with children; the gate and the check on new content | `parts/SAF.csv` |

Lists: `evidence/Q280C-CNT-matrix.csv` (every subject, age and surface), `Q280C-CNT-courses.csv`, `Q280C-SAF-review.csv` (58 wordings), `Q280C-TYP-samples.csv`.
To repeat the check on the library build: `npx vitest run -c testing/v6/w7/content.vitest.mts`.

- NOT RUN: reading by a qualified coach (19 wordings need one), real phones, coach types in subjects other than Drawing, a course first opened offline. The racket and ball sports, dance, arts and school subjects were checked for safety in code only.
- Whether a course is good enough for a tutor is one tester's judgement, with quotes.
