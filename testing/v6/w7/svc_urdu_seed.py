"""Lane SVC: two coaches for svc-c.probe.ts: an Urdu list whose coach wrote Hindi, a Hindi list whose coach wrote Urdu. Each has one class with one message sent."""
import svc_run
from rva_kit import *
R={}
for n,kids,hello in (('uh',('عائشہ','یوسف','زینب'),'कल सब रंग लेकर आना'),('hu',('आयशा','यूसुफ़','ज़ैनब'),'کل سب رنگ لے کر آنا')):
    O=coach(n,'Kavita Rao'); b=batch(O,'Beginners'); [kid(O,k,[b]) for k in kids]; sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'"); cls(O,b,'70 min'); must(say_class(O,b,hello)); R[n]=dict(mail=O.email,ac=O.ac)
json.dump(R,open('/tmp/w7/svc/urdu-seed.json','w')); print(R)
