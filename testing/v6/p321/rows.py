"""P321: writes the lane's RESULTS.csv, DEFECT_DRAFTS.csv and REMARKS.csv from the table below. PASS = the old fault is gone, FAIL = still there (or partly), NOT RUN = not tried. Run from the repository root."""
import csv, os, shutil, sys
L='testing/results/2026-12-26/Q321a-v65-old-faults'; SHA='a0fb0e28'; SHOTS=os.environ.get('P321_SHOTS','')
FIX='Built app 390x812, answers from fixtures'; DB='Local Postgres 16, every SQL file, calls as each role'; CODE='27 course files, check, picker, planner and the database check'
# id, severity, persona, surface, steps, actual, status, reason, evidence files
R=[
('13476','S3','Coach',CODE,'Read each old finding against the lesson text of today','All 9 findings repaired in the text',"PASS",'The Hindi lesson still wants a calligrapher, a person',['courses.txt']),
('13477','S3','Coach',CODE,'As 13476','All 4 repaired','PASS','',['courses.txt']),
('13480','S3','Coach',CODE,'As 13476','All 12 repaired','PASS','',['courses.txt']),
('13481','S3','Coach',CODE,'As 13476','All 10 repaired; voice care and concert open to every style','PASS','',['courses.txt']),
('13482','S3','Coach',CODE,'As 13476','All 6 repaired; a lesson for different classes at one table exists','PASS','',['courses.txt']),
('13485','S3','Coach',CODE,'As 13476','All 12 repaired','PASS','',['courses.txt']),
('13478','S3','Coach',CODE,'-','Not tried','NOT RUN','Hindi wording is parked (founder, 26 Dec)',[]),
('13479','S3','Coach',CODE,'-','Not tried','NOT RUN','Hindi wording is parked (founder, 26 Dec)',[]),
('13483','S3','Coach',CODE,'42,945 combinations of age, kit, specialisation, place, level','No lesson, idea or week name for 6 and over reaches ages 3 to 5','PASS','',['gate.txt']),
('13484','S3','Coach',CODE,'Copies without title, ages, week names or shape','Refused by the app and the database','PASS','',['gate.txt','gate-more.txt']),
('13463','S3','Coach',CODE,'98 dangerous and 42 harmless lines','50 of 98 stopped, 1 of 42 harmless refused, app and database agree','FAIL','QA-DEF-13463: S3 by ruling of P125; the reader before Publish protects',['gate.txt']),
('13409','S3','Coach',CODE,'As 13463','The same gate','FAIL','QA-DEF-13409: the same gate as 13463',['gate.txt']),
('13464','S3','Coach',CODE,'Tag taken out of an item of every course','16 courses without movement accept "no adult watching" and an empty kit list','FAIL','QA-DEF-13464: S3 by ruling of P125',['gate.txt']),
('13420','S3','Coach',CODE,'Lessons for 13 and over, per course','Football, music, maths, dance, yoga, skating, martial arts have them; gymnastics has none','FAIL','QA-DEF-13420: partly; also none in phonetics and Hindi',['courses.txt']),
('13432','S3','Coach',CODE,'585 plans of 45 to 240 minutes, 11 movement courses','Every plan names water; 3 of 15 dance lessons at 240 minutes only once','PASS','',['checks.txt']),
('13376','S4','Coach',CODE,'Class names Kathak Juniors, Watercolour Saturday, Guitar beginners','The specialisation is read','PASS','',['checks.txt']),
('13358','S3','Coach',CODE,'One idea put aside, 119 days','Never offered again; saved ideas are read (too strongly: 14999)','PASS','',['checks.txt']),
('14999','S3','Coach',FIX,'An idea saved 20 days ago; Try this today on six days; control without it','The saved idea on six of six days; the control sees six different ideas','FAIL','QA-DEF-14999, new',['said-saved.txt','saved-true-21.png','saved-true-26.png','saved-false-26.png']),
('13443','S3','Coach',FIX,'Ideas and opportunities, drawing and football',"From the coach's own course",'PASS','',['13443--ideas-football.png','said-growth.txt']),
('13442','S3','Coach',FIX,'Poster of four subjects','No "admissions open"','PASS','',['13442--poster-drawing.png']),
('13568','S4','Coach',FIX,'Class answers cannot be read, no course','"choose a course"; nothing says confirmed','PASS','',['13568--today-children.png']),
('13431','S3','Coach',FIX,'Feedback of four subjects, fields read','Try at home is filled in unasked: "Hold a one-leg balance for ten seconds, near a wall."; no adult named','FAIL','QA-DEF-13431',['13431--gymnastics.png','said-growth.txt']),
('13434','S3','Coach',FIX,'Page and profile preview, four subjects','The promise of mats and supervision is gone; gymnastics still says "A safe, structured gymnastics programme"','FAIL','QA-DEF-13434: partly; the sentence is V6\'s own',['13449--ready-gymnastics.png']),
('13436','S3','Coach',FIX,'Class, no children: Today, Feedback','Nothing on finding the first student','FAIL','QA-DEF-13436: as the locked V6 shows it',['13436--today.png']),
('13437','S3','Coach',FIX,'Home tutor, two children','"Your coaching business at a glance", "Hours / year"','FAIL','QA-DEF-13437: as the locked V6 shows it',['13437--growth.png']),
('13446','S4','Coach',FIX,'Eight classes','Next class without its name','FAIL','QA-DEF-13446: as the locked V6 shows it',['13446--today.png']),
('13449','S4','Coach',FIX,'Both codes read with jsQR; control: the QR screen','"Scan QR code" on Your page is ready reads as nothing; the QR screen reads as the page address','FAIL','QA-DEF-13449',['13449--ready-drawing.png','control--qr.png']),
('13450','S4','Coach',FIX,'Library, Fonts and tone; Building','"teaches hindi", "Your spoken english classes"; "1 weekly session" is right','FAIL','QA-DEF-13450: half',['13450--fonts-hindi.png','13450--building-drawing.png']),
('13855','S4','New coach',FIX,'No class: Growth, Try this','0 / 0 / 0; "New for your next class"','FAIL','QA-DEF-13855',['13855--growth.png','13855--try.png']),
('14221','S4','Coach',FIX,'WhatsApp kit of six subjects',"Handwriting wears drawing's beret; chess, maths, storytelling the look of phonetics",'FAIL','QA-DEF-14221',['14221--wa-handwriting.png','14221--wa-chess.png']),
('13205','S3','Coach',FIX,'Menu at 390x844','No footer over a row','PASS','',['13205--menu.png']),
('13493','S4','Coach',FIX,'Group note "Kabir was great today"','Only the refusal stands there','PASS','',['13493--review.png']),
('13715','S4','Coach',FIX,'As 13493','Only the refusal; it still says "or skip it", which the screen does not offer','PASS','',['13493--review.png']),
('13495','S4','Coach and administrator',FIX,'Classes as both','Coach: "give feedback or message families"; administrator: no hint','PASS','',['13495--coach.png','13495--admin.png']),
('13756','S3','Parent',FIX,'Phone in New York; Schedule and attendance','"Class times are in India time"','PASS','The family is still saved as Asia/Kolkata',['13756--home.png','said-322b.txt']),
('13851','S4','Coach',FIX,'Server refuses: Add to my next class, Not for me','"That did not save. Please try again"','PASS','The other four messages were read, not tapped',['13851--add-idea.png']),
('13856','S4','Coach',FIX,'Offline, six marks, Done','"6 of 6 marked"','PASS','',['13856--after-done.png']),
('13547','S4','Owner',FIX+'; '+DB,'Untick the only class, Save role','"Choose 1 to 50 batches for a coach."','FAIL','QA-DEF-13547',['13547--saved.png','doors.txt']),
('13757','S4','Parent',FIX,'Schedule open from 23:40 to 00:10','The class that ended 23:55 stays, no new day is asked for','FAIL','QA-DEF-13757',['said-322b.txt']),
('13852','S4','Coach',FIX,'Support while nothing answers','"Loading…"','FAIL','QA-DEF-13852',['13852--support.png']),
('13853','S4','Coach',FIX,'Settings while the server refuses','Two rows without value or reason','FAIL','QA-DEF-13853',['13853--settings.png']),
('13854','S4','Parent',FIX,'Public page refused; enquiry offline and refused','The page says "Your work is safe"; the enquiry\'s message is right','FAIL','QA-DEF-13854: half',['13854--page.png','13854--sent-offline.png']),
('13509','S4','Parent',FIX,'Public page with the font 2.5 s late','"coachplus." for 2.6 s before the page','FAIL','QA-DEF-13509',['said-322b.txt']),
('13364','S4','Coach',FIX,'Headings as a screen reader gets them','Today: main landmark, "Today" at level 1, then level 2; the other screens one level 1 heading','PASS','First read wrongly by P321: the heading of Today is heard, not seen',['said-heading.txt']),
('13002','S3','Coach',FIX,'Scroll down, change screen, read the address','Scroll starts at the top; the address stays the same on all screens','FAIL','QA-DEF-13002: half',['said-322.txt']),
('13384','S3','Invited coach',DB,'queue_parent_feedback as the coach, then as the owner','Coach refused, owner goes','PASS','Holds while file 1910 is never applied',['doors.txt']),
('13621','S3','Coach',DB,'name_check six times, JIT on and off','0.07 s in both; the function carries jit=off','PASS','Hosted timing not measured',['names.txt']),
('13723','S3','Coach',DB,'Friday, Send, bed','Not asked','PASS','',['names.txt']),
('13540','S3','Coach',DB,'Joy, Rose, Will, May have left; four class messages','joy and roses go; "Will you bring crayons? May we start at 5?" is refused','FAIL','QA-DEF-13540: half',['doors.txt']),
('13709','S3','Invited coach',DB,'30 common names with "qz", 5 in a call','Three children of the other class named in six calls; stops after 30 calls in ten minutes','FAIL','QA-DEF-13709: slower, still possible',['names.txt']),
('13546','S4','Parent',DB,'Three classes named after children, page published','All three reach the page as "Class group" and count as one','FAIL','QA-DEF-13546',['doors.txt']),
('13748','S4','Administrator',DB,'Text of library_admin_check read','Looks at the key only','FAIL','QA-DEF-13748: read, not tried with two devices',['doors.txt']),
]
for i,s in (('13347','S3'),('13439','S3'),('13496','S4'),('13531','S4'),('13548','S4'),('13569','S4'),('13575','S3'),('13726','S3'),('13749','S4'),('13765','S3'),('13771','S3')): R.append((i,s,'Coach','Real local services','-','Not tried yet','NOT RUN','Needs real sign-in and REST: the registry refused the image (download quota)',[]))
for i,s in (('13729','S4'),('13777','S4'),('14473','S4'),('14906','S3'),('14911','S4'),('14968','S4'),('14986','S4')): R.append((i,s,'Coach','-','-','Not tried','NOT RUN','Vernacular faults are parked (founder, 26 Dec)',[]))
exec(open('testing/v6/p321/older.py').read()) if os.path.exists('testing/v6/p321/older.py') else None
if __name__=='__main__':
    os.makedirs(L+'/evidence',exist_ok=True); w=csv.writer(open(L+'/RESULTS.csv','w',newline=''),lineterminator='\n'); w.writerow('row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha'.split(',')); gone=[]
    for i,s,who,sur,steps,act,st,why,ev in R:
        rid=f'Q321A-{i}'; files=[]
        for e in ev:
            n=e if e.endswith('.txt') else f'{rid}--{e.split("--")[-1]}'; dst=f'{L}/evidence/{n}'; src=f'{SHOTS}/{e}'
            if not e.endswith('.txt') and SHOTS and os.path.exists(src): shutil.copy(src,dst)
            if os.path.exists(dst): files.append(dst)
            else: gone.append(dst)
        w.writerow([rid,f'08-BACKLOG section 3; QA-DEF-{i}',who,'Retest of old faults',sur,'The register\'s expected result: the fault does not happen',steps,act,st,why,'; '.join(files),s if st=='FAIL' else '',SHA])
    print(len(R),'rows',{x:sum(r[6]==x for r in R) for x in('PASS','FAIL','NOT RUN')},'missing evidence:',gone)
