"""Lane RTK: an owner with children for the safety card, one coach added at 00:30 and one at 23:30 Kolkata, an assistant whose access ends at 00:30. Local services only."""
from rtk_kit import *
O=coach('own','Meera Rao'); b=batch(O,'Beginners'); K={n:kid(O,n,[b]) for n in ('Aarav','Mira','Kabir','Zoya','Dev','Ira','Om','Tara','Neel','Jay','Uma')}; cls(O,b,'2 hours')
def staff(n): u=U(f'rtk-{n}{S}@example.test',True); inv=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)); say(n,u.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token'))[0]); return u
A=O.ac
for n,at in (('coa','2026-12-23T00:30:00+05:30'),('cob','2026-12-23T23:30:00+05:30'),('coc','2026-12-23T05:10:00+05:30')): u=staff(n); sql(f"update academy_staff set granted_at='{at}' where user_id='{u.id}'")
as_=[]
for n,at in (('asa','2026-12-30T00:30:00+05:30'),('asb','2026-12-30T23:30:00+05:30')):
    u=U(f'rtk-{n}{S}@example.test',True); inv=must(O.rpc('create_assistant_invite',target_academy=A,batch_ids=[b])); say('assistant',u.rpc('redeem_assistant_invite',invite_token=inv.get('token') or inv.get('invite_token') if isinstance(inv,dict) else inv)[0]); sql(f"update academy_assistants set expires_at='{at}' where user_id='{u.id}'"); as_.append(u.email)
json.dump({'owner':O.email,'ac':A,'kids':K,'batch':b,'assistants':as_,'asst':as_[0],'o':O.email},open(D+'state.json','w'))
