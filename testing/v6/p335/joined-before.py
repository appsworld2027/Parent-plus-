# P335, G6 of 914-verdict.md: a page published before the coach joins tells its texts at the moment of joining, without a count.
from rest import *
# texts written BEFORE joining: does publishing afterwards tell them, uncounted?
OUT='Zoya Kabir Rohan Zarina Farhan Imran Neelam Yashika Dhruv Kiaan Zubin Simran Harpreet Kavin Nisha'.split();INV='Quillon Bartholomew Mortimer Xanthe Ronald Gregor Winston Hubert Oswald Percival Leopold Barnaby Cedric Desmond Edmund'.split()
o=person('Meera');a=academy(o);bt=batch(a,'Weekend');b2=batch(a,'Evening');kid(a,'Mira',bt)
for n in OUT: kid(a,n+' Shaikh',b2)
u=person('Ravi'); rpc(u,'save_coach_page',dict(p_activity='Drawing',p_about='We draw every week and learn together',p_age_group='5 to 9',p_area='Mylapore',p_price_note=''))
L=[x for p in zip(OUT,INV) for x in p]; prog=[{'name':'Level','outcomes':[f'{n} paints a river' for n in L[i*5:i*5+5]]} for i in range(6)]
print(rpc(u,'save_coach_page_v2',{'p':{'programmes':prog,'slug':'rv-'+nid()[:8]}})[0])
print('published first',rpc(u,'publish_coach_page',{})[0])
j=json.loads(must(run(f"select public.create_coach_invite(target_academy=>'{a}',batch_id_in=>'{bt}')",o))[0][0]); must(run(f"select public.v6_accept_invite(p_token=>'{j.get('token') or j.get('invite_token')}')",u))
d=json.loads(rpc(u,'get_my_coach_page',{})[1]); gone={x['field'] for x in d['removed']}
told={L[i*5+k] for i in range(6) for k in range(5) if f'programmes.{i}.outcomes.{k}' in gone}
print('right',sum((n in told)==(n in OUT) for n in L),'of 30, children told',len(told),'counted',spent(u))
