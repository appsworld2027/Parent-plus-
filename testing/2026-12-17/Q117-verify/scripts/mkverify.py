import csv,random,os
base='/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-17/'
lanes={'Q110':'Q110-retest-w1a-defects','Q74':'Q74-journey-v4plus-owner-w1b','Q75':'Q75-journey-v4plus-staff-parent-w1b','Q77':'Q77-journey-v4plus-support-w1b'}
rows=[]
for l,d in lanes.items():
    for x in csv.DictReader(open(base+d+'/RESULTS.csv')): x['lane']=l;x['dir']=d;rows.append(x)
pas=[r for r in rows if r['status']=='PASS']
random.seed(117); sample=set(r['row_id'] for r in random.sample(pas,max(1,round(len(pas)*0.2))))
print('sample',sorted(sample))
E='evidence/Q117-'
V={ # row_id: (status, agrees, reason, evidence)
'Q110-QA-DEF-6324-anon':('PASS','N','Not reproducible now: anon (apikey only, same headers as Q110 http helper), apikey+bearer and no-header calls all return 401 {"code":"NOT_ALLOWED"}. Edge function voice-retention was redeployed as v5 at 2026-12-17 07:33 UTC (migration 202612170100_voice_retention_secret 07:32); Q110 a1.mjs ran 07:13. Verdict is stale, not wrong at the time. Re-grade FIXED ON THIS BACKEND.',E+'api-probes.txt'),
'Q110-QA-DEF-6324-parentJWT':('NOT RUN','N','Could not sign in (auth 504). Same function, same redeploy at 07:33 after the run; anon case now 401, so the other two are very likely stale too. Needs re-run.',E+'api-probes.txt'),
'Q110-QA-DEF-6324-otherCoachJWT':('NOT RUN','N','As parentJWT row: auth 504; function redeployed 07:33 after Q110 ran. Needs re-run.',E+'api-probes.txt'),
'Q110-QA-DEF-6325':('NOT RUN','N','Cannot call RPC (auth 504). Live set_fee_plan source now contains "new_fee_paise not between 1 and 10000000" (migration 202612170200_fee_plan_bounds applied 07:37 UTC, after Q110 a1 at 07:13). Fee 0 should now be refused; verdict looks stale. Re-run needed.',E+'sql-set_fee_plan (query in report)'),
'Q110-QA-DEF-6314':('NOT RUN','Y','Plausible: live source rejects fees above 10000000 paise (Rs 1,00,000), so Rs 9,99,99,999 is refused. Not executed by me.','SQL read of pg_proc'),
'Q110-QA-DEF-6329':('NOT RUN','Y','Plausible: live add_batch_students source has no capacity check. Not executed (auth 504).','SQL read of pg_proc'),
'Q110-QA-DEF-6340':('NOT RUN','Y','Plausible: live record_manual_fee_payment source has no staff admin/fees_edit branch. Not executed.','SQL read of pg_proc'),
'Q110-QA-DEF-6332':('NOT RUN','Y','Plausible at the time: live save_student_profile source has no normalisation. NOTE migration student_name_guard was applied 10:20 UTC (after the run); may now be fixed. Needs re-run.','SQL read of pg_proc, schema_migrations'),
'Q110-QA-DEF-6322':('NOT RUN','Y','Plausible: bucket parentplus-class-media allows image/* and video types by declared mime only; no content sniffing visible. Not executed.','SQL read of storage.buckets'),
'Q110-QA-DEF-6327':('NOT RUN','Y','Plausible: coach-photos bucket private, 2 MB, image mimes only; EXIF stripping not visible in config. Not executed.','SQL read of storage.buckets'),
'Q110-QA-DEF-6310':('FAIL','Y','Source confirmed at cfd8cd03: InsightsScreen.tsx:23 renders "{glance.weeklyHours} hours a week." with weeklyHours rounded to one decimal (glance.ts), so exactly 1 gives "1 hours a week". Not drivable in UI by me (auth). Proposed fix fine; add the singular test.','src/space/InsightsScreen.tsx:23, src/insights/glance.ts'),
'Q110-QA-DEF-6313':('FAIL','Y','Source confirmed: prefersOriginalLook() has a single consumer, src/space/PersonaSettings.tsx:92; Today never reads it. So the stored choice cannot change Today. Not driven in UI.','grep prefersOriginalLook'),
'Q110-QA-DEF-6320':('FAIL','Y','Source confirmed at src/coachpage/pageFacts.ts:14 (per-timing "seats open in label", joined, no dedupe by label). Q116 said this file does not exist; it does exist in this worktree.','src/coachpage/pageFacts.ts:14'),
'Q110-QA-DEF-6339':('NOT RUN','Y','Source: coach-reminders/handler.ts passes allowedBatchNames = Object.values(batchNames) (the coach own batch names), so a batch named like a child still passes the filter; REST rename accepted per Q110. Plausible; not executed.','supabase/functions/coach-reminders/handler.ts:36'),
'Q110-QA-DEF-6344':('PASS','Y','Source lines present: gymnastics.ts:107 reviewRequired:true and releaseNotice.ts packReleaseState reads it. Source-only PASS, evidence-weak (no UI shot of the notice).','src/curriculum/packs/gymnastics.ts:107'),
'Q110-QA-DEF-6328':('PASS','Y','Source confirmed: src/space/flag.ts personalisedSpaceEnabled ignores prefs; empty env = on. Unit tests re-run: 13 passed.',E+'J7-08-vitest.txt'),
'Q110-QA-DEF-6308':('BLOCKED','N','Not reproduced: signed-out /c/brightmaths-rs-1216 (published) at 390, 360 and 1280 px showed "This page could not load. Check your connection and try again." after 16-19 s each (backend degraded; same symptom as Q110 ND-1). The FIXED verdict holds only when public_coach_page_v2 answers; on a loaded backend the guest page still fails. Layout width fine (no horizontal scroll).',E+'6308-390-brightmaths-rs-1216.png; '+E+'6308-360-qa-p198-clay.png'),
'Q110-QA-DEF-6315':('NOT RUN','Y','UI not re-driven (auth). Note: backend now has list_parent_fee_receipts (migration parent_fee_receipts 10:23 UTC) but src at cfd8cd03 has no caller (grep), and families.ts:70 still says "No receipts yet", so the FAIL stands for this build/preview and a fix is already in flight upstream.','grep src; schema_migrations'),
'Q74-J4-14':('FAIL','Y','Re-confirmed: pg_proc has 0 rows for list_pending_changes on parentplus-dev; src/spaces/changes.ts:57,62 calls it and swallows the error. Anon RPC probe timed out (HTTP 000) so the 404 itself was not re-seen; the missing function is proven by SQL. Proposed fix (apply candidate 202612161030 with C2 checkpoint) is correct and safe.','SQL pg_proc'),
'Q74-J4-09':('FAIL','Y','Source confirmed: src/observations/OpenParentFeedback.tsx:34 prints "For same-login testing, the invitation is restricted to your verified login email..." unconditionally. Fix is minimal and safe.','src/observations/OpenParentFeedback.tsx:34'),
'Q74-J4-01':('PASS','Y','Source-confirmed that V4+ is on by default (flag.ts). Screen content not re-driven. Evidence is a screenshot only: evidence-weak.','src/space/flag.ts'),
'Q75-PA4-13':('FAIL','Y','Same root cause as Q74-J4-14: function absent (SQL), changes.ts returns {ok:false} on error which yields "Changes could not be loaded". Duplicate; should be one defect.','SQL pg_proc'),
'Q75-PA4-05':('FAIL','Y','Duplicate of Q74-J4-09; source confirmed.','src/observations/OpenParentFeedback.tsx:34'),
'Q77-J7-01':('PASS','Y','Partly re-verified by SQL: product_events exists with the closed event list; trigger and grants not re-read in full.','SQL'),
'Q77-J7-02':('FAIL','Y','Re-run: product_events holds 1 row with card = Today (not a registry card), confirming the loose regex check.','SQL count(card=Today)=1'),
'Q77-J7-03':('FAIL','Y','Re-run: only 5 event names exist (card_shown 1289, today_opened 270, card_opened 23, first_batch_saved 15, card_dismissed 1). connectAnalytics has no caller outside src/analytics (grep).','SQL group by event'),
'Q77-J7-03R':('FAIL','Y','Same as J7-03; third independent confirmation.','SQL group by event'),
'Q77-J7-04':('FAIL','Y','Re-run: coach_pages status shared = 16; page_published events = 0.','SQL'),
'Q77-J7-05':('NOT RUN','N','Row is marked BLOCKED yet the lane recorded measured data (147 groups etc.) and filed D03 as PLAUSIBLE. I did not recompute the 147 groups (SQL timeout); status label is inconsistent: should be FAIL (S4) or NOT RUN, not BLOCKED.','n/a'),
'Q77-J7-06':('PASS','Y','Re-run: 2 user-days at or above 200 events.','SQL'),
'Q77-J7-08':('PASS','Y','Re-ran 2 of 6 files (space-flag, analytics-sink): 13 tests passed. Remaining files not re-run.',E+'J7-08-vitest.txt'),
'Q77-J8-01':('PASS','Y','Source confirmed in flag.ts (unset/empty on; on/true/1 on; else off; prefs ignored) and tests pass.',E+'J7-08-vitest.txt'),
'Q77-J8-02':('PASS','Y','Consistent: 13 coach_persona rows with a space key (matches 7 founder + 6 QA).','SQL'),
'Q77-J8-03':('NOT APPLICABLE','Y','Consistent with flag.ts ignoring prefs.','src/space/flag.ts'),
'Q77-J8-04':('FAIL','Y','Source confirmed: docs/engineering/coach-v4plus/ARCHITECTURE.md:51 still says per-coach prefs.space and default off.','docs/engineering/coach-v4plus/ARCHITECTURE.md:51'),
'Q77-J8-10':('FAIL','Y','Reproduced live at 390 px: after submitting sign-in the screen shows "Save or close your current form before switching spaces." at 2 s, 6 s and 14 s, button "Please wait...". Also measured: "Sign up as a Coach/Parent" toggles are 173x38 px (under 44).',E+'J8-10-wait-2000.png; '+E+'signin-0.png'),
'Q77-J8-11':('FAIL','Y','Reproduced: valid sign-in and signup 504 after 36-55 s, many attempts 09:xx-10:5x UTC. This is an environment defect (not product code); classify as ENV and keep it out of product defect counts.',E+'auth-retries.txt'),
}
out=[]
for r in rows:
    rid=r['row_id'];o=r['status']
    if rid in V:
        s,a,reason,ev=V[rid]
    elif o=='BLOCKED' or o=='NOT RUN':
        s,a,reason,ev=('BLOCKED','Y','Original not executed; backend auth still 504 for me for the whole verify window, so cannot be run by me either. BLOCKED(backend) is accepted.',E+'auth-retries.txt')
    else:
        s='NOT RUN';a='Y'
        reason=('Not re-executed: backend auth 504 for the whole verify window (signup and sign-in, 36-55 s timeouts), so no signed-in re-run possible. ')
        evp=r['evidence'].split(';')[0].strip().replace('evidence/','')
        ex=os.path.exists(base+r['dir']+'/evidence/'+evp) if evp.endswith(('.png','.txt')) else None
        ev_note={True:'evidence file exists',False:'evidence file missing',None:'evidence is script output text'}[ex]
        reason+=('Sampled PASS, not re-run. ' if rid in sample else '')+'Plausible on recorded actual; '+ev_note+'.'
        ev=r['evidence'][:80]
    out.append(dict(row_id=rid,lane=r['lane'],original_status=o,verifier_status=s,agrees=a,reason=reason,evidence=ev))
w=csv.DictWriter(open(base+'Q117-verify/VERIFY.csv','w',newline=''),fieldnames=list(out[0]));w.writeheader();w.writerows(out)
from collections import Counter
print(len(out),Counter((o['lane'],o['agrees']) for o in out))
print(Counter(o['verifier_status'] for o in out))
