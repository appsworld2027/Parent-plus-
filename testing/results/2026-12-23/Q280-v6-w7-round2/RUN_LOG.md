# Q280 round 2: states, pop-ups, doors and motion (session P280, 23 Dec 2026)

**Tested:** `v6/integration` @ `9fc252761906a5c6f7809ef918fc315644adebc7`. No product code was changed. Same local services as round 1, plus candidates `202612231920` (owner review) and `202612232000` (batch left off). The hosted database and the preview were not used.

| Lane | Covers | Rows |
|---|---|---|
| STA | Loading, empty, error, offline, pop-ups and messages, screens 01 to 24 | `parts/STA.csv` |
| STB | The same for screens 25 to 54; parent screens signed out | `parts/STB.csv` |
| DOR | Every door to an earlier-looking screen, all motion, retest of what changed since `65be3257` | `parts/DOR.csv` |

**List of earlier-looking places:** `evidence/Q280R2-DOR-doors.csv` (screen, control, role, TRACE decision, picture, file).

- A FAIL row that names an id up to QA-DEF-13376 meets a round 1 defect again; it is not a new defect.
- QA-DEF-13384 is a caution, not a fault of the product as deployed: candidate `202612231910` is in this local database and, by P125's word, not on `parentplus-dev`. With the owner-only function the same call is refused.
- Some expected results in lane STA (rows 08, 10, 48, 52) were written after the fault was seen; the rows say so.
- Phonetics, gymnastics and football pictures: left to session P284, as asked.
- NOT RUN: Verify your number (switched off, OD-5), Course roadmap with no class, the Android Back button, what reduced motion does to the movements not covered in round 1, real phones.
- The list of earlier-looking places was opened by hand except: a single invoice, Record a fee, a message thread from Notifications and the font-loading screen (read in code or taken from round 1). The administrator was not signed in; that role's fee doors come from code.
- Lane STB wrote its expected results from the specification and prototype, but filled in the file after the runs.
