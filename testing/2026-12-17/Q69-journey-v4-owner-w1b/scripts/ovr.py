import csv,sys,json
# usage: ovr.py ROWID STATUS "actual-append" "reason" [sev]
rid,st,act,reason=sys.argv[1:5];sev=sys.argv[5] if len(sys.argv)>5 else None
rows=list(csv.reader(open('RESULTS.csv')));h=rows[0];i={k:n for n,k in enumerate(h)}
for r in rows[1:]:
    if r[0]==rid:
        r[i['status']]=st
        if act: r[i['actual']]=(r[i['actual']][:350]+' || QA NOTE: '+act)
        r[i['reason_if_not_pass']]=reason
        if sev is not None: r[i['severity_guess']]=sev
csv.writer(open('RESULTS.csv','w',newline='')).writerows(rows)
