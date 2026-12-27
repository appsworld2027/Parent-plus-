"""Lane RTL: 13541 a field taken off, 13542 with ten named classes, 13546 the count, 13547 the only class taken away."""
from rtl_kit import *
C=coach('pg','Asha Verma'); b=batch(C,'Beginners'); show(b); cls(C,b,'1 day')
C.rpc('ensure_coach_page_draft',p_activity='Drawing',p_about='Patient drawing lessons for children',p_age_group='6 to 10',p_area='Krishna Nagar',p_price_note='₹1,200 a month'); must(C.rpc('save_coach_page_v2',p={**PAGE,'area':'Krishna Nagar'})); r=publish(C); say('published',r[0],r[1].get('published')); t=token(C)
kid(C,'Krishna Iyer',[b]); a=guest(t)['public_coach_page_v2'][1]; say('Krishna joins: guest reads area',repr(a['area'])); m=C.rpc('get_my_coach_page')[1]; say('coach is told by the server: removed',m['removed'],'draft area',m['values']['area'],'status',m['status'])
s=json.load(open(D+'speed.json')); A=login(s['c'])
for i,x in enumerate(sql(f"select b.id from batches b join academies a on a.id=b.academy_id where a.owner_id='{A.id}' and b.name like 'Group%' limit 10")): sql(f"update batches set name='{['Riya','Rohan','नीलची','Aarav','Sara','Diya','Neel','Yash','Zara','Dhruv'][i]} group' where id='{x[0]}'")
for i in range(3):
    for f in ('public_coach_page_v2','v6_page_extra','get_page_batches_by_ref'): q=time.time(); r=g.rpc(f,p_ref=s['t']); say('13 classes named after children |',f,round(time.time()-q,2),'s')
O=coach('jn','Meera Rao'); d=batch(O,'Daily'); kid(O,'Tara Shah',[d]); 
for i in range(7): cls(O,d,f'{i} days')
cls(O,d,'-5 min'); u=W(f'rtl-jc{S}@example.test',True); inv=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=d)); u.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')); u.rpc('coach_onboarding_set',p_step='launchpad')
inv2=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=d))
json.dump({'pg':C.email,'pt':t,'sp':s['c'],'st':s['t'],'o':O.email,'ac':O.ac,'n':u.email,'uid':u.id},open(D+'page.json','w')); save('page.txt')
