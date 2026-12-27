"""Lane SVC: owner; Mira Das (connected with sister Ria Das, one parent), Mira Sen (another parent), John unspelled; Hindi spellings saved. For svc-b.probe.ts."""
import svc_run
from rva_kit import *
O=coach('own','Kavita Rao'); b=batch(O,'Beginners'); A=kid(O,'Mira Das',[b]); R=kid(O,'Ria Das',[b]); B=kid(O,'Mira Sen',[b]); T=kid(O,'Tara Roy',[b]); Z=kid(O,'Tara Bose',[b])
sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'"); [cls(O,b,d) for d in ('70 min','1 day','2 days')]
P=parent(O,[(A,'Mira'),(R,'Ria')],'pd'); Q=parent(O,[(B,'Mira')],'ps')
must(say_class(O,b,'कल सब रंग लेकर आना'))
for k,n,w in ((A,'Mira Das','मीरा दास'),(R,'Ria Das','रिया दास'),(B,'Mira Sen','मीरा सेन'),(Z,'Tara Bose','तारा बोस')): must(spell(O,k,n,'devanagari',w))
must(spell(O,T,'Tara Roy','devanagari',None))
json.dump(dict(owner=O.email,ac=O.ac,pd=P.email,ps=Q.email,kids=dict(A=A,R=R,B=B,T=T,Z=Z),b=b),open('/tmp/w7/svc/main.json','w')); print(open('/tmp/w7/svc/main.json').read())
