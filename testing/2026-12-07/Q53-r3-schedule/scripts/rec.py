#!/usr/bin/env python3
# usage: rec.py ID STATUS "reason" "actual" "evidence;paths" [issue]   (last record per id wins) ; evidence paths are relative to repo root and may use shorthand S:<name> for screenshots/<name>
import sys,json,glob,os
a=sys.argv[1:]; ev=[]
for e in a[4].split(';'):
    e=e.strip()
    if not e: continue
    if e.startswith('S:'): 
        pre=e[2:]; g=sorted(glob.glob('testing/2026-12-07/Q53-r3-schedule/screenshots/'+pre+'*'))
        ev+= g if g else [e]
    else: ev.append(e)
rec=dict(test_id=a[0],status=a[1],status_reason=a[2],actual_result=a[3],tester_evidence=';'.join(ev),issue_id=a[5] if len(a)>5 else '')
open('testing/2026-12-07/Q53-r3-schedule/logs/results.jsonl','a').write(json.dumps(rec)+'\n')
