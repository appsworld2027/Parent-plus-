"""Lane RUD (tenth batch before its merge): owner, second in charge, invited coach, three families, two classes in the coming days. Local services only."""
import rtj_kit as K
from rtj_kit import *
D='/tmp/claude-0/s/088294314898/scratchpad/rud/'
class W(V):
    def __init__(s,email,new=False): super().__init__(re.sub(r'^rt[jf]-','rud-',email),new)
K.F.U=W; U=W
def staff(O,b,n,admin=False):
    u=W(f'rud-{n}{S}@example.test',True); inv=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)); u.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')); u.rpc('coach_onboarding_set',p_step='launchpad')
    if admin: sql(f"update academy_staff set role='admin' where user_id='{u.id}'")
    return u
def seed(tag):
    O=coach('own'+tag,'Meera Rao'); b=batch(O,'Beginners'); a2=batch(O,'Advanced')
    k={n:kid(O,n,[b]) for n in ('Asha Kulkarni','Rohan Mehta','Mira Shah','Om Patel')}
    for n in ('Kabir Khan','Zubin Vaz'): k[n]=kid(O,n,[a2])
    sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'")
    past=cls(O,b,'-90 min'); soon=cls(O,b,'35 min')
    for d in ('1 day','2 days','3 days','4 days','5 days'): cls(O,b,d)
    cls(O,a2,'2 days 1 hour')
    P=parent(O,[(k['Rohan Mehta'],'Rohan'),(k['Kabir Khan'],'Kabir')],'pr'+tag); Q=parent(O,[(k['Mira Shah'],'Mira')],'pm'+tag)
    c=staff(O,b,'coa'+tag); a=staff(O,b,'adm'+tag,True)
    json.dump({'owner':O.email,'ac':O.ac,'coach':c.email,'admin':a.email,'pr':P.email,'pm':Q.email,'po':'','kids':k,'b':b,'a':a2,'past':past,'soon':soon},open(D+tag+'.json','w'),ensure_ascii=False)
if __name__=="__main__":
  for t in sys.argv[1:]: seed(t); print(open(D+t+'.json').read())
