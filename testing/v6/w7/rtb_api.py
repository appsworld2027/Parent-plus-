"""Lane RTB: roles and privacy straight at the local database services (never the hosted project), with each person's own token."""
import json, re, sys
from concurrent.futures import ThreadPoolExecutor
from priv_api import U, Anon, sql, nid, must
st=json.load(open('/tmp/claude-0/s/088294314898/scratchpad/rtb/state.json')); OUT=[]
def say(*a): t=' '.join(str(x) for x in a); OUT.append(t); print(t)
short=lambda r: f"{r[0]} {json.dumps(r[1],ensure_ascii=False)[:150]}"
own,arj,adm,par=U(st['owner']),U(st['arjun']),U(st['admin']),U(st['parent']); neha=U(st['nehaMail']); asst=U(st['asst1Mail']); g=Anon()
A=sql(f"select id from academies where owner_id='{own.id}'")[0][0]; B=sql(f"select id from academies where owner_id='{arj.id}'")[0][0]
say('== 1 who reads what of the first academy (rows), and of Arjun\'s own')
for n,u in (('owner',own),('coach Arjun, Advanced only',arj),('administrator',adm),('removed coach Neha',neha),('assistant',asst),('parent',par),('signed out',g)):
    r=[]
    for t in 'students enrolments batches class_sessions attendance observations fee_invoices academy_staff academy_invites'.split():
        for lab,ac in (('',A),('/own',B)):
            s,d=u.get(t,f'academy_id=eq.{ac}&select=*'); r.append(f"{t}{lab}={len(d) if isinstance(d,list) else s}")
    say(n+':',' '.join(r))
say('names Arjun reads in the first academy:',[x['name'] for x in arj.get('students',f'academy_id=eq.{A}&select=name')[1]])
say('== 2 a coach sends past the owner')
kab=sql(f"select id from students where academy_id='{A}' and name='Kabir'")[0][0]; adv=sql(f"select id from batches where academy_id='{A}' and name='Advanced'")[0][0]
sess=sql(f"select id from class_sessions where academy_id='{A}' and batch_id='{adv}' order by abs(extract(epoch from starts_at-now())) limit 1")[0][0]
def note(words):
    o=nid(); src=sql(f"select id from observations where academy_id='{A}' order by created_at limit 1")[0][0]
    sql(f"insert into observations select (jsonb_populate_record(o,jsonb_build_object('id','{o}','note','{words}','revision',1,'request_id',gen_random_uuid(),'author_id','{arj.id}','batch_id','{adv}','session_id','{sess}'))).* from observations o where o.id='{src}'")
    sql(f"insert into observation_recipients select (jsonb_populate_record(r,jsonb_build_object('observation_id','{o}','student_id','{kab}','batch_id','{adv}'))).* from observation_recipients r where r.observation_id='{src}' limit 1"); return o
q=lambda o:dict(target_academy=A,target_observation=o,expected_revision=1,target_request=nid(),selected_students=[kab],selected_media=[])
sent=lambda o:sql(f"select count(*) from parent_feedback_handoffs where observation_id='{o}'")[0][0]
w=note('Waits for the owner'); say('coach asks the owner:',arj.rpc('v6_ask_owner',target_observation=w)[0]); say('coach sends the waiting note:',short(arj.rpc('queue_parent_feedback',**q(w))),'handoffs',sent(w))
n=note('Never asked'); say('coach sends a note he never showed the owner:',short(arj.rpc('queue_parent_feedback',**q(n))),'handoffs',sent(n))
r=note('Given back'); arj.rpc('v6_ask_owner',target_observation=r); say('owner gives back:',own.rpc('v6_give_back',target_observation=r)[0]); say('coach sends the given-back note:',short(arj.rpc('queue_parent_feedback',**q(r))),'handoffs',sent(r)); say('owner sends the given-back note:',short(own.rpc('queue_parent_feedback',**q(r))),'handoffs',sent(r))
for n,u in (('administrator',adm),('removed coach',neha),('assistant',asst),('parent',par),('signed out',g)):
    x=note('For '+n); say(n,'sends:',short(u.rpc('queue_parent_feedback',**q(x)))[:110],'| waiting list',u.rpc('v6_waiting_for_owner',target_academy=A)[0],'| gives back',u.rpc('v6_give_back',target_observation=x)[0],'| handoffs',sent(x));
z=note('Four taps'); arj.rpc('v6_ask_owner',target_observation=z); body=q(z); body['target_request']=z
with ThreadPoolExecutor(4) as ex: say('owner sends the same note four times at once:',[y[0] for y in ex.map(lambda _:own.rpc('queue_parent_feedback',**body),range(4))],'handoffs',sent(z))
with ThreadPoolExecutor(4) as ex: say('and with four different request numbers:',[short(y)[:60] for y in ex.map(lambda _:own.rpc('queue_parent_feedback',**q(z)),range(4))],'handoffs',sent(z))
say('== 3 what staff may not do')
bs=sql(f"select id from batches where academy_id='{A}' and name='Beginners'")[0][0]
for n,u in (('administrator',adm),('coach Arjun',arj)):
    say(n,'opens to search:',short(u.rpc('academy_set_discovery',p_discoverable=False,p_area=None))[:90],'| makes an invite:',u.rpc('create_coach_invite',target_academy=A)[0],'| reads role requests',u.rpc('v6_role_requests',p_academy=A)[0],'| reads join requests',u.rpc('list_academy_link_requests',target_academy=A)[0],'| list_staff',u.rpc('list_staff',target_academy=A)[0])
say('search still on:',sql(f"select discoverable,area from academies where id='{A}'"),'Arjun own:',sql(f"select discoverable from academies where id='{B}'"))
open('/tmp/claude-0/s/088294314898/scratchpad/rtb/api.txt','w').write('\n'.join(OUT))
