from rtj_kit import *
O=coach('jo','Meera Rao'); b=batch(O,'Daily'); kid(O,'Tara Shah',[b]); st0="date_trunc('hour',now())-interval '20 min'"
for d in range(-1,22): sql(f"insert into class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values(gen_random_uuid(),'{O.ac}','{b}',{st0}+interval '{d} days',{st0}+interval '{d} days 3 hours','{'cancelled' if d in(2,4) else 'scheduled'}')")
r=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)); json.dump({'o':O.email,'ac':O.ac,'b':b,'inv':r},open(D+'join.json','w')); print(r)
