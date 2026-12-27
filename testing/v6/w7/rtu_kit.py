"""Lane RTU: helpers (own accounts, starting with rtu-). Local services only."""
import rtj_kit as K
from rtj_kit import *
D='/tmp/claude-0/s/088294314898/scratchpad/rtu/'; OUT.clear()
class W(V):
    def __init__(s,email,new=False): super().__init__(email.replace('rtj-','rtu-').replace('rtf-','rtu-'),new)
K.F.U=W; U=W
def save(n): open(D+n,'w').write('\n'.join(OUT)+'\n')
def login(e): return W(e)
def res(r): return 'SENT' if r[0]<300 else f"{r[0]} {(r[1] or {}).get('code')} {(r[1] or {}).get('message')}"
def free(c): sql(f"update broadcast_log set created_at=created_at-interval '2 days' where academy_id='{c.ac}'")
def say_class(c,b,t,key=None): return c.rpc('send_batch_announcement',target_batch=b,message=t,key_in=key or nid())
def ordinary(c,t,w,to=None): return c.rpc('v6_ordinary_words',recipient=to or c.ac,said=t,words=w)
def note(c,b,who,t,kind='student',ac=None):
    q=nid(); return q,c.rpc('save_observation',target_academy=ac or c.ac,target_observation=q,expected_revision=0,target_batch=b,target_session=None,audience_kind=kind,recipient_ids=who,note_text=t,desired_status='recorded')
def queue(c,q,who,ac=None): return c.rpc('queue_parent_feedback',target_academy=ac or c.ac,target_observation=q,expected_revision=1,target_request=nid(),selected_students=who,selected_media=[])
def link(c,k): return sql(f"select id from parent_coach_links where academy_id='{c.ac}' and student_id='{k}' and active")[0][0]
def reads(p):
    r=p.rpc('get_parent_announcements')[1]; return [x['body'] for x in r] if isinstance(r,list) else r
