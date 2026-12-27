"""Lane RUA: an owner with a family connected, an invited coach, two notes the coach asked the owner to send."""
import rtj_kit as K
from rtj_kit import *
D='/tmp/claude-0/s/088294314898/scratchpad/rua/'
class W(V):
    def __init__(s,email,new=False): super().__init__(email.replace('rtj-','rua-').replace('rtf-','rua-'),new)
K.F.U=W
O=coach('ask','Meera Rao'); b=batch(O,'Beginners'); k=kid(O,'Tara Sen',[b]); cls(O,b,'-20 min'); cls(O,b,'1 day'); P=parent(O,[(k,'Tara')],'pask')
u=W(f'rua-ask-c{S}@example.test',True); i=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)); must(u.rpc('v6_accept_invite',p_token=i.get('token') or i.get('invite_token')))
for t in ('Used soft colours with care','Drew a neat circle today','Shared the crayons kindly'):
    q=nid(); r=u.rpc('save_observation',target_academy=O.ac,target_observation=q,expected_revision=0,target_batch=b,target_session=None,audience_kind='student',recipient_ids=[k],note_text=t,desired_status='recorded'); print(r, u.rpc('v6_ask_owner',target_observation=q))
json.dump({'o':O.email,'ac':O.ac,'c':u.email,'p':P.email,'b':b,'k':k},open(D+'ask.json','w'))
