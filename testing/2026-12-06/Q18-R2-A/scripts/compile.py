# Updates only lane RA rows in testing/test-pack/scenarios.csv (other lines byte-identical) and writes results.csv.
import csv, io, sys, runpy
base='testing/2026-12-06/Q18-R2-A/'
D=runpy.run_path(base+'scripts/decisions.py')['D']
ids=[x['test_id'] for x in csv.DictReader(open('testing/2026-12-06/Q18-orchestrator/R2_LANE_ROWS.csv')) if x['r2_lane']=='RA']
idset=set(ids)
rem={}
for r in csv.DictReader(open(base+'REMARKS.csv')):
    if r['remark']!='no issue found' and r['test_id'] not in rem: rem[r['test_id']]=r
ENV='Preview dpl_EWbeB35HCjg37HooM7o2tdiR3T8n (df501d01) + parentplus-dev, real auth, headless Chrome 390x844 (1280x800 where noted); browserless/local e2e at the same code'
SHA='df501d016bc8cc68154e77939e5735f4c1d037e6'
path='testing/test-pack/scenarios.csv'
raw=open(path,newline='',encoding='utf-8').read()
lines=raw.splitlines(keepends=True)
# parse records preserving original text for untouched rows
reader=csv.reader(io.StringIO(raw)); header=next(reader)
# map record -> original raw text by re-reading with line tracking
out=[]; buf=io.StringIO(raw); r2=csv.reader(buf)
hdr_line=buf.readline() if False else None
# simpler: iterate records with positions
import re
recs=[]; pos=0; text=raw
rd=csv.reader(io.StringIO(text))
# compute raw chunks by incremental parsing
chunks=[]; acc=''
for ln in lines:
    acc+=ln
    try:
        rows=list(csv.reader(io.StringIO(acc)))
    except csv.Error:
        continue
    if len(rows)==1 and (acc.count('"')%2==0):
        chunks.append(acc); acc=''
assert acc=='', 'unparsed tail'
hdr=next(csv.reader(io.StringIO(chunks[0])))
col={h:i for i,h in enumerate(hdr)}
res=[]; changed=0
newchunks=[chunks[0]]
for ch in chunks[1:]:
    row=next(csv.reader(io.StringIO(ch)))
    tid=row[0]
    if tid in idset:
        st,act,ev,iss=D.get(tid,('NOT RUN','Round 2 budget: not reached in the Q38 lane run (P0 and named hosted journeys done first).','',''))
        row[col['tester_status']]=st; row[col['actual_result']]=act; row[col['tester_evidence']]=ev; row[col['issue_id']]=iss
        row[col['environment']]=ENV; row[col['commit_sha']]=SHA; row[col['date']]='2026-12-06'
        if tid in rem:
            m=rem[tid]
            for k in ['remark_category','remark','suggestion','impact','effort','remark_evidence','remark_by']: row[col[k]]=m[k]
        s=io.StringIO(); csv.writer(s,lineterminator=ch[len(ch.rstrip('\r\n')):] or '\n').writerow(row); newchunks.append(s.getvalue()); changed+=1
        res.append(row+['RA'])
    else:
        newchunks.append(ch)
open(path,'w',newline='',encoding='utf-8').write(''.join(newchunks))
with open(base+'results.csv','w',newline='') as fh:
    w=csv.writer(fh); w.writerow(hdr+['lane']); w.writerows(res)
from collections import Counter
print(changed, Counter(r[col['tester_status']] for r in res))
missing=[k for k in D if k not in idset]; print('decisions not in lane:',missing)
