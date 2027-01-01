import sys; sys.path.insert(0,'REAL_VOICES_FOLDER/tools')
from again import *; import trial,real as R_
M=json.load(open(W+'sounds/made/list.json')); R_.SETS['made']=[dict(x,half=x['room'],language=x['told']) for x in M if x['kind']=='class']
def tot(r): d=drops(); r={i:c for i,c in r.items() if i not in d}; return tuple(sum(c[k] for c in r.values()) for k in('wrong','words','d','i'))
V=[None]+[dict(least=float(l),near=float(n)) for l,n in (a.split(',') for a in sys.argv[2:])]
for v in V:
    o=[]; use(**(v or {}))
    for s in sys.argv[1].split(','):
        if s in('hi','en','mixed'): r=trial.classes('shruti','a',s,lambda q,c:cut(q))
        else: a,_,h=s.partition(':'); r=real('shruti',a,h or 'a',lambda q,c:cut(q))
        t=tot(r); o.append(f"{s} {t[0]}/{t[1]} -{t[2]} +{t[3]} ({STAT['again'] if v else 0} again)")
    print(v or 'old',' | '.join(o),flush=True)
