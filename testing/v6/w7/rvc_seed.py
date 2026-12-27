"""Lane RVC (eleventh batch): an owner with three classes (some, none, all families connected), an invited coach and an admin. Local services only. python3 rvc_seed.py <name>..."""
from rud_seed import *
class X(W):
    def __init__(s,email,new=False): super().__init__(re.sub(r'^(rt[jf]|rud)-','rvc-',email),new)
import rud_seed; K.F.U=X; rud_seed.W=X
Q='/tmp/w7/rvc/'
def at(o,b,d,h): return sql(f"insert into class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values(gen_random_uuid(),'{o.ac}','{b}',((now() at time zone 'Asia/Kolkata')::date+{d}+time '{h}') at time zone 'Asia/Kolkata',((now() at time zone 'Asia/Kolkata')::date+{d}+time '{h}'+interval '1 hour') at time zone 'Asia/Kolkata','scheduled') returning id")[0][0]
def make(tag):
    O=coach('own'+tag,'Meera Rao'); some=batch(O,'Beginners'); none=batch(O,'Advanced'); all_=batch(O,'Juniors'); k={}
    for b,ns in ((some,('Asha Kulkarni','Rohan Mehta','Mira Shah')),(none,('Zubin Vaz','Om Patel')),(all_,('Kabir Khan','Tara Bose'))):
        for n in ns: k[n]=kid(O,n,[b])
    sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'"); ids={}
    for d in range(1,7):
        for b,n,h in ((some,'some','10:00'),(none,'none','12:00'),(all_,'all','14:00')): ids[f'{n}{d}']=at(O,b,d,h)
    ids['soon']=cls(O,some,'25 min')
    P=parent(O,[(k['Rohan Mehta'],'Rohan'),(k['Kabir Khan'],'Kabir')],'pr'+tag); R=parent(O,[(k['Tara Bose'],'Tara')],'pt'+tag)
    c=staff(O,some,'coa'+tag); a=staff(O,some,'adm'+tag,True)
    json.dump({'owner':O.email,'ac':O.ac,'coach':c.email,'admin':a.email,'pr':P.email,'pt':R.email,'kids':k,'some':some,'none':none,'all':all_,'ids':ids},open(Q+tag+'.json','w'))
if __name__=="__main__":
    for t in sys.argv[1:]: make(t); print(t,open(Q+t+'.json').read()[:300])
