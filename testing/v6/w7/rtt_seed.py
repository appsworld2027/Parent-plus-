"""Lane RTT: names asked on the screens. One academy, two classes, owner, invited coach (Beginners only), administrator, two families. Local services only."""
import rtj_kit as K
from rtj_kit import *
D='/tmp/claude-0/s/088294314898/scratchpad/rtt/'
class W(V):
    def __init__(s,email,new=False): super().__init__(email.replace('rtj-','rtt-').replace('rtf-','rtt-'),new)
K.F.U=W; U=W
def seed(tag):
    O=coach('own'+tag,'Meera Rao'); b=batch(O,'Beginners'); a2=batch(O,'Advanced')
    k={n:kid(O,n,[b]) for n in ('கார்த்திக் Raja','கார்த்திகா Mani','Anu Shah','Karthik Iyer','Rohan Mehta')}
    for n in ('Karthika Nair','Zubin Vaz','Isha Pillai'): k[n]=kid(O,n,[a2])
    sql(f"update enrolments set starts_on=starts_on-10 where academy_id='{O.ac}'")
    now=cls(O,b,'-20 min'); sql(f"update class_sessions set ends_at=now()+interval '3 hours' where id='{now}'"); d1=cls(O,b,'1 day'); d2=cls(O,b,'2 days'); cls(O,b,'3 days'); cls(O,a2,'1 day'); cls(O,a2,'2 days')
    P=parent(O,[(k['Karthik Iyer'],'Karthik')],'pk'+tag); Q=parent(O,[(k['Karthika Nair'],'Karthika')],'pa'+tag); R=parent(O,[(k['Anu Shah'],'Anu')],'pn'+tag)
    def staff(n):
        u=W(f'rtt-{n}{tag}{S}@example.test',True); inv=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)); u.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')); return u
    c=staff('coa'); a=staff('adm'); sql(f"update academy_staff set role='admin' where user_id='{a.id}'")
    for x in (c,a): x.rpc('coach_onboarding_set',p_step='launchpad')
    json.dump({'owner':O.email,'ac':O.ac,'coach':c.email,'admin':a.email,'pk':P.email,'pa':Q.email,'pn':R.email,'kids':k,'b':b,'a':a2},open(D+tag+'.json','w'),ensure_ascii=False)
if __name__=="__main__":
  for t in sys.argv[1:]: seed(t); print(open(D+t+'.json').read())
