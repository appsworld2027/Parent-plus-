#!/usr/bin/env python3
import json,csv,os,collections
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P='testing/2026-12-07/Q58-r3-coachv3/'
plan=list(csv.DictReader(open(D+'/../R3-plan/lanes/Q58-coachv3.csv')))
rows={}
for l in open(D+'/logs/results.jsonl'):
    d=json.loads(l)
    if d['status']=='NOT' and d['status_reason']=='RUN': d['status']='NOT RUN'; d['status_reason']=''
    rows[d['test_id']]=d
rows['coach-w1-families-SC-020']['status_reason']='Carry row: needs two physical phones and a real browser push; hosted legs for founder rows 190-193 were executed in two browser contexts (see actual_result).'
rows['coach-v3-post-contract-Q7-013']['status_reason']='round 3 budget: not reached by Q58 (a Post-contract save was not traced to the parent app and notification).'
idmap={'D5801':'QA-DEF-5801','D5802':'QA-DEF-3401; QA-DEF-3502 (same symptom: silent cut at field limit)','D5803':'QA-DEF-5803','D5804':'QA-DEF-5804','D5805':'QA-DEF-5805','D5806':'QA-DEF-5806','D5807':'QA-DEF-5807'}
env='parentplus-dev via Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8 (MM c29fc28f), Chrome headless 390x844'
out=[];cnt=collections.Counter()
for p in plan:
    t=p['test_id'];d=rows.get(t)
    if not d:
        d=dict(status='NOT RUN',status_reason='round 3 budget: not reached by Q58',actual_result='Not executed.',tester_evidence='',issue_id='')
    if d['status']!='PASS' and not d['status_reason']: d['status_reason']='see actual_result'
    iss=idmap.get(d['issue_id'],d['issue_id'])
    cnt[d['status']]+=1
    out.append([t,d['status'],d['status_reason'],d['actual_result'],d['tester_evidence'],iss,env,'c29fc28f','2026-12-07'])
w=csv.writer(open(D+'/results.csv','w',newline=''))
w.writerow('test_id,status,status_reason,actual_result,tester_evidence,issue_id,environment,commit_sha,date'.split(','))
w.writerows(out)
print(len(out),dict(cnt))
rem=[json.loads(l) for l in open(D+'/logs/remarks.jsonl')]
extra=[
('coach-needs-you-CP7.1-H','Today / Needs you','Visual and prototype parity','The v4 prototype Today card lists seven queues (feedback, fees, trials, approvals, past classes, messages, cases); the build card lists only feedback and fees, so a tutor must scroll several separate sections to find the rest.','Add the other queues as Needs you rows that open their own list, as in v4.','High','Large','testing/2026-12-07/Q58-r3-coachv3/screenshots/setup--proto-today.png'),
('coach-v3-screens-Q7-002','Students / Add a student','Usability and flow','A 101-character name is silently cut to 100 and saved as "Student saved."; the tutor never learns the name changed.','Refuse with "up to 100 characters" or show a counter near the limit.','Medium','Small','testing/2026-12-07/Q58-r3-coachv3/screenshots/coach-v3-screens-Q7-002--01-101-name.png'),
('coach-v3-screens-Q7-011','Students / Add a student','Usability and flow','A half-typed student name is lost on reload with no notice, while the Post screen keeps a device draft; behaviour differs between forms.','Keep a device draft in the Add student and follow-up forms too.','Medium','Medium','testing/2026-12-07/Q58-r3-coachv3/screenshots/coach-v3-screens-Q7-011--01-after-reload.png'),
('coach-v3-post-contract-Q7-012','Post / observation edit','Performance and reliability','When the same observation is edited on two devices, the second Save feedback stays greyed with no message and its text is dropped.','Show "Updated on another device, reload to see it" and keep the typed text.','High','Medium','testing/2026-12-07/Q58-r3-coachv3/screenshots/coach-v3-post-contract-Q7-012--01-double-tap.png'),
('coach-needs-you-CP7.1-P','Coach-role staff Today','Trust, privacy and safety','A coach-role staff member assigned to a batch sees "All caught up", 0 children and "could not load" although two children in that batch need feedback; nothing leaks but the staff member cannot work.','Make get_coach_families and the batch-scoped reads work for assigned staff.','High','Medium','testing/2026-12-07/Q58-r3-coachv3/logs/sec-staff.txt'),
('coach-w5-tutor-extras-Q7-002','Workshops','Content and wording','Out-of-range capacity and dates show raw database wording such as "out of range for type integer".','Validate in the form and show plain sentences.','Medium','Small','testing/2026-12-07/Q58-r3-coachv3/logs/sec-w5.txt'),
('coach-w5-tutor-extras-Q7-001','Workshops','Usability and flow','A workshop with start and end in 2020 is accepted and created.','Refuse past dates or ask the tutor to confirm.','Low','Small','testing/2026-12-07/Q58-r3-coachv3/screenshots/coach-w5-tutor-extras-Q7-001--01-all-empty.png'),
('coach-v3-menu-toast-Q7-002','Menu / About you','Content and wording','Bio of 20,000 characters is cut to 1,000 and saved with "Profile saved."; error wording for years is clear ("Enter years of experience as a whole number") but the cut gives no hint.','Show the limit under the field and refuse over-long text.','Medium','Small','testing/2026-12-07/Q58-r3-coachv3/screenshots/coach-v3-menu-toast-Q7-002--02-limits-accepted.png'),
('coach-v3-nav-today-Q7-002','Today / follow-up','Usability and flow','121-character follow-up titles are cut to 120 and saved as "Follow-up added." with no note.','Same fix as other forms: visible counter or refusal.','Low','Small','testing/2026-12-07/Q58-r3-coachv3/screenshots/coach-v3-nav-today-Q7-002--01-121-refused.png'),
]
for e in extra: rem.append(dict(zip(['test_id','screen','remark_category','remark','suggestion','impact','effort','remark_evidence'],e)))
w=csv.writer(open(D+'/REMARKS.csv','w',newline=''))
k='test_id,screen,remark_category,remark,suggestion,impact,effort,remark_evidence,remark_by'.split(',')
w.writerow(k)
for r in rem: w.writerow([r.get(c,'') for c in k[:-1]]+['Claude Code Q58'])
print(len(rem))
seen='c29fc28f / dpl_9wmCyTye51F1PVqx1tZukrua6yo8'
def S(t,n): return P+'screenshots/'+n
defs=[
('QA-DEF-5801','S3','Coach','Today / Needs you','Needs you card shows only feedback and fees; v4 shows seven queues','Sign in as owner; open Today; compare with v4 prototype Today','Needs you card lists feedback, fees, trials, approvals, past classes, messages and cases, each opening its own list (CP7.1-H)','Only feedback and fees rows; other queues are separate sections or absent',P+'screenshots/setup--proto-today.png','src/coach (Today Needs you card)','coach-needs-you-CP7.1-H'),
('QA-DEF-5803','S3','Coach','Today follow-up, Students add, Menu About you','Half-typed text in Today follow-up, Add a student and About you is lost on reload with no notice','Type text without saving; reload','Device draft kept or a notice (Post screen keeps a draft)','Text gone, no notice',P+'screenshots/coach-v3-screens-Q7-011--01-after-reload.png','src/coach (forms)','coach-v3-nav-today-Q7-007; coach-v3-topbar-today-tiles-Q7-009; coach-v3-screens-Q7-011; coach-v3-menu-toast-Q7-011'),
('QA-DEF-5804','S3','Coach','Post / observation edit','Same observation edited on two devices: second device is not told its save was not applied','Open a recorded observation on devices A and B, save on A, edit and Save feedback on B','Message that it changed elsewhere, text kept','B Save feedback stays greyed, no message, text not stored',P+'screenshots/coach-v3-post-contract-Q7-012--01-double-tap.png','src/coach (save_observation)','coach-v3-post-contract-Q7-012; coach-v3-schedule-post-Q7-012'),
('QA-DEF-5805','S2','Coach','Coach-role staff','Coach-role staff assigned to a batch sees no data: Today empty, Students "could not load", get_coach_families 403 "Academy unavailable"','Sign in as staff with role coach assigned to batch Q58 Clay Juniors; open Today, Students, Families','Assigned batch children and feedback needs are visible','All caught up, 0 children, could not load; REST returns [] for assigned batch (nothing leaks)',P+'logs/sec-staff.txt','supabase get_coach_families / RLS for academy_staff','coach-needs-you-CP7.1-P'),
('QA-DEF-5806','S3','Coach','Menu / Workshops','Out-of-range capacity, impossible date and over-long title show raw database errors','Workshop form: capacity 99999999999; date 2026-13-45; 5,000-character title','Plain sentence beside the field','Raw text such as value is out of range for type integer / violates check constraint workshops_title_check',P+'logs/sec-w5.txt','src/coach workshops form','coach-w5-tutor-extras-Q7-002'),
('QA-DEF-5807','S4','Coach','Menu / Workshops','Workshop with past start and end dates (2020) is accepted','Workshops: create with start and end in 2020','Refused or confirmed','Workshop created, row stored',P+'screenshots/coach-w5-tutor-extras-Q7-001--01-all-empty.png','src/coach workshops form','coach-w5-tutor-extras-Q7-001'),
]
w=csv.writer(open(D+'/DEFECTS.csv','w',newline=''))
w.writerow('id,sev,app,area,summary,steps,expected,actual,screenshot,seen_on,suspected_file,status,retest,test_ids'.split(','))
for x in defs: w.writerow(list(x[:9])+[seen,x[9],"Open","Next fix retest",x[10]])
