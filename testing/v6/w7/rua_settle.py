"""Lane RUA: v6_old_class_plans and v6_settle_class_plan with a real old plan. EXPECTED: only the owner or a coach who may act gets it, without the coach's words; written only at the version read, own words kept; nothing for a class of tomorrow, a cancelled one, one older than 16 days or a plan newer than the approval."""
import rtj_kit as K
from rtj_kit import *
D='/tmp/claude-0/s/088294314898/scratchpad/rua/'; OUT.clear(); d=json.load(open(D+'d.json'))
class W(V):
    def __init__(s,e,new=False): super().__init__(e,new)
def r(x): return 'OK '+json.dumps(x[1]) if x[0]<300 else f"{x[0]} {(x[1] or {}).get('code')} {(x[1] or {}).get('message')}"
O,C,C2,AD,X,P=[W(d[k]) for k in ('o','c','c2','ad','x','p')]; b,ac=d['b'],d['ac']
sql(f"insert into batch_teaching_paths(academy_id,batch_id,version,stages,created_by,created_at) values('{ac}','{b}',1,to_jsonb(array[1]),'{O.id}',now()-interval '20 min')")
sql(f"delete from session_plans where batch_id='{b}'")
plan=json.dumps({'templateId':'OLD','title':'Tara Sen reworded title','own':'Tara must not jump','stages':[{'kind':'explore','title':'x','minutes':5,'steps':['Tara line','Try this: Balance beans']}]})
sql(f"set session_replication_role=replica; insert into session_plans(coach_id,batch_id,session_id,pack,status,version,plan,created_at,updated_at) values('{C.id}','{b}','{d['s']}','gymnastics','approved',2,$q${plan}$q$::jsonb,now()-interval '40 min',now()-interval '40 min')")
row=lambda: sql(f"select version,plan->>'templateId',plan->>'own',plan->>'title' from session_plans where session_id='{d['s']}'")
o=O.rpc('v6_old_class_plans',target_batch=b); say('owner reads',r(o),'| child name inside:','Tara' in json.dumps(o[1])); pid=o[1][0]['id'] if o[0]<300 and o[1] else nid()
L={'templateId':'NEW','pack':'gymnastics','title':'Course lesson','own':'planted','stages':[]}
for n,u in (('its own coach (own plan, none here)',C),('coach of another class',C2),('admin',AD),('another owner',X),('parent',P),('guest',g)): say(n,'reads',r(u.rpc('v6_old_class_plans',target_batch=b)),'writes',r(u.rpc('v6_settle_class_plan',target_plan=pid,read_version=2,lesson=L)),row())
say('owner, wrong version',r(O.rpc('v6_settle_class_plan',target_plan=pid,read_version=1,lesson=L)),row()); say('owner, no lesson',r(O.rpc('v6_settle_class_plan',target_plan=pid,read_version=2,lesson={})),row())
for n,q,u in (('class tomorrow',f"update class_sessions set starts_at=starts_at+interval '1 day',ends_at=ends_at+interval '1 day' where id='{d['s']}'",f"update class_sessions set starts_at=starts_at-interval '1 day',ends_at=ends_at-interval '1 day' where id='{d['s']}'"),('cancelled',f"update class_sessions set status='cancelled' where id='{d['s']}'",f"update class_sessions set status='scheduled' where id='{d['s']}'"),('plan newer than the approval',f"set session_replication_role=replica; update session_plans set updated_at=now() where id='{pid}'",f"set session_replication_role=replica; update session_plans set updated_at=now()-interval '40 min' where id='{pid}'")):
    sql(q); say(n,'reads',r(O.rpc('v6_old_class_plans',target_batch=b)),'writes',r(O.rpc('v6_settle_class_plan',target_plan=pid,read_version=2,lesson=L)),row()); sql(u)
say('owner writes',r(O.rpc('v6_settle_class_plan',target_plan=pid,read_version=2,lesson=L)),row()); say('a second time',r(O.rpc('v6_settle_class_plan',target_plan=pid,read_version=2,lesson={**L,'templateId':'THIRD'})),row())
open(D+'settle.txt','w').write('\n'.join(OUT))
