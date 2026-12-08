#!/usr/bin/env python3
# usage: rec.py <test_id[,test_id2]> STATUS "reason" "actual" "evidence;paths" [issue]  -> updates results.json; "assemble" writes results.csv
import sys,json,csv,os,datetime
D=os.path.dirname(os.path.abspath(__file__))+'/..'; J=D+'/results.json'
ENV='parentplus-dev via Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8 (MM c29fc28f), Chrome headless '
lane=list(csv.DictReader(open(D+'/../R3-plan/lanes/Q63-continue2.csv')))
R=json.load(open(J)) if os.path.exists(J) else {}
if sys.argv[1]=='assemble':
    w=csv.writer(open(D+'/results.csv','w',newline='')); w.writerow('test_id,status,status_reason,actual_result,tester_evidence,issue_id,environment,commit_sha,date'.split(','))
    for x in lane:
        r=R.get(x['test_id'],{'status':'NOT RUN','reason':'round 3 budget: not reached by Q63','actual':'Not executed.','ev':'','issue':'','vp':'n/a'})
        w.writerow([x['test_id'],r['status'],r['reason'],r['actual'],r['ev'],r['issue'],ENV+r.get('vp','390x844'),'c29fc28f','2026-12-07'])
    from collections import Counter; print(Counter((R.get(x['test_id'],{}).get('status','NOT RUN')) for x in lane)); sys.exit()
ids,st,reason,actual,ev=sys.argv[1:6]; issue=sys.argv[6] if len(sys.argv)>6 else ''; vp=sys.argv[7] if len(sys.argv)>7 else '390x844'
for i in ids.split(','):
    assert any(x['test_id']==i for x in lane),i
    R[i]=dict(status=st,reason=reason,actual=actual,ev=ev,issue=issue,vp=vp)
json.dump(R,open(J,'w'),indent=1)
