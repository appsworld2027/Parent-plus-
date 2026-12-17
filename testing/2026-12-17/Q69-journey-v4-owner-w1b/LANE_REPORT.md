# Lane Q69: Academy owner journeys, V4 surface (J-AO-1..5-V4, J-HT-9-V4)

Build: MM/development cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0 (V4+ on by default), preview dpl_2CTuvjZBKF6sTHaSFGkNpK1BaeCe, backend parentplus-dev. Run-scoped accounts qa-q69-* @example.test (owner A, owner B, admin, coach, parent, probe accounts). No founder seed account used. 390 px phone viewport (1280 px for one row). Fictional data left in place.

## What ran
- J-AO-1 (sign-up, set-up, isolation, sign out, second device, recovery): 17 rows run. Sign-up validation, owner set-up, reload, sign out and back, second device and recovery all work. Owner B sees nothing of academy A in the UI.
- J-AO-2 (batches, students, staff): batches (create, validate, duplicate, fee, archive), students (validation, duplicate-name guard, save), classes (schedule, bad time), staff (Admin and Coach by email, duplicate/self refused, role views for admin and coach). Quick start (bulk) tested.
- J-AO-3 (day): staff coach marks attendance, owner sees it and corrects with a reason, cancel class with reason.
- J-AO-4 (communication): owner invites a parent, parent redeems, owner approves with the verify checkbox, announcement reaches the parent (cross-role PASS), owner copy for unconnected families checked.
- J-AO-5 (money) and J-HT-9 (failure and recovery): NOT executed, see limits.

Result counts (80 rows in RESULTS.csv): PASS 41, FAIL 21, BLOCKED 16, NOT RUN 2. 11 defect drafts in DEFECT_DRAFTS.csv with proposed fix and guarding test.

## Highest-value findings
1. FB16 migrations 1030 (pending changes) and 1040 (duplicates/claims) are not applied on parentplus-dev: every owner sees "Changes could not be loaded" on the Staff screen (D-01).
2. Cancel/notice copy overclaims reach ("Send notice to 6 families", green "Notice sent") when 0 families are connected (D-06, R-018 family). The announcement box is honest and is the model to copy.
3. Quick start caps at 12 names, saves children one at a time (6 of 12 saved when interrupted, no progress) so a 20-child import has no path except photo scan (D-05).
4. Staff add gives a dead-end message for an unknown email (D-04); coach and admin roles are shown owner set-up cards and buttons (D-07); menu shows "Not built yet" items (D-08).
5. Batch default fee accepts Rs 9,99,99,999 (D-03, same family as QA-DEF-6314); long unbroken batch names overflow the screen (D-02).

## What did not run and why (honest limits)
- From about 08:40 UTC the parentplus-dev auth endpoint timed out (504 after 51-62 s, then no answer in 25 s; Supabase get_advisors also timed out), so no browser session could sign in. Rows J4-08..10 (parent message and quick signal reaching the owner, owner reply), all J5 money rows, all J9 failure and recovery rows, instructor reassign/holiday/owner notice, staff removal, and the REST isolation attack are BLOCKED(backend) or NOT RUN. They need a re-run when auth recovers; the accounts, academy A (5 batches, 8 children, 2 classes, 1 connected parent) and academy B already exist.
- Side effect to know: account qa-q69-adminb was added as Admin of academy A during a test (J2-08) although it is meant for academy B; remove it before the isolation retest.
- Some script rows needed re-runs because of slow responses; invalid script rows were removed and re-recorded, never edited to fit. Rows J2-03, J2-07, J3-01, J3-05, J3-07 carry QA notes explaining evidence taken from earlier screenshots of the same session.
- Not covered: accessibility audit (axe, contrast, focus), 360 px spot check, performance profile, Hindi, real devices, push, WhatsApp, real money.
- Known defects not re-reported: QA-DEF-6314 (fee bound, referenced in D-03), 6340 (admin refused fee RPCs, row J5-05 not run), 6335 (duplicate children; the duplicate-name guard now works in the Add a student form), 6341/6342 (sign-up and sign-in throttle).
