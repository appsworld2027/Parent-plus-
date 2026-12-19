#!/usr/bin/env python3
# usage: rec.py STATUS "reason" "actual" "evidence;paths" "issue" id [id ...]   (appends to logs/res.jsonl; last write wins)
import sys,json,os
D=os.path.dirname(os.path.abspath(__file__))+'/../logs/res.jsonl'
st,reason,actual,ev,issue,*ids=sys.argv[1:]
with open(D,'a') as f:
    for i in ids: f.write(json.dumps(dict(id=i,status=st,reason=reason,actual=actual,ev=ev,issue=issue))+'\n')
