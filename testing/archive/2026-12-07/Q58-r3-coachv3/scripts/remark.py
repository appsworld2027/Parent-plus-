#!/usr/bin/env python3
# usage: remark.py TEST_ID "screen" "category" "remark" "suggestion" Impact Effort "evidence"
import sys,json,os
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
k=['test_id','screen','remark_category','remark','suggestion','impact','effort','remark_evidence']
open(D+'/logs/remarks.jsonl','a').write(json.dumps(dict(zip(k,sys.argv[1:9])))+'\n')
