"""Lane P7M: one academy of near names for p7m-near.probe.ts; the second of each pair is written in Hindi, the first has a connected family. python3 p7_near_seed.py <name>"""
import svc_run,sys
from rva_kit import *
n=sys.argv[1]; PAIRS=(('Aman Khan','Amaan Sheikh','अमान शेख'),('Sai Rao','Saee Patil','सई पाटील'),('Harry Dsouza','Hari Nair','हरि नायर'),('Kiran Patel','Riya Patel','रिया पटेल'),('Amit Shah','Ameet Rao','अमीत राव'),('Kay Thomas','Kai Fernandes','काई फ़र्नांडिस'),('Sumit Jain','Sumeet Gill','सुमीत गिल'))
O=coach('near'+n,'Kavita Rao'); b=batch(O,'Beginners'); k={}
for a,o,w in PAIRS: k[a]=kid(O,a,[b]); k[o]=kid(O,o,[b]); must(spell(O,k[o],o,'devanagari',w))
must(spell(O,k['Sumit Jain'],'Sumit Jain','devanagari','सुमित जैन')) # the one child with an own spelling
sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'"); cls(O,b,'70 min'); cls(O,b,'1 day'); p=parent(O,[(k[a],a.split()[0]) for a,_,_ in PAIRS],'np'+n); c=staff(O,b,'nc'+n)
json.dump(dict(owner=O.email,ac=O.ac,coach=c.email,pm=p.email,kids=k,b=b,a=b),open(f'/tmp/w7/sxa/near{n}.json','w'),ensure_ascii=False); print(O.email)
