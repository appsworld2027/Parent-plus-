"""P324: writes RESULTS.csv of the retest lane, and the result into each defect's row of testing/QA_SESSION_STATE.md; adds new defects. Safe to run again. From the repository root."""
import csv, os, re
L='testing/results/2026-12-26/Q324a-v65-repairs'; E=L+'/evidence/'; SHA='735ae034'
EXP={m[1].strip():m[2].strip() for m in re.finditer(r'^\| ([\d, ]+) \| (.*) \|$',open(L+'/EXPECTED.md').read(),re.M)}
exp=lambda i: next(v for k,v in EXP.items() if i in k)
REAL='Real local services, V6, 390 wide'; FIX='Built app 390x812, answers from fixtures'; RULE='The fixed rules, run on the sentences'
R=[
('14985','Coach',RULE,'Five sentences with days by commas, "at the" and "in the" a place','All five whole, the place kept','PASS','',['rules.txt','read-rate.txt']),
('14990','Coach',REAL,'A week the server refuses, "I\'ll add this later", app opened again; also with a class whose weeks run out; control: not put aside','Today opens; the older class is renewed to 8 weeks; but Classes says nothing of the waiting week. It stands only under Today, Add a Batch, Manual, "Added so far"','FAIL','QA-DEF-14990: half. WaitingWeek ("Not finished yet") is written but no screen shows it',['Q324A-14990r--classes.png','Q324A-14990r--manual.png','said-week.txt']),
('14991','Coach',REAL,'Add a class on Wed, refused after two weeks, left; opened again, Confirm my week','"That class couldn\'t be saved"; the next opening shows it as Not finished yet; Confirm gives 8 weeks, none twice, and a record','PASS','',['Q324A-14991--opened-again.png','said-week.txt']),
('14992','Coach',REAL,'Holidays on every date; control: one date free','"No class was made for Clay: every date in the next 8 weeks is a holiday."; nothing in the schedule or the record. Control: one class','PASS','',['Q324A-14992--built.png','said-week.txt']),
('14993','Coach',RULE,'Four sentences with two days and two hours','No class is named after a place. With a comma between ("Karate Tuesday 6 pm, Saturday 8 am at Lake View Hall") the second is "My class", marked as guessed','PASS','',['rules.txt']),
('14994','Coach',REAL,'Beginners twice on Monday and Seniors, by Text','3 classes to check, Created 3 classes and 3 weekly sessions, the record holds 3','PASS','',['Q324A-14994--check.png','Q324A-14994--built.png','said-week.txt']),
('14995','Coach',REAL,'Clay broken off, made three hours old, finished beside Paint','Both classes have 8 weeks and a record each','PASS','',['Q324A-14995--done.png','said-week.txt']),
('14996','Coach',REAL,'The first write arrives, its answer is lost, the rest refused; then finished, and in a second run removed','The class that arrived reads Not finished yet and has no Remove; finished it has 8 weeks and a record. Never one lone date','PASS','',['Q324A-14996-finish--your-week.png','said-week.txt']),
('14997','Coach','Real local services, the browser\'s pretend microphone; the reading answered by the test','The recorder reports an error by itself, with and without a "stop" after it','The sound so far is sent once (17 KB) and read: Clay, Mon 4 PM','PASS','',['Q324A-14997--early.png','said-voice.txt']),
('14998','Coach',RULE,'Four corrections with "sorry" and "I mean", City Club said twice; five controls','All right; City Club Juniors and Art in the Park stay names','PASS','',['rules.txt']),
('13531','Owner',REAL,'Connect a parent, server refuses','"We could not confirm this. Please try again in a moment."','PASS','',['Q324A-13531--refused.png','said-connect-visitor.txt']),
('13804','Parent',FIX+'; file read with PDFium, Poppler and pdfminer','Brochure of a coach with a Hindi, a Tamil and a Polish name; control: plain letters','Every word found by all three, none twice as often; the page looks as before','PASS','',['Q324A-13804--file.png','readers.txt']),
('13854','Parent',FIX,'Public page refused; enquiry refused, answer offline, phone offline','"We couldn\'t load this. Please try again in a moment."; "Your words are still here. Check your connection and try again."','PASS','',['Q324A-13854--page.png','said-connect-visitor.txt','said-paper.txt']),
('15001','Coach',REAL,'A first week refused, put aside or removed; app opened again','Today: "Your classes are ready" and no "Tell us when you teach", with no class in the schedule','FAIL','QA-DEF-15001',['Q324A-14990--opened-again.png','Q324A-group--today.png','said-week.txt']),
]
SEV={'14985':'S3','14990':'S3','15001':'S3'}
with open(L+'/RESULTS.csv','w',newline='') as f:
    w=csv.writer(f,lineterminator='\n'); w.writerow('row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha'.split(','))
    for i,who,sur,steps,act,st,why,ev in R:
        for e in ev: assert os.path.exists(E+e),e
        x='Not foreseen; what the screen says must be true (V6-R-14 leaves the week for later, it does not make it)' if i=='15001' else exp(i)
        w.writerow([f'Q324A-{i}',f'08-BACKLOG section 3; QA-DEF-{i}',who,'Retest of repairs',sur,x,steps,act,st,why,'; '.join(E+e for e in ev),SEV.get(i,'') if st=='FAIL' else '',SHA])
P='testing/QA_SESSION_STATE.md'; t=open(P).read(); n=0
for i,who,sur,steps,act,st,why,ev in R:
    if i=='15001': continue
    def put(m):
        s=f'Fixed, retested on {SHA} by P324' if st=='PASS' else re.sub(r'; retested on '+SHA+r'.*$','',m[2]).strip()+f'; retested on {SHA} by P324: half (Today opens, classes renewed; no screen shows the waiting week)'
        return m[1]+s+m[3]
    t,k=re.subn(r'^(\| QA-DEF-'+i+r' \|.*\| )([^|\n]+)( \|)$',put,t,flags=re.M); n+=k
    if k!=1: print('look at',i,k)
if '<!-- P324 -->' not in t: t=t.rstrip('\n')+'\n\n## Q324 V6.5 tester (session P324, 26 Dec 2026)\nRetest of the repairs of P319 and P320: `testing/results/2026-12-26/Q324a-v65-repairs`. Numbers from 15001 are given out by P324.\n\n| Defect | Sev | Persona | Plan ref | Summary | Steps | Expected | Actual | Evidence | Commit | Suspected area | Status |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n<!-- P324 -->\n'
def add(d,row):
    global t
    if f'| {d} |' not in t: t=t.replace('<!-- P324 -->',f'| {d} | {row} |\n<!-- P324 -->')
add('QA-DEF-15001',f"S3 | Coach | V6-SCR-09 | Today says \"Your classes are ready\" when no class was saved | New coach, first week by hand, the server refuses each class. I'll add this later (or Back and Remove), open the app again | The week is still asked for: \"Tell us when you teach\" | \"Your classes are ready\", no question for the week; the schedule is empty. The control with holidays on every date is right (\"Let's set up your week\") | {E}Q324A-14990--opened-again.png | {SHA} | An empty group stays from the refused save (batches has a row, class_sessions none) and Today counts the group | Open")
open(P,'w').write(t); print(len(R),'rows;',n,'defect rows changed')
