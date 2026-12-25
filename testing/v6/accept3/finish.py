"""P303: verdict of each rule, stage and kind, DEFECT_DRAFTS.csv, RUN_LOG.md and the section of testing/QA_SESSION_STATE.md, all from the rows. A rule fails with an open S1 to S3; an S4 alone does not fail it."""
import csv, glob, re
L='testing/results/2026-12-24/Q303-v6-accept-3/'; B='ee1d6e378'
every=list(csv.DictReader(open(L+'RESULTS.csv',encoding='utf-8'))); rows=[r for r in every if '-RT' not in r['row_id'] and '-2-' not in r['row_id'] and '-3-' not in r['row_id'] and '-4-' not in r['row_id'] and '-5-' not in r['row_id']]; second=[r for r in every if '-2-' in r['row_id']]; fifth=[r for r in every if '-5-' in r['row_id']]; fourth=[r for r in every if '-4-' in r['row_id']]; third=[r for r in every if '-3-' in r['row_id'] or r['row_id'] in ('Q303-RT14464','Q303-RT14465')]; again=[r for r in every if '-RT' in r['row_id'] and r not in third]; LATER=('QA-DEF-14464','QA-DEF-14465','QA-DEF-14466','QA-DEF-14467','QA-DEF-14468','QA-DEF-14469','QA-DEF-14470','QA-DEF-14471','QA-DEF-14472','QA-DEF-14473'); FIXED={'QA-DEF-14402':'81bfb5cd','QA-DEF-14404':'81bfb5cd','QA-DEF-14440':'ae3dd63f','QA-DEF-14401':'d02e3610','QA-DEF-14466':'73397867','QA-DEF-14467':'73397867','QA-DEF-14465':'d7da6230',**{f'QA-DEF-{n}':'3b8e719f' for n in (14405,14441,14464,14468,14469,14470)},'QA-DEF-14471':'44d1236a','QA-DEF-14472':'44d1236a',**{f'QA-DEF-{n}':'0cef22728' for n in (14400,14403,14420,14421,14422,14423,14424,14442,14460,14461,14462,14463)}}; SEEN={'QA-DEF-14464':'81bfb5cd','QA-DEF-14465':'81bfb5cd','QA-DEF-14466':'d02e3610','QA-DEF-14467':'d02e3610','QA-DEF-14468':'d7da6230','QA-DEF-14469':'d7da6230','QA-DEF-14470':'d7da6230','QA-DEF-14471':'3b8e719f','QA-DEF-14472':'3b8e719f','QA-DEF-14473':'44d1236a'}; D=sorted((d for f in glob.glob(L+'parts/?-defects.csv') for d in csv.DictReader(open(f,encoding='utf-8'))),key=lambda d:d['defect_id'])
rule={r['id']:r['item'] for r in csv.DictReader(open('docs/product/coach-v6/TRACE.csv',encoding='utf-8'))}
def verdict(i):
    mine=[r for r in rows if i in r['plan_ref']]; bad=[r for r in mine if r['status']=='FAIL' and r['severity_guess'] in ('S1','S2','S3')]
    ids=sorted(set(re.findall(r'QA-DEF-\d+',' '.join(r['reason_if_not_pass'] for r in mine)))); nr=[r['row_id'] for r in mine if r['status']=='NOT RUN']
    return ('FAIL' if bad else 'PASS'), ids, nr
def table(kind,n): return [(f'{kind}-{i:02d}',*verdict(f'{kind}-{i:02d}')) for i in range(1,n+1)]
R,S,P=table('V6-R',49),table('V6-STG',12),table('V6-PER',13); c=lambda t:(sum(v[1]=='PASS' for v in t),sum(v[1]=='FAIL' for v in t))
line=lambda v:f"| {v[0]} | {rule.get(v[0],'')} | {v[1]} | {', '.join(v[2])}{'; NOT RUN in part: '+', '.join(v[3]) if v[3] else ''} |"
n={s:sum(r['status']==s for r in rows) for s in ('PASS','FAIL','NOT RUN')}
log=f"""# Q303: final acceptance of the V6 rules (session P303, 24 Dec 2026)

**Build:** `v6/integration` @ `{B}`. **Expected results:** `EXPECTED.md`, commit f1888e78, before the first run. **Checks:** `testing/v6/accept3/`, all new. **Data:** fictional, local Postgres, sign-in and REST; nothing hosted.
**Rows:** {len(rows)}: {n['PASS']} PASS, {n['FAIL']} FAIL, {n['NOT RUN']} NOT RUN. **Rules:** {c(R)[0]} PASS, {c(R)[1]} FAIL. **Stages:** {c(S)[0]} PASS, {c(S)[1]} FAIL. **Kinds of coach:** {c(P)[0]} PASS, {c(P)[1]} FAIL. **New defects:** {len(D)-len(LATER)}: {', '.join(f"{sum(d['severity']==s and d['defect_id'] not in LATER for d in D)} {s}" for s in ('S1','S2','S3','S4'))}.
A rule fails with an open defect of S1 to S3. V6-R-26 is open on purpose (QA-DEF-13739).

## Rules
| ID | Rule | Verdict | Defects |
|---|---|---|---|
{chr(10).join(map(line,R))}

## Stages of Today
| ID | Stage | Verdict | Defects |
|---|---|---|---|
{chr(10).join(map(line,S))}

## Kinds of coach
| ID | Kind | Verdict | Defects |
|---|---|---|---|
{chr(10).join(map(line,P))}

## Setup paths
| Row | Verdict | Reason |
|---|---|---|
{chr(10).join(f"| {r['row_id']} | {r['status']} | {r['reason_if_not_pass']} |" for r in rows if '-SET' in r['row_id'])}

## Retests: setup on `v6/batch-dec24i` @ `81bfb5cd`, names and Menu on `v6/w7-proof` @ `ae3dd63f` , `d02e3610` and `73397867`
The verdicts above stay those of `ee1d6e378`.
| Row | Result | Seen |
|---|---|---|
{chr(10).join(f"| {r['row_id']} | {r['status']} | {r['actual']} {r['reason_if_not_pass']} |" for r in again)}

## Second round on `v6/batch-dec24j` @ `0cef22728`, at P125's request
Expected results: `EXPECTED-2.md`, written before the run. The seven rules, two stages and the kind that failed on `ee1d6e378` **all PASS now**: V6-R-07, 15, 33, 36, 37, 44, 48; V6-STG-10, V6-STG-12; V6-PER-06. V6-R-26 was not part of this round.
Database: the branch's own recipe, all SQL files up to `202612252800`, without `202612251400` and `1700`, which are never applied. JIT off.
| Row | Result | Seen |
|---|---|---|
{chr(10).join(f"| {r['row_id']} | {r['status']} | {r['actual']} {r['reason_if_not_pass']} |" for r in second)}

## The spoken week on `v6/batch-dec24k` @ `d7da6230`, at P125's request
Expected results: `EXPECTED-3.md`, written before the run; two more lists of sentences were added after it and are marked in `g-week.check.ts`. 78 sentences: 62 right, 7 said not to be read, 9 wrong without a word, one of them only because my own expectation was not clear ("on Sunday at 10 am" after "every day"). The build before (`0cef22728`): 17, 23, 38.
| Row | Result | Seen |
|---|---|---|
{chr(10).join(f"| {r['row_id']} | {r['status']} | {r['actual']} {r['reason_if_not_pass']} |" for r in third)}

## The last defects on `v6/batch-dec25a` @ `3b8e719f`, at P125's request
Expected results: `EXPECTED-4.md`, written before the run. The 78 sentences of the last retest: 77 right; the other is the expectation that was not clear. 56 new sentences: 45 right, 4 said not to be read, 7 wrong without a word (14471, 14472).
| Row | Result | Seen |
|---|---|---|
{chr(10).join(f"| {r['row_id']} | {r['status']} | {r['actual']} {r['reason_if_not_pass']} |" for r in fourth)}

## 14471 and 14472 on `v6/w8-week` @ `44d1236a`, at P125's request
Expected results: `EXPECTED-5.md`, written before the run. 42 new sentences: 25 right, 14 asked about, 3 wrong without a word (14473); on `3b8e719f`: 14, 4, 24.
| Row | Result | Seen |
|---|---|---|
{chr(10).join(f"| {r['row_id']} | {r['status']} | {r['actual']} {r['reason_if_not_pass']} |" for r in fifth)}

Still open from this session: 14473 (S4). V6-R-26 was not tested again.

## For P125 to rule on (first round; all answered on 24 Dec)
- **14400:** `202612232160` leaves experience and qualifications in the guest's answer on purpose; 06-CONTENT-LIBRARY section 1 says such text is no longer shown, and no V6 screen lets the coach read or remove it. No ruling in 05-DECISIONS.
- **14424:** the kind "home tutor" can be chosen in Settings, but nothing a V6 coach says leads to it.
- **14440:** seen only while the server refuses. Rated S3 because the label is untrue; as an S4, V6-R-33 would pass.
- **14442:** holds for a database without a release. Whether the hosted project has one was not looked at.

## Limits
- The local database had every SQL file but `202612050041` and `202612231910`, so also `202612251400`, which is **not applied** on `parentplus-dev`. Questions about spellings of names can differ there.
- JIT was on until about 18:25 UTC and off after that, as on `parentplus-dev`. The stopped REST runs were repeated; one first screen run of V6-R-24 may have been measured with it on, and passed.
- NOT RUN: the real voice, photo and transcription services (not in the local stack; answers made up where a row says so); V6-SCR-11 Verify your number (switched off); `/admin/courses.html` and the admin "Forgot password"; a real phone; a real https address for shared files.
- Pictures were compared with the prototype by eye, not measured by machine.
- The admin page has the hosted address in its script. Its 23 requests were sent to the local services; the log shows none left the machine.
- The images of the sign-in and REST services came from Docker Hub, same names and versions as the recipe, because the recipe's registry refused more downloads.

## Own slips, repaired before judging
- Two controls in `d-library` could not fail; my first count of "one line" took the shipped alternatives for faults; the history rows of `d-course` used a wrong word for "put aside"; `d-owner10` first looked for the bell under a wrong name.
- Two runs without `A3_OUT` wrote into stray folders in the checkout; removed.
- For a few minutes a fourth browser ran beside the three allowed; it was stopped and its doors were walked later.
"""
open(L+'RUN_LOG.md','w',encoding='utf-8').write(log)
H='defect_id,severity,priority,summary,preconditions,exact_steps,expected,actual,evidence,commit,role,viewport,console_and_network_excerpt,suspected_area,proposed_fix,regression_test_to_add'.split(',')
with open(L+'DEFECT_DRAFTS.csv','w',newline='',encoding='utf-8') as f:
    w=csv.DictWriter(f,H); w.writeheader()
    for d in D: w.writerow({'defect_id':d['defect_id'],'severity':d['severity'],'priority':{'S1':'P0','S2':'P1','S3':'P2','S4':'P3'}[d['severity']],'summary':d['title'],'preconditions':'','exact_steps':d['steps'],'expected':d['expected'],'actual':d['seen'],'evidence':d['evidence'],'commit':SEEN.get(d['defect_id'],B),'role':'Parent' if d['defect_id']=='QA-DEF-14400' else 'Coach','viewport':'390x812','suspected_area':d['suspected_file']})
Q='testing/QA_SESSION_STATE.md'; s=open(Q,encoding='utf-8').read(); s=re.sub(r'\n*<!-- Q303 start -->.*?<!-- Q303 end -->\n?','\n',s,flags=re.S).rstrip('\n'); e=lambda x:x.replace('|','/').replace('\n',' ')
s+=f"""

<!-- Q303 start -->
## Q303: final acceptance of the 49 V6 rules, 12 stages, 13 kinds of coach (session P303, 24 Dec 2026)

**Target:** `v6/integration` @ `{B}`, local services. **Result:** rules {c(R)[0]} PASS, {c(R)[1]} FAIL ({', '.join(v[0] for v in R if v[1]=='FAIL')}); stages {c(S)[0]} PASS, {c(S)[1]} FAIL; kinds {c(P)[0]} PASS, {c(P)[1]} FAIL. {len(rows)} rows. Retests: 14402 and 14404 fixed on `81bfb5cd`, 14440 on `ae3dd63f`, 14401 on `d02e3610`, 14466 and 14467 on `73397867`; second round on `0cef22728`: the seven rules, two stages and one kind that failed all PASS, V6-R-26 not asked; the spoken week on `d7da6230`: 14465 fixed, 14464 fixed but for three words, 14468 to 14470 new; on `3b8e719f`: 14405, 14441, 14464, 14468, 14469, 14470 fixed, 14471 and 14472 (S4) new, both fixed on `44d1236a`, 14473 (S4) new. **Evidence and verdicts:** `testing/results/2026-12-24/Q303-v6-accept-3/RUN_LOG.md`.

| ID | Sev | App | Area | Summary | Steps | Expected | Actual | Screenshot | Seen on | Suspected file | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|
"""+'\n'.join(f"| {d['defect_id']} | {d['severity']} | {'Parent' if d['defect_id']=='QA-DEF-14400' else 'Coach'} | {e(d['rule'])} | {e(d['title'])} | {e(d['steps'])} | {e(d['expected'])} | {e(d['seen'])} | {e(d['evidence'])} | {SEEN.get(d['defect_id'],B)} | {e(d['suspected_file'])} | {('Fixed, retested on '+FIXED[d['defect_id']]) if d['defect_id'] in FIXED else 'Open'} |" for d in D)+'\n<!-- Q303 end -->\n'
open(Q,'w',encoding='utf-8').write(s)
print(c(R),c(S),c(P),n,len(D)); print([v[0] for v in R+S+P if v[1]=='FAIL'])
