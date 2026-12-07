#!/usr/bin/env python3
# usage: rec.py test_id STATUS "reason" "actual" "evidence;paths" [issue]
import sys,json
a=sys.argv[1:]; a+=['']*(6-len(a))
open('/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q54/testing/2026-12-07/Q54-r3-attendance/logs/res.jsonl','a').write(json.dumps(dict(test_id=a[0],status=a[1],status_reason=a[2],actual_result=a[3],tester_evidence=a[4],issue_id=a[5]))+'\n')
