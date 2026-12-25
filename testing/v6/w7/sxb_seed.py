"""Lane SXB: for sxb-a.probe.ts. Owner and an invited coach of the class; Tara Roy (not answered) and Tara Bose (spelled); Kiran Patel (not answered) and Riya Patel (spelled); Mira Das and Mira Sen (both spelled); Adrian (spelled by the owner); Karen (nobody yet); Leon (written by the invited coach)."""
import sxb_run
from rva_kit import *
O=coach('own','Kavita Rao'); b=batch(O,'Beginners'); K={n:kid(O,n,[b]) for n in ('Tara Roy','Tara Bose','Kiran Patel','Riya Patel','Mira Das','Mira Sen','Adrian','Karen','Leon')}
sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'"); [cls(O,b,d) for d in ('70 min','1 day','2 days')]
P=parent(O,[(K['Tara Roy'],'Tara')],'pt'); C=staff(O,b,'inv'); must(say_class(O,b,'कल सब रंग लेकर आना')); must(say_class(C,b,'कल सब ब्रश लेकर आना'))
for n,w in (('Tara Bose','तारा बोस'),('Riya Patel','रिया पटेल'),('Mira Das','मीरा दास'),('Mira Sen','मीरा सेन'),('Adrian','एड्रियन')): must(spell(O,K[n],n,'devanagari',w))
must(spell(C,K['Leon'],'Leon','devanagari','लियोन'))
json.dump(dict(owner=O.email,coach=C.email,ac=O.ac,parent=P.email,kids=K,b=b),open('/tmp/w7/sxb/main.json','w')); print(open('/tmp/w7/sxb/main.json').read())
