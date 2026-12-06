import csv,io,os,re,sys
sys.path.insert(0,'testing/2026-12-06/Q18-R2-S/scripts'); from statuses import R
SHA='df501d016bc8cc68154e77939e5735f4c1d037e6'; ENV='Vercel preview dpl_EWbeB35HCjg37HooM7o2tdiR3T8n + parentplus-dev; headless Chrome 390x844; Q45 (R2 lane RS)'
ids=[r['test_id'] for r in csv.DictReader(open('testing/2026-12-06/Q18-R2-S/../Q18-orchestrator/R2_LANE_ROWS.csv')) if r['r2_lane']=='RS']
# check evidence paths
miss=set()
for i,(st,a,ev,iss) in R.items():
  assert i in ids, i
  for pth in [x.strip() for x in ev.split(';') if x.strip()]:
    if not os.path.exists(pth): miss.add(pth)
print('missing evidence',miss)
raw=open('testing/test-pack/scenarios.csv',newline='').read()
rdr=list(csv.reader(io.StringIO(raw))); hdr=rdr[0]; ix={h:k for k,h in enumerate(hdr)}
lines=raw.splitlines(keepends=True)
# rebuild only our rows: re-serialize per record using csv positions
out=io.StringIO(); w=csv.writer(out,lineterminator='\r\n' if '\r\n' in raw[:5000] else '\n')
# find raw record spans
recs=[]; buf=''
for ln in lines:
  buf+=ln
  try:
    r=next(csv.reader(io.StringIO(buf)))
    if buf.count('"')%2==0: recs.append(buf); buf=''
  except StopIteration: pass
assert len(recs)==len(rdr), (len(recs),len(rdr))
res=[]; newtext=''
for rec,row in zip(recs,rdr):
  tid=row[0]
  if tid in ids:
    old=row[ix['actual_result']]
    if tid in R: st,a,ev,iss=R[tid]
    else:
      st='NOT RUN'; ev=''; iss=row[ix['issue_id']]
      why='load test; the brief forbids load tests on the shared preview' if tid=='coach-plus-trial-waitlist-X-035' else 'round 2 budget'
      a=f'NOT RUN: {why} (R2 lane RS, Q45). Round 1 note: {old}'
    row[ix['tester_status']]=st; row[ix['actual_result']]=a if st=='PASS' or a.startswith(st) else f'{st}: {a}' if not a.startswith(('NOT RUN','BLOCKED','FAIL')) else a
    row[ix['tester_evidence']]=ev; row[ix['commit_sha']]=SHA; row[ix['date']]='2026-12-06'; row[ix['environment']]=ENV
    if iss: row[ix['issue_id']]=iss
    s=io.StringIO(); csv.writer(s,lineterminator=rec[len(rec.rstrip('\r\n')):] or '\n').writerow(row); newtext+=s.getvalue(); res.append(row)
  else: newtext+=rec
open('testing/test-pack/scenarios.csv','w',newline='').write(newtext)
with open('testing/2026-12-06/Q18-R2-S/results.csv','w',newline='') as f:
  w=csv.writer(f); w.writerow(hdr); [w.writerow(r) for r in res]
from collections import Counter; print(Counter(r[ix['tester_status']] for r in res), len(res))
pr=Counter((r[ix['priority']],r[ix['tester_status']]) for r in res); print(pr)
