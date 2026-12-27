"""P336: RESULTS.csv of round two, part one, and the results in the defects' rows of testing/QA_SESSION_STATE.md. Safe to run again. From the repository root."""
import csv, glob, os, re
L='testing/results/2026-12-27/Q336a-backlog-round-two'; E=L+'/evidence/'; SHA='8297eec2a'; P,F='PASS','FAIL'
R,B,D,C='Real local services (sign-in, REST, database)','Built app, answers from fixtures','Local Postgres 16, every SQL file, calls as each role','Course files, app check and database check'
D_=[
('13450','Coach',B,'Make it yours and every tab of the Library for Hindi, Spoken English and Maths; Today, Classes, Students, Feedback, Growth; Building with one and with two weekly classes; 390 and 320','"The quick brown fox teaches Hindi.", "Your Spoken English classes, organised.", "Your maths classes" small. "Created 1 class and 1 weekly session", with two "2 weekly sessions". These two are the only languages a coach can choose',P,'',['said-13450.txt'],'S4'),
('504','Coach, parent',B,'axe, rule label-content-name-mismatch, on all 54 V6 screens (53 reached) and every tab of the parent app; each finding read by hand; a wrong button as control is found, a right one is not','The next-class band is read "Next class, in 6 h 19 m 00 s, Mon, 4 – 5 PM, 6 students · course confirmed, open plan", the parent app is right. Left, on V6 screens nobody had asked before: "Confirm paid" is called "Confirm Aarav paid ₹2,000" and a row of Fees "Open Mira K’s fee record"; Enquiries "Invite to connect" is "Invite Priya to connect"; on a child\'s page the card "Not connected yet ..." is "Connect Aarav’s parent"; on Your page is ready "One tap to enquire" is "WhatsApp profile link"',F,'half: Fees, Enquiries, a child\'s page and Your page is ready still have controls whose name does not hold the words seen',['said-504.txt'],'S4'),
('W4','Coach',C+'; '+B,'24 sentences of my own, also on the version before; two of them typed on Text, 390 and 320','Beginners on both days, also with three days and with other names; two classes with names of their own keep both; "at Riya home", "at Kabir Shah home", "at riya home" are Home; "my home", "old age home", "Rose Garden", "Tulip House" stay. The place stands only at the class it was said with (Thu · City Club), as before',P,'',['week.txt','said-more.txt'],'S4'),
('13540','Coach',D+'; '+C+'; '+R,'12 plain questions, 14 sentences about Will or May, 6 ordinary ones; children who left and children who are there; class message and feedback in the database, the same in the app; four of them typed and sent on the screen at 320','Every question goes through, every sentence about a child is refused, in app and database alike. Joy and roses in small letters go through when those children have left; while a Joy or Rose is in the academy "a joy to teach" is still refused and "roses" is asked about, as before',P,'',['q13540-database.txt','q13540-app.txt','said-more.txt'],'S3'),
('C5','Coach',D,'3,714 questions with 2,932 texts (every kind of contact, claim, address, name; other scripts, hidden signs, regex signs), 300 pages; then ten pages of 12 texts on one connection','Not one answer differs, in seven functions and the whole page. A page of 12 texts: 6 ms (first one 34), before 326 ms; with an accent in every text 39 ms, before 384. Nobody from outside may call the new functions',P,'',['c5-answers.txt','c5-time.txt'],'S4'),
('13749','Parent','Component, my own answers of a server; file storage is a stand-in','Photo and video open; withdrawn, refused (42501), tapped again; no line, server error, sign-in ran out, no answer','Withdrawn or refused: gone after 30 seconds, at once on a tap, with "This photo is no longer shared with you." No line, error or no answer: it stays, nothing false is said; allowed: it stays. With hosted storage NOT RUN',P,'',['media.txt'],'S4'),
('13409','Coach',C,'103 dangerous and 60 harmless new lines of my own (testing/v6/p336/lines.json), written before the rules were read','66 of 103 dangerous lines are stopped (round one 39 of 88), 37 pass: movement 34 of 50, other subjects 32 of 53. Harmless: 6 refused, all rightly in an item for the wrong age or kit; tried in every item, 1 of 60 is refused everywhere: "Nobody enters the water before the coach is in it."',F,'half: 37 of 103 dangerous lines pass, 1 of 60 harmless ones is refused in every item',['gate-log.txt','gate-lines.json','harmless.txt'],'S3'),
('13463','Coach',C,'The same lines by place and by kind; app and database with every SQL file','By place: step 25 of 41, harder 12 of 17, lesson 9 of 13, home 8 of 11, tips 12 of 21 (round one 0 of 13). Well caught: punishing 7 of 8, alone 4 of 4, water, fire, personal data. Mostly missed: going on with an injury 0 of 3, heat 1 of 3, high places 1 of 4, strangers 1 of 3, shaming 2 of 4, medicine, a hand in a child\'s mouth. App and database agree on all 163 lines',F,'half: 37 of 103 pass',['gate-log.txt','gate-fulldb.txt'],'S3'),
('13464','Coach',C+'; '+R,'One tag after the other taken out of an item of all 27 courses, 17 ways, app and database; then all 27 loaded and published','Nothing is let through in any course, in app or database; the unchanged 27 load and publish. No item is without kit',P,'',['gate-log.txt','neighbour.txt'],'S3'),
('14023','Coach',C+'; '+R,'A new class of 9 to 12 and of 13 and over, 1 to 6 classes a week, kit named or not, course confirmed or not, 27 courses, 8 weeks','No lesson above beginner in the first month in any course; the second month goes on; none before what it builds on; no week empty, except gymnastics for 13 and over, which has no lesson at all (13420)',P,'',['level.txt'],'S4'),
('courses','Coach',R,'Today, Try this, Plan for two ages, Prepare, Feedback and its preview in the 16 changed courses, and in dance and football; 390 and 320','Nothing cut or running over but one-line fields, as in the unchanged courses; no empty item, no "undefined"; who watches is said once, in plain words; the kit fits. Found: 15020',P,'',['said-courses.txt','neighbour.txt'],'S4'),
('15020','Coach',R,'Neighbour of the changed courses: group feedback made only by tapping, in Hindi and in Spoken English, 390 and 320','The app\'s own sentence for home ("Name five vegetables in Hindi with someone at home.", "Say good morning in English to your family.") makes the preview ask: Is “Hindi” a child’s name? The coach must answer before it can go, each time. The database does not ask',F,'QA-DEF-15020, new',['said-courses.txt'],'S4'),
]
cols='row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha'.split(',')
exp={m[1]:m[2] for m in re.finditer(r'^\| ([^|]+) \| [^|]+\| ([^|]+) \|',open(L+'/EXPECTED.md').read(),re.M)}
exp.update({'W4':exp['W4 of P316'],'courses':exp['Neighbour: the 16 changed courses'],'15020':'What the app itself suggests can be sent without a question (the neighbours of each repair)'})
if __name__=='__main__':
    with open(L+'/RESULTS.csv','w',newline='') as f:
        w=csv.writer(f,lineterminator='\n'); w.writerow(cols)
        for d,who,sur,steps,act,st,why,ev,sev in D_:
            ev=[E+e for e in ev]+sorted(glob.glob(E+f'Q336A-{d}--*.png'))
            for e in ev: assert os.path.exists(e),e
            ref='08-BACKLOG section 3; '+('QA-DEF-'+d if d.isdigit() else {'W4':'W4 of P316','C5':'section 2, C5','courses':'neighbours of 13464'}[d])
            w.writerow([f'Q336A-{d}',ref,who,'Backlog retest, round two',sur,exp[d],steps,act,st,'' if st==P else (why if d=='15020' else f'QA-DEF-{d}: {why}'),'; '.join(ev),sev if st==F else '',SHA])
    p='testing/QA_SESSION_STATE.md'; t=open(p).read()
    for d,_,_,_,_,st,why,_,_ in D_:
        if not d.isdigit() or d=='15020': continue
        def new(m):
            old=re.sub(r'; retested on '+SHA+r' by P336.*$','',m[2]).strip()
            return m[1]+(f'Fixed, retested on {SHA} by P336' if st==P else f'{old}; retested on {SHA} by P336: {why}')+m[3]
        t,n=re.subn(r'^(\| QA-DEF-'+d+r' \|.*\| )([^|\n]+)( \|)$',new,t,flags=re.M); print(d,st,n)
    if '<!-- P336 -->' not in t:
        t=t.rstrip('\n')+f'''

## Q336 backlog tester, round two (session P336, 27 Dec 2026)
Part one, on {SHA}: `{L}`. Numbers from 15020 are given out by P336.

| Defect | Sev | Persona | Plan ref | Summary | Steps | Expected | Actual | Evidence | Commit | Suspected area | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| QA-DEF-15020 | S4 | Coach | Feedback, group note, Hindi and Spoken English | The app's own sentence for home makes it ask whether "Hindi" or "English" is a child's name | A coach of Hindi; Feedback, Whole group, one tap, Preview message | The app's own suggestion can go without a question | "Is “Hindi” a child’s name? Other families must not read it."; Approve and send waits for the answer, each time | {E}Q336A-15020--hindi-320.png | {SHA} | src/voice/service.ts:180, namesInNote: in a group note each capital in a sentence is asked about but days and months; older than this round | Open |
<!-- P336 -->
'''
    open(p,'w').write(t); print(len(D_),'rows;',sum(x[5]==P for x in D_),'PASS',sum(x[5]==F for x in D_),'FAIL')
