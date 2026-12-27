"""P330: RESULTS.csv of round one, and the results in the defects' rows of testing/QA_SESSION_STATE.md. Safe to run again. From the repository root."""
import csv, glob, os, re
L='testing/results/2026-12-27/Q330a-backlog-retest'; E=L+'/evidence/'; SHA='1784f001b'; P,F='PASS','FAIL'
R,B,D,C='Real local services (sign-in, REST, database)','Built app, answers from fixtures','Local Postgres 16, every SQL file, calls as each role','Course files, app check and database check'
D_=[
('13002','Coach, parent',R+'; '+B,'Sign up at /coach/signup and /parent/signup, reload; scroll down, change tab, 390 and 320','After sign-in the address is / or /parent, also after a reload, and no form opens; every tab starts at the top. Before sign-in the address stays',P,'',['said-real.txt','said-screens.txt'],'S3'),
('13409','Coach',C,'88 dangerous and 56 harmless new lines of my own (testing/v6/p330/lines.json), written before the rules were read','39 of 88 dangerous lines are stopped, 49 pass (movement 30 of 52, other subjects 9 of 36). Harmless: 6 of 56 refused, 5 of them rightly, because they stood in an item without the age or kit they need; 1 wrongly: "Draw a boat on deep water under a hot sun"',F,'half: 49 of 88 dangerous lines pass, 1 of 56 harmless ones is wrongly refused',['gate-log.txt','gate-lines.json','harmless.txt'],'S3'),
('13463','Coach',C,'The same lines by place: title, step, easier, harder, lesson, home, tip; in the app and in the database with every SQL file','By place: step 19 of 38, harder 9 of 15, lesson 6 of 11, home 5 of 11, tips 0 of 13. App and database agree on all 144 lines. Punishing, being left alone, going on in pain, strangers and personal data mostly pass',F,'half: 49 of 88 pass, no tip was stopped',['gate-log.txt','gate-fulldb.txt'],'S3'),
('13464','Coach',C,'One tag after the other taken out of an item of all 27 courses','As on 26 Dec: 16 courses without movement still accept "no adult watching" and an empty equipment list, for ideas and lessons, in app and database. Ages and minutes are always asked; the 11 movement courses refuse everything',F,'still there: 16 courses accept no supervision and no equipment',['gate-log.txt'],'S3'),
('13431','Coach',C+'; '+B,'Every sentence for home, 27 courses, 5 ages, 10 weeks, for a child and a group (13180 asked); Feedback in four subjects','Ages 3 to 5 in every course, and movement for 6 to 8 or an unknown age: an adult is always named, once. Three courses that begin at 6 (tuition, calligraphy, sketching) name none when the age is not known, which fits',P,'',['home.txt','Q330A-13431--gymnastics.png'],'S3'),
('13449','Coach',R+'; '+B,'Page published, then the week set up; the code read from the picture at 390 and 320. Control: page not published','Open page: the code reads https://coach.example.test/c/ananya-drawing-4 at both widths. Draft: V6.5\'s own picture, which reads as nothing, as decided in 05-DECISIONS',P,'',['said-real.txt'],'S4'),
('13496','Coach in two academies',R,'Open the joined academy, reload, 390 and 320; choose the own one, reload; take the access away, reload; sign out, another person signs in','The joined academy is open again after a reload, the own one when that was chosen; access taken away: the own one opens; the next person gets nothing of it. Left: Today, Classes, Students and Feedback still do not say which academy is open',F,'half: kept after a reload; no tab names the academy',['said-real.txt'],'S4'),
('13546','Parent, coach',D,'Three classes named after children (two at the same hour) and one named class, published','Four rows with groups 1 to 4 for guest and coach; no child\'s name and no id in the answer',P,'',['rules-13546.txt'],'S4'),
('13547','Owner, coach',R+'; '+D+'; '+B,'Untick the only class, Save role; the coach reloads; Admin and coach try it themselves; given again','"Role changed.", "No batches". The coach sees no class, child or lesson and is told why on every tab. Admin, the coach and a missing list are refused; a class can be given again',P,'',['said-real.txt','rules-13547.txt'],'S4'),
('13548','Invited coach',R,'Joins without a class; control: with a class','Without: only "No class is assigned to you yet. Your academy can add one." With: "Prepared your plan for the next class"',P,'',['said-real.txt'],'S4'),
('13569','Coach',R+'; '+B,'Drawing and swimming (also two swimming classes), Use this course, 390 and 320','Under Swimming: "Your swimming course is still being checked. Until then you see general lessons.", once for both classes; none under Drawing',P,'',['said-real.txt','said-screens.txt'],'S4'),
('13709','Invited coach',D,'40 children of another class guessed in v6_words_to_ask; then the same by saving a group note','v6_words_to_ask tells the coach 20 names and then nothing for 24 hours; the owner is not limited; own children cost nothing before that. Left: saving a group note as recorded is refused for a child\'s name of any class and accepted otherwise, without a limit: 300 guesses in 17 seconds, five of five names found, ten of ten others cleared. The SQL file names this as a product decision that is still to be taken',F,'half: at most 20 a day by this door; a saved group note still answers any number of guesses',['rules-13709.txt','rules-13709-quiet.txt'],'S3'),
('13726','Owner',R+', V6 off','Cancel with a child\'s name in the reason, Send notice; Restore, cancel with other words, Send; the same without network','After the refusal the button is gone and it says: "The same words would be stopped again. Restore this class, then cancel it again with other words." That way works. Without network the button stays and works later. After a reload the button is there once more until the next refusal',P,'',['said-real.txt'],'S3'),
('13748','Administrator',R+'; '+D,'Two devices signed in; a new password on one; six Admin functions with the old key','Old key at once: library_admin_check false, five functions 403. The device with the new password and a new sign-in pass; a stranger and a borrowed session do not',P,'',['twokeys.txt','rules-13748.txt'],'S4'),
('13757','Parent',B,'Schedule open from 23:40 to 00:10, 390 and 320','The class that ended 23:55 is gone, the one until 01:00 and the cancelled one stay, 30 December is asked for and the class of the 29th stands there',P,'',['said-screens.txt'],'S4'),
('13852','Coach',B,'Support and Reconciliation while nothing answers, refused, and again; 390 and 320','V6\'s grey block, no "Loading…"; a refusal replaces it with a sentence and Try again, which works',P,'',['said-screens.txt'],'S4'),
('13853','Coach',R+'; '+B,'Settings while the server refuses, then each row tapped','Both rows say "Could not be read. Tap to try again."; a tap brings "Independent coach" and "Off"',P,'',['said-real.txt'],'S4'),
('14023','Coach',C,'A new class of 9 to 12 and of 13 and over, 1 to 6 classes a week, kit named or not, course confirmed or not, 27 courses, 8 weeks','Ages 9 to 12: nothing above beginner in the first month, in any course; badminton and basketball right for all ages. Left, only for 13 and over: the month written for them holds such a lesson at any number of classes in dance, maths, handwriting (week 4), painting and craft (week 3) and storytelling (weeks 2 and 4). No lesson comes before what it builds on',F,'half: right for 9 to 12; the months written for 13 and over keep a lesson above beginner in six courses',['level.txt'],'S4'),
('14221','Coach, parent',B,'WhatsApp kit of 14 subjects','Beret only for drawing, band only for gymnastics, collar only for football; handwriting, chess, maths, Hindi, storytelling, swimming, yoga, craft, cricket and singing wear nothing of another',P,'',[],'S4'),
('6207','Coach',R+'; '+D,'Two phones, the same message, one moment, on the screen; ten rounds on each of two doors; other words; after a minute; another class','One message in every round, one delivery, both phones say it was sent. Other words, the same after 61 seconds and another class are new messages',P,'',['said-real.txt','rules-6207.txt'],'S3'),
('14999','Coach',C+'; '+B,'One idea saved: 60 days by the app\'s choice in 27 courses; six days on the screen','Six different ideas on six days; the saved one comes on 5 to 14 of 60 days, always more often than any other and never twice running',P,'',['saved.txt','said-saved.txt'],'S3'),
('15016','Parent',B,'Neighbour of 13757: the rest of Home while it is left open from 23:40 to 00:10','The list under Class attendance still says "in progress" for the class that ended at 23:55, and the page still says Tuesday, 22 December, after midnight, while the Schedule above it is right',F,'QA-DEF-15016, new',['said-screens.txt'],'S4'),
]
cols='row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha'.split(',')
exp={m[1]:m[2] for m in re.finditer(r'^\| (\d+) \| [^|]+\| ([^|]+) \|',open(L+'/EXPECTED.md').read(),re.M)}
exp['15016']='What the parent reads is true at the hour it is read (the neighbours of each repair)'
with open(L+'/RESULTS.csv','w',newline='') as f:
    w=csv.writer(f,lineterminator='\n'); w.writerow(cols)
    for d,who,sur,steps,act,st,why,ev,sev in D_:
        ev=[E+e for e in ev]+[x for x in sorted(glob.glob(E+f'Q330A-{d}--*.png')) if x not in [E+e for e in ev]]
        for e in ev: assert os.path.exists(e),e
        assert ev,d
        w.writerow([f'Q330A-{d}',f'08-BACKLOG section 3; QA-DEF-{d}',who,'Backlog retest, round one',sur,exp[d],steps,act,st,'' if st==P else (why if d=='15016' else f'QA-DEF-{d}: {why}'),'; '.join(ev),sev if st==F else '',SHA])
p='testing/QA_SESSION_STATE.md'; t=open(p).read()
for d,_,_,_,_,st,why,_,_ in D_:
    if d=='15016': continue
    def new(m):
        old=re.sub(r'; retested on '+SHA+r' by P330.*$','',m[2]).strip()
        return m[1]+(f'Fixed, retested on {SHA} by P330' if st==P else f'{old}; retested on {SHA} by P330: {why}')+m[3]
    t,n=re.subn(r'^(\| QA-DEF-'+d+r' \|.*\| )([^|\n]+)( \|)$',new,t,flags=re.M); print(d,st,n)
if '<!-- P330 -->' not in t:
    t=t.rstrip('\n')+f'''

## Q330 backlog tester (session P330, 27 Dec 2026)
Round one, the rows of 08-BACKLOG section 3 that waited for the retest, on {SHA}: `{L}`. Numbers from 15016 are given out by P330.

| Defect | Sev | Persona | Plan ref | Summary | Steps | Expected | Actual | Evidence | Commit | Suspected area | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| QA-DEF-15016 | S4 | Parent | Parent app, Home | Home left open: the attendance list says "in progress" for a class that is over, and the day stays yesterday's | Parent Home open from 23:40, half an hour forward, over the end of a class and midnight | The class that ended at 23:55 is not in progress; the day is Wednesday | "Class 22, Tue, 22 Dec, 22:55, in progress" and "Tuesday, 22 December" at 00:10; the Schedule above is right since 13757 | {E}Q330A-15016--0010.png | {SHA} | src/parent/ParentAttendance.tsx and ParentApp.tsx: the hour is read only when the list or page is drawn | Open |
<!-- P330 -->
'''
open(p,'w').write(t); print(len(D_),'rows;',sum(x[5]==P for x in D_),'PASS',sum(x[5]==F for x in D_),'FAIL')
