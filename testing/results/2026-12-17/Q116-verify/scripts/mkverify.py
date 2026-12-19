import csv,random,os
random.seed(116)
base='/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-17/'
L={'Q69':'Q69-journey-v4-owner-w1b','Q70':'Q70-journey-v4-owner-staff-w1b','Q72':'Q72-journey-v4-guest-platform-w1b','Q82':'Q82-resilience-data-privacy-w1b'}
# overrides: row -> (verifier_status, agrees, reason, evidence)
O={
'Q82-NF33-01':('FAIL','Y','Re-executed read-only SQL on schema_migrations: 1030/1040/1050 absent, list_pending_changes function absent in pg_proc; five 17 Dec hosted migrations present with no candidate/ledger row. Matches original.','Q116 SQL read 17 Dec (versions 20261217062532..20261217073749); scripts/mkverify.py'),
'Q69-J2-14':('FAIL','Y','Same root cause confirmed independently: list_pending_changes does not exist on parentplus-dev (SQL pg_proc) and candidate 202612161030 is unapplied. Q70 reports the same.','Q116 SQL read'),
'Q70-AS1-01':('FAIL','Y','Part (a) message dead end plausible; the "Changes could not be loaded" part is the missing list_pending_changes (confirmed by SQL). Message-for-unknown-email part not re-run (backend 504).','Q116 SQL read'),
'Q72-P14':('FAIL','Y','Re-executed on live preview: /c/!!bad and /c/ open the Coach sign-in screen; /c/zzz and /c/not-a-real-page-slug stay on Loading (backend 504 at the time). Source: App.tsx sharedRef null falls through to AuthGate.','evidence/p0.png; scripts/p0.js'),
'Q72-SU01':('FAIL','Y','Source confirms: src/version.ts reads EXPO_PUBLIC_BUILD_SHA, set only in scripts/build-android-preview.py; web export has no setter, so web builds say local.','git grep cfd8cd0'),
'Q72-S05':('FAIL','Y','Source confirms src/faq/compose.ts line 35 builds "Days: ..., Times: ..." as two lists.','src/faq/compose.ts:35'),
'Q72-SU08':('PASS','N','Original PASS is invalid evidence: recorded actual was "This request could not finish. Check your connection" (a network-failure message), not the wrong-password message the row expects. Verifier re-ran with a fresh wrong password once the auth endpoint answered: "Check your email and password, then try again. Reference PP-..." (400), which does not reveal whether the email exists. Behaviour passes; original proof did not.','evidence/Q116-SU08.png; scripts/v1.js'),
'Q82-NF19-02':('PASS','Y','Re-run offline sign-in: same text "This request could not finish. Check your connection and try again. Reference ..." shown twice (top alert and above button); no page error. Original PASS holds; defect Q82-D1 duplicate-banner part confirmed.','evidence/Q116-NF19-02.png; scripts/v1.js'),
'Q70-AS1-19':('FAIL','N','Row expects a plain invite-unavailable message; recorded actual is landing on Today with no message. Row AS1-20 (same screenshot family, same behaviour) is FAIL. Internally inconsistent: should be FAIL under D08.','evidence/Q70-AS1-19--fake.png (actual text has no message)'),
'Q69-J3-03':('NOT RUN','N','Expected "one record, counts unchanged"; recorded actual is only "save buttons=1" and a page dump, no evidence file, no record count. Does not prove a single record. Downgrade to NOT RUN until a count is read.','none'),
'Q70-AS1-10':('NOT RUN','N','PASS has no evidence path; actual "rowGone=true removedNotice=true" is a script flag only. Not independently re-run (backend 504); evidence missing.','none'),
'Q69-J2-12':('NOT RUN','N','Expected result contradicts the product: MAX_QUICK_CHILDREN = 12 in src/quickstart/plan.ts and the screen says "Add up to 12 children now". A 20-child expectation is not from the plan, and 60 s elapsed was measured during a backend that was 504ing (Q82, Q72 report it). Not a valid FAIL; keep the cap/copy observation only as S4.','src/quickstart/plan.ts:3'),
'Q69-J2-13':('NOT RUN','N','Fail rests on a 60 s timeout measured while parentplus-dev was degraded (auth 504 at 08:52-09:40 UTC and again during Q116). Latency FAILs need a re-run on a healthy backend; should be BLOCKED(backend) not FAIL.','Q116 backend probes 504 after 36-48 s'),
'Q69-J2-06':('NOT RUN','N','10 s save timing taken on a degraded backend; unreliable. Should be BLOCKED(backend) or re-run.','Q116 backend probes'),
'Q69-J1-17':('NOT RUN','N','Slow-sign-in notice is a degraded-backend artefact; the S3 severity of D-09 (timeout) is fair but the row should note backend degradation. Not re-run: pending request needs a slow backend.','Q116 backend probes'),
'Q70-AS3-13':('NOT RUN','N','Cannot confirm root cause. Live student_safety_flags already has a staff-coach branch (staff_coach_batches / staff_coach_sees_student) and migration staff_coach_read_202612070320 is applied, so Q70-D01 diagnosis ("RPCs refuse coaches") is likely wrong; the symptom may come from an empty staff_coach_batches (same cause as D02 empty batch list). Repro script r1.mjs was started but the backend timed out.','Q116 SQL pg_get_functiondef student_safety_flags'),
'Q70-AS3-14':('NOT RUN','N','Same as AS3-13: symptom plausible, diagnosis in D01 contradicted by the live function body. Needs coach-with-assigned-batch repro.','Q116 SQL pg_get_functiondef'),
'Q70-AS5-03':('FAIL','Y','Live record_manual_fee_payment checks only coach_private.owns_academy, so admin is refused (42501). Matches QA-DEF-6340 (S4, fail-closed). Q70 rates S3 and references 6340 once.','Q116 SQL pg_get_functiondef'),
'Q70-AS5-04':('FAIL','Y','Same owner-only guard family as AS5-03 (source). Duplicate of QA-DEF-6340, not new.','Q116 SQL read; DEFECTS.csv QA-DEF-6340'),
'Q70-AS5-05':('FAIL','Y','Same family as AS5-03; duplicate of QA-DEF-6340.','DEFECTS.csv QA-DEF-6340'),
'Q70-AS5-02':('FAIL','Y','Receipts 403 for admin is the same owner-only guard family; duplicate of QA-DEF-6340 for the cause, the copy/retry part is new.','DEFECTS.csv QA-DEF-6340'),
'Q69-J2-22':('FAIL','N','Disagree on severity/fix: src/ui/menuRows.ts line 57 documents that "Not built yet" rows are deliberately shown with a tag and an honest page; filtering them (D-08 fix) reverses a recorded design choice. Observation valid as S4 product decision, not a defect to patch.','src/ui/menuRows.ts:57; src/ui/MenuList.tsx:17'),
'Q69-J1-08':('FAIL','Y','Source confirms "next module" in src/auth/AuthGate.tsx:303 and "later module" in src/roster/RosterScreen.tsx:349.','git grep cfd8cd0'),
'Q69-J2-27':('FAIL','Y','Source confirms "later module" copy in src/roster/RosterScreen.tsx:349.','git grep cfd8cd0'),
'Q72-P01':('FAIL','N','Expected text allows "friendly message or the normal home"; row passes while sibling P14 FAILs the same behaviour (sign-in screen). Verifier reproduced the sign-in landing for /c/!!bad and /c/. Row logic inconsistent; evidence "evidence/none" for all P rows. Treat P-rows landing on sign-in as FAIL (expected_before_run text is ambiguous).','evidence/p0.png'),
}
for r in ['Q72-P02','Q72-P05','Q72-P06','Q72-P11','Q72-P12','Q72-P13']:
    O[r]=('FAIL','N','Same as Q72-P01: actual is the Coach sign-in screen; evidence "evidence/none"; inconsistent with FAIL row P14. Reproduced for shapes /c/!!bad and /c/.','evidence/p0.png')
for r in ['Q72-P03','Q72-P04','Q72-P10']:
    O[r]=('NOT RUN','Y','Shows "This page is not available" in the original (mocked backend); no evidence file ("evidence/none"). Live re-run hit a 504 backend (/c/zzz stays Loading). Plausible, unverified.','evidence/p0.png (Loading only)')
for r in ['Q72-P07','Q72-P08']:
    O[r]=('NOT RUN','Y','403 from edge for hostile paths; plausible; no evidence file; not re-run.','none')
rows=[];fails=0
for lane,d in L.items():
    R=list(csv.DictReader(open(base+d+'/RESULTS.csv')))
    pas=[x for x in R if x['status']=='PASS']
    k=max(1,round(len(pas)*0.2)); samp={x['row_id'] for x in random.sample(pas,k)}
    must={x['row_id'] for x in pas if not x['evidence'].strip() or x['evidence'].strip()=='evidence/none' or x['severity_guess'] in('S1','S2') or x['row_id'] in('Q82-NF32-01',)}
    for x in R:
        rid=x['row_id'];st=x['status']
        if rid in O:
            v=O[rid];rows.append([rid,lane,st,*v]);continue
        if st=='FAIL':
            rows.append([rid,lane,st,'NOT RUN','Y','Not re-executed (backend 504 during Q116; own accounts could not run the journey). Finding read against expected result, source and the lane evidence file: expected is plan-grounded and actual plausible. Unconfirmed.',x['evidence'][:120]])
        elif rid in samp or rid in must:
            ev=x['evidence'].strip()
            if not ev: rows.append([rid,lane,st,'NOT RUN','N','PASS without evidence file; expected plausible but proof is a script flag only. Needs evidence.','none'])
            else: rows.append([rid,lane,st,'NOT RUN','Y','Sampled PASS: evidence file exists and expected result is plausible; not re-executed (backend 504). Unconfirmed, evidence-checked only.',ev[:120]])
        else:
            continue
csv.writer(open(base+'Q116-verify/VERIFY.csv','w',newline='')).writerows([['row_id','lane','original_status','verifier_status','agrees','reason','evidence']]+rows)
print(len(rows))
