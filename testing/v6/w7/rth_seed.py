"""Lane RTH: one academy with an owner, a coach, an administrator, an assistant and a connected parent, and nine children for the safety card. Local services only."""
from rth_kit import *
O=coach('own','Meera Rao'); b=batch(O,'Beginners'); K={n:kid(O,n,[b]) for n in ('Aarav','Mira','Kabir','Zoya','Dev','Ira','Om','Tara','Neel','Jay','Uma')}; P=parent(O,[(K['Aarav'],'Aarav')],'par')
def staff(n): u=U(f'rth-{n}{S}@example.test',True); inv=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)); say(n,u.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token'))[0]); return u
c=staff('coa'); a=staff('adm'); sql(f"update academy_staff set role='admin' where user_id='{a.id}'")
u=U(f'rth-ass{S}@example.test',True); inv=must(O.rpc('create_assistant_invite',target_academy=O.ac,batch_ids=[b])); say('assistant',u.rpc('redeem_assistant_invite',invite_token=inv.get('token') or inv.get('invite_token') if isinstance(inv,dict) else inv)[0])
o2=coach('oth','Bela Sen'); cls(O,b,'2 hours')
json.dump({'owner':O.email,'ac':O.ac,'coach':c.email,'admin':a.email,'assistant':u.email,'parent':P.email,'other':o2.email,'kids':K,'batch':b},open(D+'state.json','w')); print(sql(f"select role,count(*) from academy_staff where academy_id='{O.ac}' group by 1"))
