"""Lane RTT: adds a child whose own name can be read as another's (ईशान beside ईशा, Rohana beside Rohan). Local only."""
import json,sys
from rtt_seed import *
for t in ('one','off'):
    v=json.load(open(D+t+'.json')); O=W(v['owner']); O.ac=v['ac']
    k={'ईशान Rao':kid(O,'ईशान Rao',[v['b']]),'ईशा Bose':kid(O,'ईशा Bose',[v['a']])}; sql(f"update enrolments set starts_on=starts_on-10 where student_id in ('{k['ईशान Rao']}','{k['ईशा Bose']}')"); v['kids'].update(k)
    P=parent(O,[(k['ईशान Rao'],'Ishan')],'pi'+t); v['pi']=P.email; json.dump(v,open(D+t+'.json','w'),ensure_ascii=False); print(t,v['pi'])
