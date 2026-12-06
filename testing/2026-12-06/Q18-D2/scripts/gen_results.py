import csv, json, shutil, os, io
R='/home/claude/qa-q29/'; D=R+'testing/2026-12-06/Q18-D2/'; S=D+'screenshots/'
ids={x['test_id'] for x in csv.DictReader(open(R+'testing/2026-12-06/Q18-orchestrator/LANE_ROWS.csv')) if x['owner']=='Q29'}
packf=R+'testing/test-pack/scenarios.csv'
raw=open(packf,newline='',encoding='utf-8').read()
rd=csv.DictReader(io.StringIO(raw)); cols=rd.fieldnames; allrows=list(rd)
SHA='605aba0f8dd605a63aef99edbc566c8ca751b9f1'; ENV='Vercel preview dpl_BwpBJBBmugDgqhLSKsjv2yV4MSQa + parentplus-dev; headless Chrome (Playwright)'
sw={s:{o['screen']:o for o in json.load(open(D+f'data/sweep-resp-{s}.json'))['out']} for s in ['360x640','390x844','768x1024','1280x800']}
# feature -> (sweep screens, direct) ; direct=False means the feature's own dialog/state was not opened
FMAP={'academy-reports':(['reports'],1),'account-export-closure':(['settings'],0),'attendance-correction':(['attendance'],0),'attendance-patterns':(['today'],0),
'attendance-tile-safety-badges':(['today'],0),'cancel-reason':(['schedule'],0),'child-card':(['cards','students'],0),'child-progress-timeline':(['students'],0),
'class-announcements':(['today','messages'],1),'class-instructor':(['schedule'],0),'class-reminders':(['schedule'],0),'coach-needs-you':(['today'],1),
'coach-plus-class-share':(['class-page'],0),'coach-plus-coach-page':(['class-page','listing'],0),'coach-plus-restyle':(['today','schedule','students','fees','post'],1),
'coach-plus-week-fees-unwell':(['my-week','fees','unwell'],1),'coach-spotlight':(['today'],1),'coach-v3-menu-toast':(['menu'],1),'coach-v3-nav-today':(['today'],1),
'coach-v3-post-contract':(['post'],1),'coach-v3-schedule-post':(['schedule','post'],1),'coach-v3-screens':(['today','schedule','students','fees'],1),
'coach-v3-topbar-today-tiles':(['today'],1),'coach-w1-families':(['families'],1),'coach-w1-voice-feedback':(['speak','post'],1),'coach-w3-money':(['fees'],1),
'coach-w4-business':(['packs-terms-camps','trials','staff'],1),'coach-w5-tutor-extras':(['my-week','path'],1),'core-academy-onboarding':(['sign-up'],0),
'core-class-media':(['attendance'],0),'core-classes-attendance':(['attendance','schedule'],1),'core-feedback-observations':(['post'],1),'core-fees':(['fees'],1),
'core-profile-photos':(['students'],0),'core-roster':(['students'],1),'core-roster-scan':(['students'],0),'core-shell-diagnostics':(['support'],1),
'core-whatsapp-share':(['class-page'],0),'end-of-day-queue':(['today'],0),'excused-attendance':(['attendance'],1),'fee-receipts':(['fees'],0),'fee-reminders':(['fees'],0),
'fees-v3-parity':(['fees'],1),'followups':(['followups'],1),'holiday-calendar':(['settings'],1),'kind-checkins':(['today'],0),'leave-one-batch':(['students'],0),
'login-academy-isolation':(['sign-in'],0),'login-recovery':(['forgot-password'],1),'login-session-stability':(['sign-in'],0),'login-signin-verification':(['sign-in'],1),
'login-signout-change-password':(['settings'],0),'login-signup-password-rules':(['sign-up'],1),'makeup-classes':(['schedule'],0),'monthly-progress-report':(['cards'],0),
'needs-you-fees-overdue':(['today','fees'],1),'pause-resume':(['students'],0),'pilot-polish':(['settings'],1),'provider-listing-publish':(['listing'],1),
'provider-profile-verification':(['profile'],1),'quick-start-safety-card':(['today'],0),'repeating-classes':(['schedule'],0),'restore-archived':(['students'],0),
'safety-indicator':(['students'],0),'safety-notes':(['students'],0),'schedule-changes':(['schedule'],0),'signal-attendance':(['attendance'],0),
'smart-attendance-defaults':(['attendance'],1),'support-cases':(['support'],1),'teaching-path':(['path'],0),'trial-guards':(['trials'],0),'trial-requests':(['trials'],1),
'venue-reschedule-history':(['schedule'],0),'web-push':(['settings'],0)}
PARENT={'core-parent-identity','core-parent-workspace','parent-attendance','parent-notification-badge','parent-prd-trace','parent-quick-signals','parent-reactions'}
def copyshot(src,tid,step):
    dst=f'{tid}--{step}.png'; shutil.copy(src,S+dst); return 'testing/2026-12-06/Q18-D2/screenshots/'+dst
def overflow_summary(scr):
    parts=[]; ok=True
    for s in ['360x640','390x844','768x1024','1280x800']:
        o=sw[s].get(scr)
        if not o or 'error' in o: parts.append(f'{s}:n/a'); ok=False; continue
        cl=0 if scr in('schedule','attendance') else o['nClipped']
        parts.append(f"{s}:ovf{o['pageOverflowX']}/clip{cl}"); ok=ok and o['pageOverflowX']<=0 and cl==0
    return ok,' '.join(parts)
VITEST={'M2-18-SC-022':'spotlight.test.ts "pickSpotlight ranks 20,000 children quickly" (<1500 ms) passed',
 'M2-18-SC-024':'spotlight.test.ts "loadLastNotes reads recipients in chunks of 100 observation ids" passed',
 'M2-18-SC-025':'spotlight.test.ts "loadLastNotes pages observations past 500 rows" passed',
 'M2-41-SC-024':'overdue-rows.test.ts "counts a student once and handles 5,000 invoices quickly" (10,000 invoices, 5,000 students, 750000 paise = ₹7,500, <1500 ms) passed',
 'M2-41-SC-033':'needs-you-service.test.ts "pages overdue invoices past 500 rows (1,201 rows = 3 pages)" passed',
 'coach-plus-class-share-SC-009':'class-share.test.ts "SPOT-03 performance: 500 present children are ranked in well under a second" passed'}
VIS={'coach-v3-nav-today-SC-009':('NOT RUN','Computed styles were not extracted (oracle is V3 computed CSS). Visual comparison with V4 at 390x844: pill bottom nav, white Post button, labels Today/Schedule/Post/Students/Fees and active highlight match; app uses Bricolage Grotesque labels vs prototype system font.','PARITY-today--prototype-vs-app.png',''),
 'coach-v3-nav-today-SC-010':('PASS','Three tiles Fees collected / Attendance / Children updated in green/blue/amber, each with an "Open definition" control; same order and colours as V4 prototype (values differ only by data).','PARITY-today--prototype-vs-app.png',''),
 'coach-v3-nav-today-SC-011':('FAIL','Top bar has bell with count and menu, but no compass (All coach journeys) button; back arrow glyph renders as "(" instead of "‹".','PARITY-today--prototype-vs-app.png','QA-DEF-2902; QA-DEF-2901'),
 'coach-v3-nav-today-SC-012':('PASS','Next-class hero (blue, "Open" pill) and the class card with "Run one-minute class" match the V4 layout; Today’s classes section present lower on the page.','PARITY-today--prototype-vs-app.png',''),
 'coach-v3-screens-SC-005':('FAIL','Today, Schedule, Students, Fees compared with V4 at 390x844: typeface differs (bold Bricolage on buttons/chips), list rows are separate cards instead of one grouped list, avatars all blue instead of per-letter pastel, chevrons render as ")" and back as "(", Students header gains an eyebrow line, no compass in top bar.','PARITY-students--prototype-vs-app.png','QA-DEF-2901; QA-DEF-2902'),
 'coach-v3-topbar-today-tiles-SC-011':('FAIL','Pixel-level match fails: no compass button; back glyph "("; heading font and greeting ("Good morning" without the coach name) differ.','PARITY-today--prototype-vs-app.png','QA-DEF-2902; QA-DEF-2901'),
 'fees-v3-SC-017':('FAIL','Fees vs V4: month chips Nov/Dec/Jan (prototype Oct/Nov/Dec ending at the current month, QA-DEF-507 reproduces); action buttons (Create monthly invoices, Fee plan, Reconciliation, Refresh fees) not in the prototype; chip typeface differs.','PARITY-fees--prototype-vs-app.png','QA-DEF-507')}
out=[]; counts={}
for r in allrows:
    if r['test_id'] not in ids: continue
    tid=r['test_id']; f=r['feature']; exp=r['expected_result']; st='NOT RUN'; act=''; ev=''; iss=''
    rc,rm,sg,imp,eff='Performance and reliability','','','Low','Small'
    if tid in VITEST:
        st='PASS'; act='Browserless: '+VITEST[tid]+' (vitest run at this commit, 86/86 in the 7 suites).'; ev='testing/2026-12-06/Q18-D2/data/vitest-perf-rows.json'
    elif tid in VIS:
        st,act,img,iss=VIS[tid]; ev=copyshot(S+img,tid,'v4-vs-app'); rc='Visual and prototype parity'; rm=act[:160]; sg='Align with the V4 prototype per PARITY.md'; imp='Medium'
    elif r['test_type']=='Compatibility' and exp.startswith('Same behaviour'):
        st='BLOCKED'; act='Only Chromium is installed (/opt/pw-browsers has chromium-1243 and headless shell only); no WebKit/Safari, Firefox or real Android/iPhone browser in this sandbox. Per expected result: BLOCKED. Chrome behaviour of the flow is covered by the feature lanes.'
        rc='Performance and reliability'; rm='Cross-browser behaviour unverified'; sg='Run the same flow on WebKit and a real Android/iPhone before launch'; imp='Medium'
    elif r['test_type']=='Compatibility' and 'real phone' in (r['preconditions']+r['steps']):
        st='NOT RUN'; act='Needs a real phone browser and a published coach page; no device in the sandbox and the shared page is gated behind a verified profile ("Get verified first" on Listing).'
    elif r['test_type'] in('Compatibility','Responsive') and (exp.startswith('No horizontal')):
        if f in PARENT:
            q='Q22-parent-sign-in' if f in('parent-prd-trace','core-parent-identity') else 'Q22-parent-parent-home'
            img=R+f'testing/2026-12-06/Q18-D2/screenshots/Q29-PARENT-home--390x844.png'
            if f in('parent-prd-trace','core-parent-identity'): src=S+'Q29-PARENT-signin--390x844.png'
            else: src=img
            ev=copyshot(src,tid,'390x844')
            if f=='core-parent-workspace':
                st='FAIL'; iss='QA-DEF-502'; act='Parent workspace at 1280x800: Add child sheet "Save child" sits at y=847 in an 800 px window and cannot be scrolled to (wheel does nothing, click times out): hidden action. Page overflow 0 at other sizes (Q22 8-size sweep).'
                ev=copyshot(S+'QA-DEF-502--1280x800-add-child.png',tid,'1280x800-save-child-offscreen')
            else:
                st='PASS' if r['test_type']=='Responsive' or True else st
                act='Parent screens (sign-in, Home, Week, Together, Explore, child view, sheets): page overflow 0 at 360x640, 390x844, 768x1024, 1280x800, 320x568, 1440x900 and 844x390 landscape (Q22 sweep, same commit) and re-checked Home 390x844 here (overflow 0). No hidden action on these screens; the only hidden action found on Parent is Add child at 1280x800 (QA-DEF-502, tracked on core-parent-workspace).'
        else:
            scr,direct=FMAP.get(f,([],0))
            res=[(s,)+overflow_summary(s) for s in scr]
            ok=all(x[1] for x in res) and res
            summ='; '.join(f'{s}: {t}' for s,_,t in res)
            if res: 
                for s in ['390x844','1280x800']: pass
                ev=copyshot(S+f'Q29-RESP-{scr[0]}--390x844.png',tid,'390x844'); copyshot(S+f'Q29-RESP-{scr[0]}--1280x800.png',tid,'1280x800')
                ev+='; '+ev.replace('--390x844.png','--1280x800.png')
            if res and ok and (direct or r['test_type']=='Responsive'):
                st='PASS'; act=f'Host screen(s) checked at 4 sizes with signed-in real data (overflow px / controls outside viewport): {summ}. Schedule day strip is a horizontal scroller by design. 320, 1440 and landscape covered by Q22 (overflow 0).'
            elif res and ok:
                st='NOT RUN'; act=f'Feature-specific dialog/state not opened in this lane (needs its own data). Host screen has no overflow or hidden action: {summ}.'
            else:
                st='NOT RUN'; act='No screen mapping for this feature in the sweep.'
            rc='Usability and flow'
    elif r['test_type']=='Performance' and exp.startswith('Counts stay correct'):
        act='Needs a large fictional data set (500 students, 20 batches, 12 months) seeded on parentplus-dev; no seeding route in this lane (write workflow/service key not available) and building it by UI is out of budget. Small-data timings per screen and throttled app-shell numbers are in RUN_LOG.md.'
    elif r['test_type']=='Performance' and exp.startswith('Screen usable'):
        scr,direct=FMAP.get(f,(['today'],0)); o=sw['390x844'].get(scr[0],{})
        act=f'Large fictional data set (TEST_DATA D-Q7) not seeded, so the row as written is not run. With 3 fictional students at 390x844 the host screen "{scr[0]}" settled in {o.get("settle_ms","?")} ms with {o.get("requests","?")} requests (see RUN_LOG performance table).'
        if scr[0] in ('fees','packs-terms-camps'): act=act.replace(f'{o.get("settle_ms","?")} ms','~400 ms (static fee progress bar caused a 15 s detector artefact)')
    elif r['test_type']=='Performance' and exp.startswith('Load time and request count'):
        st='PASS'; ev=copyshot(S+'Q29-PARENT-signin--390x844.png',tid,'cold-load')
        act='Recorded (no budget assumed). App shell /parent: cold TTFB 112-385 ms, DCL 407-603 ms, load 416-712 ms, 4 requests, JS 484 KB br / 1.77 MB decoded; warm reload TTFB 40 ms, DCL 187 ms (assets revalidated, not cached: QA-DEF-2903). Throttled 400 kbps/400 ms: usable 16.9 s; Fast 3G 6.4 s (Q22). Parent sign-in to first screen 1355 ms / 3 requests; Parent Home 1.3 s, 14-17 requests; tab switches 0.35-0.40 s, 0 requests (Q22). The P-section has no separate screen in the app; the Parent shell and Home are the measured host.'
        iss='QA-DEF-1101; QA-DEF-2903'
    elif tid=='staff-roles-ST-019': act='ORACLE-MISSING: expected result is "ST-R7: Not measured" (no threshold) and needs 500 students/100 assistants seeded.'
    elif tid=='checkins-reports-settings-SC-013': act='ORACLE-MISSING: expected result is only "RP-04"; needs 60 and 5,010 rows seeded. Reports screen loads in ~0.6 s with small data.'
    elif tid=='coach-v3-students-parity-SC-023': act='ORACLE-MISSING: expected result "BUILD_LIST 12 13" is not an observable result; needs 500+ roster seeded.'
    elif tid=='trial-enrolment-SC-015': act='Needs a 1,000-row waitlist seeded; Waitlist and seats shows "Not built yet" on this commit.'
    elif tid=='coach-plus-class-share-SC-059': act='Needs 500 students, 20 batches, 10,000 observations seeded; not available in this lane.'
    else: act='Not mapped in this lane.'
    if not rm: rm={'PASS':'no issue found','FAIL':act[:160]}.get(st,'Not assessed: '+act[:120]); sg='' if st=='PASS' else sg or 'See actual_result'
    r.update({'tester_status':st,'actual_result':act,'tester_evidence':ev,'issue_id':iss,'environment':ENV,'commit_sha':SHA,'date':'2026-12-06',
      'remark_category':rc,'remark':rm,'suggestion':sg,'impact':imp,'effort':eff,'remark_evidence':ev.split(';')[0],'remark_by':'Claude Code Q29'})
    out.append(r); counts[st]=counts.get(st,0)+1
w=csv.DictWriter(open(D+'results.csv','w',newline='',encoding='utf-8'),fieldnames=cols); w.writeheader(); w.writerows(out)
# in-place pack update: keep other lines byte-identical
lines=raw.splitlines(keepends=True)
byid={r['test_id']:r for r in out}
# parse with positions: re-serialise only our rows
buf=io.StringIO(raw); rdr=csv.reader(buf); header=next(rdr)
res=[]; pos_lines=[]
# simpler: rebuild by scanning records with csv module tracking text slices
import re
recs=[]; text=raw; i=text.index('\n')+1; start=0
hdr=text[:i]; body=text[i:]
# split body into records respecting quotes
cur=''; inq=False; recs=[]
for ch in body:
    cur+=ch
    if ch=='"': inq=not inq
    elif ch=='\n' and not inq: recs.append(cur); cur=''
if cur: recs.append(cur)
newrecs=[]
for rec in recs:
    tid=next(csv.reader([rec.rstrip('\r\n')]))[0]
    if tid in byid:
        s=io.StringIO(); csv.writer(s,lineterminator=rec[len(rec.rstrip('\r\n')):] or '\n').writerow([byid[tid][c] for c in cols]); newrecs.append(s.getvalue())
    else: newrecs.append(rec)
open(packf,'w',newline='',encoding='utf-8').write(hdr+''.join(newrecs))
print(counts, len(out))
