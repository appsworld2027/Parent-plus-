#!/usr/bin/env python3
import csv,json,collections,datetime,os
D='testing/2026-12-07/Q53-r3-schedule/'
rows=list(csv.DictReader(open('testing/2026-12-07/R3-plan/lanes/Q53-schedule.csv')))
rec={}
if os.path.exists(D+'logs/results.jsonl'):
    for l in open(D+'logs/results.jsonl'):
        l=l.strip()
        if l: j=json.loads(l); rec[j['test_id']]=j
ENV='parentplus-dev via Vercel Preview dpl_9wmCyTye51F1PVqx1tZukrua6yo8 (MM c29fc28f), Chrome headless '
date=datetime.datetime.utcnow().strftime('%Y-%m-%d')
CARRY={'Usability':'needs a first-time participant to observe (hesitations, taps, time); not available to an AI tester',
       'Device':'needs a real Android/iPhone or physical screen reader; Chrome device emulation only is available'}
out=csv.writer(open(D+'results.csv','w',newline=''))
out.writerow(['test_id','status','status_reason','actual_result','tester_evidence','issue_id','environment','commit_sha','date'])
cnt=collections.Counter()
for r in rows:
    j=rec.get(r['test_id'])
    if j:
        ev=';'.join(e for e in j['tester_evidence'].split(';') if e and not e.startswith('S:'))
        st,reason,act,iss=j['status'],j['status_reason'],j['actual_result'],j['issue_id']
        vp='1280x800' if 'desktop' in (j.get('vp') or '') else '390x844'
    else:
        ev='';iss=''
        if r['kind']=='notrun-carry':
            st='NOT RUN'; k=[v for k,v in CARRY.items() if k in r['test_type'] or k in r['current_reason']]
            reason='Carry row: '+(k[0] if k else r['current_reason'][:160]); act='Not executed (carry row).'
        else:
            st='NOT RUN'; reason='round 3 budget: not reached by Q53'; act='Not executed in round 3 by Q53.'
        vp='390x844'
    cnt[st]+=1
    out.writerow([r['test_id'],st,reason,act,ev,iss,ENV+vp,'c29fc28f',date])
print(len(rows),dict(cnt))
