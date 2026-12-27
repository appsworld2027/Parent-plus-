"""P321: writes the retest result into the defect's row of testing/QA_SESSION_STATE.md (last filled column) and adds the new defects. Safe to run again."""
import re
from rows import R, SHA
P='testing/QA_SESSION_STATE.md'; t=open(P).read(); n=0; miss=[]
for i,s,who,sur,steps,act,st,why,ev in R:
    if st=='NOT RUN' or i=='14999' or int(i)>=14999: continue
    pat=re.compile(r'^(\| QA-DEF-'+i+r' \|.*\| )((?:Open|Repaired in code|New)[^|\n]*)( \|(?: [^|\n]*\|)*)$',re.M); done=False
    def put(m):
        global n; n+=1
        old=re.sub(r'; retested on '+SHA+r' by P321:.*$','',m[2]).strip()
        if st=='PASS': new=f'Fixed, retested on {SHA} by P321' if not why else f'Fixed, retested on {SHA} by P321 ({why})'
        else: new=re.sub(r'(, retested on [0-9a-f]+: (?:partly|not) fixed.*| \(retest after fix\)|, not retested yet.*)$','',old)+f'; retested on {SHA} by P321: '+(re.sub(r'^QA-DEF-\d+:? ?','',why) or 'not fixed')
        return m[1]+new+m[3]
    t2,k=pat.subn(put,t)
    if not k: miss.append(i)
    t=t2
if '<!-- P321 -->' not in t:
    t=t.rstrip('\n')+'\n\n## Q321 V6.5 tester (session P321, 26 Dec 2026)\nRetest of the open faults of 08-BACKLOG.md section 3: `testing/results/2026-12-26/Q321a-v65-old-faults`. Numbers from 14999 are given out by P321.\n\n| Defect | Sev | Persona | Plan ref | Summary | Steps | Expected | Actual | Evidence | Commit | Suspected area | Status |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n<!-- P321 -->\n'
def add(d,row):
    global t
    if f'| {d} |' not in t: t=t.replace('<!-- P321 -->',f'| {d} | {row} |\n<!-- P321 -->')
add('QA-DEF-14999',"S3 | Coach | V6-R-38 | One saved idea comes back every day in Try this today | Save one idea; 14 days later open Try this today on six days in a row. Control: the same coach without a saved idea | Saved ideas count more, others still come | The saved idea on six of six days (106 of 119 by the picker); the control sees six different ideas | testing/results/2026-12-26/Q321a-v65-old-faults/evidence/said-saved.txt | a0fb0e28 | src/curriculum/pick.ts, choose(): a liked idea wins alone; nothing records that an idea was shown | Open")
try: exec(open('testing/v6/p321/new.py').read())
except FileNotFoundError: pass
open(P,'w').write(t); print(n,'rows changed; no open row of their own:',miss)
