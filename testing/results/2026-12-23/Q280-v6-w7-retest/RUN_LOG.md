# Q280 round 5: retest of the repaired defects of rounds 1 and 2 (session P280, 23 Dec 2026)

**Build:** `v6/integration` @ `a48b4a25`, web, 390 x 812, Chromium. **Data:** fictional; local Postgres 16, GoTrue, PostgREST with every SQL candidate, also those not on the hosted database (202612231610, 1940, 1950, 202612232000, 2010, 2150). Nothing hosted was touched.
**Lanes:** RTP names, privacy, children, look · RTA offline, attendance, week · RTB roles, academy, invites, publish. Each old defect: its first failing steps again, then neighbours of the fault.

Result: 53 of 99 old defects fixed, 19 open or partly fixed, 27 wait for a later commit (#788, #791, course library). 11 new defects.

- The two S1 were tested with a real connected parent account, by direct calls to the server, and with 43 lines of the tester's own (`names-retest.check.ts`).
- Not possible here: a real phone, push, photo and voice files, the Edge Functions (13357 was tested on the function's own code), the hosted database.
- **Mistake in lane RTB:** an old migration (202611160011) was run on the local database and replaced `queue_parent_feedback`, `record_coach_media_consent` and one view for about 34 seconds. They were restored from the repository. The gateway's log shows only that lane's own calls to them in that time. The local database is rebuilt before the next round.
- A pass that needs a SQL file holds on the hosted database only once that file is applied: 13301 and 13352 (202612231930), 13343 (1610), 13385 (1940), 13310 rename (1950), 13321 (2010), 13348 (2150).
