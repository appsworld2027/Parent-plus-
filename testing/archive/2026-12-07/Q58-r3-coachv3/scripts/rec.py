#!/usr/bin/env python3
# usage: rec.py TEST_ID STATUS "status_reason" "actual_result" [extra evidence paths ;-separated] [issue_id]
import sys,json,glob,os
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tid,st,reason,actual=sys.argv[1:5]; extra=sys.argv[5] if len(sys.argv)>5 else ''; issue=sys.argv[6] if len(sys.argv)>6 else ''
ev=[p.replace(D+'/','testing/2026-12-07/Q58-r3-coachv3/') for p in sorted(glob.glob(f'{D}/screenshots/{tid}--*.png'))]
if extra: ev+= [e for e in extra.split(';') if e]
with open(D+'/logs/results.jsonl','a') as f: f.write(json.dumps(dict(test_id=tid,status=st,status_reason=reason,actual_result=actual,tester_evidence=';'.join(ev),issue_id=issue))+'\n')
print(tid,st,len(ev),'evidence')
