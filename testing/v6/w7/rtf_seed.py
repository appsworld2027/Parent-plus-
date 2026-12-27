"""Lane RTF 6: rows for the old defects: an owner with drafts, two assistants, a coach to remove, children in no class; a dance class with a girl called Rhythm."""
import rtf_kit as K
from rtf_kit import *
st={}
O=coach('o','Meera Rao'); bg=batch(O,'Beginners'); kid(O,'Tara Shah',[bg]); T2=kid(O,'Zubin Mistry',[]); cls(O,bg,'1 day'); past=cls(O,bg,'-3 hours')
def staff(n):
    u=U(f'rtf-{n}{S}@example.test',True); inv=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=bg)); tok=inv.get('token') or inv.get('invite_token'); say(n,'accept',u.rpc('v6_accept_invite',p_token=tok)[0]); return u
N=staff('n'); 
a2=[]
for n in ('as1','as2'):
    u=U(f'rtf-{n}{S}@example.test',True); inv=must(O.rpc('create_assistant_invite',target_academy=O.ac,batch_ids=[bg])); say('assistant',u.rpc('redeem_assistant_invite',invite_token=inv.get('token') or inv.get('invite_token') if isinstance(inv,dict) else inv))
for t in ('Tara Shah',):
    k=sql(f"select id from students where academy_id='{O.ac}' and name='{t}'")[0][0]; o=nid(); say('draft',O.rpc('save_observation',target_academy=O.ac,target_observation=o,expected_revision=0,target_batch=bg,target_session=past,audience_kind='student',recipient_ids=[k],note_text='Tara mixed two greens today.',desired_status='draft'))
E1=coach('e','Rina Shah'); 
for n in ('Tara','Zubin'): kid(E1,n,[])
F=coach('f','Veda Rao'); sql(f"update coach_profile set expertise='{{dance}}' where user_id='{F.id}'"); d=batch(F,'Garba 5pm'); ks={n:kid(F,n,[d]) for n in ['Rhythm Shah','Star','Rose Dsouza','Joy Fernandes','Will Pinto','May Thomas']}; cls(F,d,'1 day'); PF=parent(F,[(ks['Joy Fernandes'],'Joy')],'pf')
json.dump({'o':O.email,'oac':O.ac,'n':N.email,'e':E1.email,'f':F.email,'fac':F.ac,'pf':PF.email,'bg':bg},open(D+'s3.json','w'))
