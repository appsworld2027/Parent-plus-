"""Lane RUA: 13563 at the server. EXPECTED (before the run): old functions refused for everybody signed in; a new answer over an unseen other one is refused P0409 and changes nothing; admin, coach of another class, another owner, a parent and a guest are refused; settle functions reach only somebody else's begun, older plan and never show the coach's own words."""
import rtj_kit as K
from rtj_kit import *
from concurrent.futures import ThreadPoolExecutor
D='/tmp/claude-0/s/088294314898/scratchpad/rua/'; OUT.clear()
class W(V):
    def __init__(s,email,new=False): super().__init__(email.replace('rtj-','rua-').replace('rtf-','rua-'),new)
K.F.U=W
def r(x): return 'OK '+json.dumps(x[1]) if x[0]<300 else f"{x[0]} {(x[1] or {}).get('code')} {(x[1] or {}).get('message')}"
O=coach('own','Meera Rao'); b=batch(O,'Ages 6-8'); b2=batch(O,'Ages 9-12'); k=kid(O,'Tara Sen',[b]); cls(O,b,'1 day')
def inv(tag,bt,role=None):
    u=W(f'rua-{tag}{S}@example.test',True); i=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=bt)); must(u.rpc('v6_accept_invite',p_token=i.get('token') or i.get('invite_token')))
    if role: sql(f"update academy_staff set role='{role}' where academy_id='{O.ac}' and user_id='{u.id}'")
    return u
C=inv('coa',b); C2=inv('cob',b2); AD=inv('adm',b,'admin'); X=coach('oth','Tara Iyer'); P=parent(O,[(k,'Tara')],'par')
kit=lambda: sql(f"select item,have,answered_by='{O.id}' from class_kit where batch_id='{b}'"); ages=lambda: sql(f"select band from class_ages where batch_id='{b}'")
def ck(u,h,s,items=['mats'],bt=b): return u.rpc('save_class_kit_checked',target_batch=bt,items=items,have_in=h,seen_in=s)
def ca(u,n,s,bt=b): return u.rpc('save_class_ages_checked',target_batch=bt,new_band=n,seen_band=s)
say('OLD page: owner, coach',r(O.rpc('save_class_kit',target_batch=b,items=['mats'],have_in=True)),'|',r(C.rpc('save_class_kit',target_batch=b,items=['mats'],have_in=True)),'| ages',r(O.rpc('save_class_ages',target_batch=b,new_band='6-8')),'| saved',kit(),ages())
for n,u in (('coach of another class',C2),('admin',AD),('another owner',X),('parent',P),('guest',g)): say('WRONG ROLE',n,'| kit',r(ck(u,True,None)),'| ages',r(ca(u,'13+',None)),'| old plans',r(u.rpc('v6_old_class_plans',target_batch=b)),'| settle',r(u.rpc('v6_settle_class_plan',target_plan=nid(),read_version=1,lesson={'templateId':'x','pack':'y','stages':[]})),'| saved',kit(),ages())
say('owner Not yet, nothing seen',r(ck(O,False,None)),kit()); say('coach Yes on the old page (seen none; expected P0409)',r(ck(C,True,None)),kit()); say('coach Yes, seen true (expected P0409)',r(ck(C,True,True)),kit())
say('two items, one conflicts (expected none saved)',r(ck(C,True,None,['mats','cones'])),kit()); say('capital Mats with a space',r(ck(C,True,None,[' Mats '])),kit())
say('coach Yes having seen No (allowed by decision)',r(ck(C,True,False)),kit()); say('owner Not yet on an old page, seen No: same answer not there now (expected P0409)',r(ck(O,False,None)),kit()); say('same answer again (harmless, OK)',r(ck(O,True,None)),kit())
say('ages: owner 3-5',r(ca(O,'3-5',None)),'| coach 13+ unseen (P0409)',r(ca(C,'13+',None)),'| coach 13+ seen',r(ca(C,'13+','3-5')),ages())
bad=0
for i in range(10):
    sql(f"delete from class_kit where batch_id='{b}'")
    with ThreadPoolExecutor(2) as e: a=list(e.map(lambda z: ck(*z)[0],((O,False,None),(C,True,None))))
    bad+= sorted(x<300 for x in a)!=[False,True]
say('same moment, ten times: exactly one kept; wrong',bad)
# settle: coach C's plan older than the approval, class begun
s=cls(O,b,'-10 min'); cols=[x[0] for x in sql("select column_name from information_schema.columns where table_name='session_plans' and table_schema='public'")]; say('columns',cols, [x for x in sql("select column_name from information_schema.columns where table_name='batch_teaching_paths' and is_nullable='NO' and column_default is null")])
json.dump({'o':O.email,'c':C.email,'c2':C2.email,'ad':AD.email,'x':X.email,'p':P.email,'ac':O.ac,'b':b,'b2':b2,'s':s,'cid':C.id},open(D+'d.json','w')); open(D+'doors.txt','w').write('\n'.join(OUT))
