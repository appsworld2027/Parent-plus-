import csv,json,os,shutil,glob,collections
B='/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q54/'; D=B+'testing/2026-12-07/Q54-r3-attendance/'
rows=list(csv.DictReader(open(B+'testing/2026-12-07/R3-plan/lanes/Q54-attendance.csv')))
res={}
for l in open(D+'logs/res.jsonl'):
    r=json.loads(l); res[r['test_id']]=r
ENV='parentplus-dev via Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8 (MM c29fc28f), Chrome headless 390x844 (other viewports as noted)'
out=[]; cnt=collections.Counter()
for x in rows:
    t=x['test_id']; r=res.get(t)
    if r is None:
        carry=x['kind']=='notrun-carry'
        if carry:
            why='carry row: needs a first-time participant, a physical phone or a real screen reader/device, which this headless run does not have' if x['test_type'] in('Usability','Device','Device/hosted') else 'carry row: not executable in headless Chrome'
        else: why='round 3 budget: not reached by Q54'
        r=dict(status='NOT_RUN',status_reason=why,actual_result='Not executed in this run.',tester_evidence='',issue_id='')
    st=r['status'].replace('_',' ')
    ev=r['tester_evidence']
    if st=='PASS' and x['needs_screenshot']=='yes':
        have=glob.glob(D+'screenshots/'+t+'--*.png')
        if not have:
            pngs=[e for e in ev.split(';') if e.endswith('.png') and os.path.exists(B+e)]
            if pngs: shutil.copy(B+pngs[0],D+'screenshots/'+t+'--90-evidence.png'); ev+=';testing/2026-12-07/Q54-r3-attendance/screenshots/'+t+'--90-evidence.png'
            else: st='NOT RUN'; r['status_reason']='no screenshot of the asserted outcome was captured'; 
    out.append(dict(test_id=t,status=st,status_reason=r['status_reason'],actual_result=r['actual_result'],tester_evidence=ev,issue_id=r['issue_id'],environment=ENV,commit_sha='c29fc28f',date='2026-12-07')); cnt[st]+=1
w=csv.DictWriter(open(D+'results.csv','w',newline=''),fieldnames=['test_id','status','status_reason','actual_result','tester_evidence','issue_id','environment','commit_sha','date']); w.writeheader(); w.writerows(out)
print(len(out),dict(cnt))
