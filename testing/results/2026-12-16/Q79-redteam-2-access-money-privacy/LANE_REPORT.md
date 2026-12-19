# Q79 lane report: red team 2 (access, money, privacy)

Build: MM/development 2182887143 (preview dpl_8fayTJtbtb8mS2tEBYs4an9CEMvJ), backend parentplus-dev. Run 16 Dec 2026. Accounts: own run-scoped qa-q79-{ownerA, ownerB, parentA, parentB, coachStaff (coach role on A), flagCoach}@example.test; no founder seed account used. Fictional data left in place. SQL writes: own flagCoach persona `space=true`; own provider_profiles status=verified for ownerA and flagCoach (stand-in for the operator decision, because the real submit needs documents); SQL reads for storage/cron/queue proof.

## What ran (102 rows: PASS 85, FAIL 10, BLOCKED 2, NOT RUN 5)
- ADV-09 (parent identity): 11 rows. Wrong-account claim, foreign child, 10 random guesses, malformed codes, 40-guess burst, anon, private schema, reuse, pending request exposes nothing, plus one UI row (screenshots in evidence/). Safe behaviour held; neutral message identical in every case. No rate limit (DEF-Q79-06, S4).
- ADV-10: server gate holds (publish refused, self-verify refused, direct table publish refused, anon cannot see). UI back-forward leg NOT RUN.
- ADV-11/12/13 (money): 22 + 8 + 6 rows. Immutable invoices, payments, void rules, amount ranges, cross-tenant, parent and staff-coach denial, claim replay, tampered arguments, one-receipt confirm. Safe. One real defect: a stale-fee or out-of-range confirm hangs 125 s (DEF-Q79-01, S2). set_fee_plan accepts 0 (S4).
- ADV-24 (push text): shipped pushBody rule proven locally; batch named after a child leaks (known G4 R4); hosted queued payload BLOCKED (no real push subscription allowed).
- ADV-35 (voice retention): blob and queue row gone after a sweep, hourly cron confirmed, cross-role storage access refused. QA-DEF-2702 not reproduced. PASS.
- ADV-36/37 (enquiry): no server consent (known D-V4P-L10-04); isolation, cross-tenant, rate limits all hold.
- ADV-41: data-level parity coach preview vs parent feed holds, unconnected child shows nothing, other-child name guard holds. UI preview card NOT RUN.
- ADV-42: photo confirmation, path, bucket rules and anon read hold; server does not strip EXIF (S4, client strips). Gallery UI NOT RUN.
- ADV-46 (Edge Functions): 17 rows. voice-draft, notify-batch, scan-roster, coach-reminders all fail closed for anon, key-as-bearer, parent, other coach. voice-retention does not (DEF-Q79-02, S3).
- ADV-49: no non-operator can list, advance or read reports (reporter included). Operator positive leg BLOCKED (no operator account).

## Known defects referenced, not re-filed
D-V4P-L10-04 (client-only enquiry consent), G4 R4 (batch named after a child), QA-DEF-2702 (not reproduced here).

## Corrections made during the run
Four rows were corrected after review (expected text never edited): ADV11-20 and ADV13-06 (harness treated a 504/timeout as a denial; now FAIL/note), ADV49-02 and -03 superseded by -02b and -03b (harness bug), ADV35-03 set to PASS after SQL proof.

## Honest limits
- Almost everything is REST/RPC level with real JWTs; only one UI row (connect code) was driven in a browser. UI legs of ADV-10, ADV-41, ADV-42 not run.
- ADV-09 plan text mentions DOB and phone digits; the shipped model binds the invite to the guardian email plus coach approval, so those fields do not exist; adapted.
- Each FAIL was reproduced at least once (DEF-Q79-01 three times); deterministic findings were not re-run beyond that. Q84 should re-verify DEF-Q79-01/02.
- Supabase hosted-side 40001 hang cause (PostgREST/gateway retry) is inferred, not proven.
- Real push, operator account, legal items remain founder-owned or BLOCKED.
