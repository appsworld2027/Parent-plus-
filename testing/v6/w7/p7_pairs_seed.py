"""Lane P7H: three academies for p7h-pairs.probe.ts whose names the server alone lets through: Urdu list and Hindi message, Hindi list and Urdu message, Malayalam list and Tamil message. An invited coach, one connected family."""
import svc_run,sys
from rva_kit import *
R={}
for n,kids,fam,hello in (('uh',('عائشہ','یوسف','زینب'),'ثنا','कल सब रंग लेकर आना'),('hu',('आयशा','यूसुफ़','ज़ैनब'),'सना','کل سب رنگ لے کر آنا'),('mt',('ആദി','ദേവിക'),'രവി','நாளை அனைவரும் வண்ணம் கொண்டு வாருங்கள்')):
    O=coach('q'+n,'Kavita Rao'); b=batch(O,'Beginners'); k={x:kid(O,x,[b]) for x in kids+(fam,)}; sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'"); [cls(O,b,d) for d in ('70 min','1 day','2 days')]
    p=parent(O,[(k[fam],'Fam')],'p'+n); c=staff(O,b,'c'+n); must(say_class(O,b,hello)); sql(f"update batch_announcements set created_at=created_at-interval '2 days' where academy_id='{O.ac}'"); R[n]=dict(owner=O.email,ac=O.ac,coach=c.email,pm=p.email,kids=k,b=b,a=b,fam=fam)
json.dump(R,open('/tmp/w7/svc/pairs-seed.json','w'),ensure_ascii=False); print({k:v['owner'] for k,v in R.items()})
