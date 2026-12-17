# Q83 independent verification of Q78-Q81 (build 2182887143, parentplus-dev)

Own accounts: qa-q83-* (ownerA/B, parentA/B, staffC, flagcoach, anyUser). Scripts v1-v12 in scripts/, run log evidence/run.log. No founder seed account touched; no product code edited.

## Disagreements first
1. Q81-ADV26-2 (recovery enumeration FAIL): false positive. Existing example.test address returns 400 email_address_invalid because mail to a reserved domain is refused at send time; unknown address returns 200 because nothing is sent. Verifier status NOT APPLICABLE (test-environment artifact).
2. Q80-ADV19-05 (FAIL, severity S1): behaviour reproduced (linked parent sees only own connected_at) but S1 is overstated and contradicts the lane's own draft Q80-D5 (S4, by design). Downgrade to S4 info.
3. Q80-ADV19-06/07/08: record_manual_fee_payment was called with an incomplete signature, so the PASS for that sub-call was a vacuous 404 (PGRST202), not an authorisation denial. Corrected call (full signature) is 401/403 for anon, parent and coach B, so the PASS outcome stands, but the evidence is weaker than claimed.
4. Q79-ADV36-01 is recorded FAIL for a decision the lane itself calls accepted (D-V4P-L10-04); Q78-ADV-08.5 FAIL is a known item (QA-DEF-5505). Both should be known/BLOCKED, not new FAILs. Not re-run.
5. Severity inconsistencies: Q78 ADV-47.7 S2 in RESULTS vs S3 in draft.
6. Evidence gaps: Q78 has 11 PASS rows with an empty evidence column (ADV-05.5, 45.2b, 23.3, 22.5b, 22.7b, 07.3, 07.4b, 01.2, 47.3, 47.5, 08.3). Q79 and Q80 PASS evidence is "scripts/x.mjs output line <id>" but the raw outputs were never saved (Q79 evidence dir holds 3 screenshots only), so PASS cannot be audited without re-execution. Several rows marked NOT RUN as "script defect" (Q78) were properly superseded by the b/c rerows.

## Confirmed FAILs (reproduced once, fresh accounts; rerun not needed because deterministic)
Q78 ADV-47.7 (+rerun); Q79 ADV11-20 (504 after 125 s), ADV46-05/10/15 (voice-retention open to anon/any JWT), ADV11-16, ADV09-06, ADV24-03; Q80 ADV21-07/10 (REST self-enable of prefs.space), ADV40-10b, ADV19-05 (as above); Q81 ADV27-1/4/5 (no throttle in 45 tries, single IP), ADV26-1/3, ADV25-3, ADV31-1/2, ADV50-3/5 (revoked JWT still writes). Not re-run: Q79 ADV13-06, ADV24-02, ADV36-01, ADV42-03; Q78 ADV-08.5.

## Re-executed PASS rows (all PASS held)
Q78 ADV-04.3, 05.2, 05.5, 18.1, 18.3, 04.2b, 45.4 (3 of 6 sub-legs: my archive/pay calls used wrong names, not counted), 45.5 (partial), 23.3, 06.4, 22.6b, 08.2, 08.3, 47.5; Q79 ADV12-06, 11-09, 11-11, 09-05, 10-01, 10-02, 46-16, 35-03 (only the anon-sweep leg); Q80 ADV19-01, 19-08, 21-01, 48-17, 48-18; Q81 ADV27-3.
Source-only PASS rows (Q78 ADV-01.1, Q81 ADV34-1): I re-read the grep results and they match the code (wa.me only in familyWhatsapp/fee/trial/visitor files; reviewRequired only in skating, martial_arts and types.ts; gymnastics has none).

## Missed or noticed issues
- No new product defects. Process: positive-control gaps (storage list ADV-47.5 returns [] with no proof an object exists), and harness "denied" helper treating any 404 or empty as success (the Q80 helper `denied`/`ok` accepts 404), which can hide wrong-signature calls. Q80 adv19 is the only confirmed instance.
- Q80-D1 is the most consequential finding: flag bypass is real; note it also lets any coach unlock V4+ surfaces meant to be operator-gated.

## Sample (seed 83, 20% of PASS rows) chosen ids
- Q78: ADV-01.3, ADV-02.1, ADV-02.3, ADV-02.6, ADV-03.3, ADV-03.4, ADV-04.1, ADV-05.5, ADV-06.5, ADV-07.2, ADV-22.1b, ADV-45.3b, ADV-47.5
- Q79: Q79-ADV09-05, Q79-ADV09-08, Q79-ADV10-01, Q79-ADV10-02, Q79-ADV11-03, Q79-ADV11-06, Q79-ADV11-09, Q79-ADV11-11, Q79-ADV11-14, Q79-ADV12-05, Q79-ADV12-06, Q79-ADV13-04, Q79-ADV24-01, Q79-ADV35-03, Q79-ADV41-01, Q79-ADV42-02, Q79-ADV46-16
- Q80: Q80-ADV14-05, Q80-ADV14-07, Q80-ADV15-01c, Q80-ADV15-02a, Q80-ADV15-04c, Q80-ADV15-06a, Q80-ADV15-07c, Q80-ADV15-08c, Q80-ADV15-09, Q80-ADV16-02, Q80-ADV17-09, Q80-ADV19-01, Q80-ADV19-08, Q80-ADV20-03, Q80-ADV21-01, Q80-ADV21-08, Q80-ADV38-01, Q80-ADV38-04, Q80-ADV39-02, Q80-ADV40-07, Q80-ADV40-10, Q80-ADV48-17, Q80-ADV48-18, Q80-ADV48-24
- Q81: Q81-ADV26-4, Q81-ADV27-3, Q81-ADV31-3, Q81-ADV44-c, Q81-ADV50-2, Q81-ADV50-4
Honest limit: I re-executed about 28 PASS rows and all 26 reachable FAIL rows (those listed above); the sample list was not fully executed (UI rows, storage handoff, the V4+ UI journeys, AI/voice/faq rows, and growth scenario rows were NOT RUN by the verifier). Those PASSes are unverified, not rejected.

## Verdicts
- Q78: ACCEPT WITH CHANGES (add evidence for 11 rows; fix ADV-08.5 status; severity of ADV-47.7).
- Q79: ACCEPT WITH CHANGES (persist script outputs; reclassify ADV36-01 as known; ADV13-06 not re-verified).
- Q80: ACCEPT WITH CHANGES (downgrade ADV19-05 S1 to S4; redo ADV19 record_manual_fee_payment with full signature; persist outputs).
- Q81: ACCEPT WITH CHANGES (drop or mark ADV26-2 NOT APPLICABLE; mark ADV27/ADV50 as platform-config findings; many NOT RUN UI rows remain).
