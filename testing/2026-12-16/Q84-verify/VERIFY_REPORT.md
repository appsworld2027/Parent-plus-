# Q84 independent verification, wave 1 journey lanes (Q68, Q71, Q73, Q76)
Target 2182887143, preview dpl_8fayTJtbtb8mS2tEBYs4an9CEMvJ, parentplus-dev. Own accounts qa-q84-{coach,parenta,parentb,coachht}@example.test. Sample seed 84 (python random.sample, 20% of PASS rows).

## Disagreements first
1. **Q76 J-GU-1-R07 and R14 (and draft DD-02, S3): false positive.** Expectation "slug page stays noindex, client must not flip to index" rests on the superseded default A of D-V4P-03. The 14 Dec decision (05-DECISIONS.md lines 139 and 146) allows indexing of the slug page; client index,follow is per decision. Q73 used the correct expectation. The real defect is the server head: serverHead.ts `SERVER_HEAD_INDEXING=false` with a stale "unresolved" comment (= Q73-J6-14b / D05). Withdraw DD-02, keep Q73-D05.
2. **Q73 J8-07 (PASS, tagged S2): invalid PASS.** Its regex matched the unrelated label "At the learner's home". The lane noticed and added J8-07R but left the original PASS in place. Mark J8-07 superseded.
3. **Q68 J5-05 (PASS): I could not confirm.** At RPC level, 0, negative and bad-date payments are refused, but four over-balance payments (huge amounts and 2000 on a 1000 balance) did not return in 25 to 60 s and blocked a small payment on the same invoice. Possibly shared-DB contention (Q71 D-04 shows the same pattern), and PostgREST later returned PGRST002. Draft V84-01 (S2, money, unconfirmed). Needs a retest on a quiet backend. UI path not re-run.

## Agreed FAILs (re-executed or code-confirmed)
Q68 J2-03, J5-02, J5-15; Q71 J5-02, J5-08, J4-12; Q73 J4-01/01R (code), J6-04, J5-14 (source), J6-14b (code); Q76 J-GU-1-R01/R15.
Severity notes: Q68 J5-14 and Q71 J5-08 are the same issue (parent Receipts tab empty) rated S4 in one lane and S3 in the other; the contract lists a parent receipt list as OUT of scope, so both are copy/enhancement S4 (the empty-state "Payments you make appear here" is misleading). Q73 J4-01 / Q76 R01 (V4+ studios and guest page invisible on the preview because the gates read only the build-time env flag with prefs:null) are real and consistent across both lanes; they are by design in code but defeat founder testing on the preview, S2 is reasonable.

## Weak or generous PASSes
- Q71 J9-07 (S1 privacy): the feed probe returned HTTP 400 (column error), not an empty set. My corrected probes (child_id of the other family, own feed, fee target, claim, attendance, child row) all refused or empty: PASS stands.
- Q71 J4-06 PASS although the failure text is misleading; J4-05 PASS with two error alerts in its actual text; J9-04 was a pointer row, not an independent run (I re-ran: one claim).
- Q76 J-GU-9-R13: empty list because the only photo is unpublished; policy coach_photos_read lets anon read published photos by design.

## Evidence hygiene (missed by the lanes)
- Q73: 7 PASS rows with empty evidence (J5-03, J5-04b to J5-04g); 2 PASS rows cite missing files (J4-08 evidence/Q73-ex--saved.png; J6-17 wildcard); FAIL rows J4-01, J4-01R, J6-04, J6-11 have empty reason_if_not_pass.
- Q76: 9 PASS rows with empty evidence (J-GU-6-R02,R03,R04,R05,R07,R09,R12; J-GU-9-R05,R07); many cite only "script" without a path.
- Q71: J5-08 FAIL has empty reason.
- No duplicate row ids; all build_sha correct; all existing .png paths cited by Q68 and Q71 exist.

## What I did not do (honest limits)
From about 02:00 UTC 17 Dec the dev PostgREST returned PGRST002/503 (schema cache) for every REST call; auth stayed up. Everything after that is NOT RUN/BLOCKED: Q73 J5-13R, J6-11, J6-11R, J8-11R, the flag-on UI studio check, Q76 J-GU-9 anonymous RPC re-runs and J-GU-6-R14, and most sampled PASS rows. Privacy rows Q76 R10/R11 were instead verified by independent SQL reads of RLS and grants. About 35 of the sampled rows are not re-executed (VERIFY.csv lists each as NOT RUN). My own over-balance payment calls may have contributed to DB load; unconfirmed.

## Verdicts
- **Q68: ACCEPT WITH CHANGES** (four FAILs confirmed; J5-14 downgrade to S4; investigate V84-01 on J5-05; 5 PASS spot checks held).
- **Q71: ACCEPT WITH CHANGES** (3 FAILs and both S1 privacy PASSes confirmed; harmonise J5-08 severity; annotate J4-05/J4-06 PASS caveats; add missing reason).
- **Q73: ACCEPT WITH CHANGES** (withdraw J8-07 original, fill 7 evidence gaps and 2 missing files, add reasons; 4 FAILs blocked from re-run by the outage and need a retest; D05 and J4-01 confirmed from source).
- **Q76: ACCEPT WITH CHANGES** (retract R07/R14/DD-02; fill 9 evidence gaps; R01/R15 and the privacy S1 rows R10/R11 confirmed; the rest of the S1/S2 PASS rows need re-run once the backend is back).
