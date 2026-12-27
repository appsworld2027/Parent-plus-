from db import *
o=person('Asha'); a=academy(o); b=batch(a,'Beginners'); m=kid(a,'Mira Rao',b)
for n in ('Joy','Rose','Will','May'): kid(a,n,None,True)
for t in ('It was a joy to teach today','We will paint roses next week','Will you bring crayons? May we start at 5?','Mira sang well'): print('13540',t,'->',run(f"select public.send_batch_announcement('{b}','{t}','{nid()}')",o))
c=coach_in(o,a,b); print('13547 no class for a coach:',run(f"select public.set_staff_role('{a}','x','{{}}')",o))
print('13547',run("select pg_get_function_arguments('public.set_staff_role(uuid,text,uuid[])'::regprocedure)")[1], run(f"select id,role from public.academy_staff where academy_id='{a}'"))
sid=run(f"select id from public.academy_staff where academy_id='{a}'")[1]
if sid: print('13547 change to no class:',run(f"select public.set_staff_role('{sid[0][0]}','coach','{{}}')",o))
print('13384 coach sends past the owner')
s=nid(); must(run(f"insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values('{s}','{a}','{b}',now()-interval '2 hours',now()-interval '1 hour')"))
n=nid(); print('  save:',run("select pg_get_function_arguments('public.save_observation(uuid,uuid,integer,uuid,uuid,text,uuid[],text,text)'::regprocedure), pg_get_function_arguments('public.queue_parent_feedback(uuid,uuid,integer,uuid,uuid[],uuid[])'::regprocedure)")[1])
print('  ',run(f"select public.save_observation('{a}','{n}',0,'{b}','{s}','batch',array['{m}']::uuid[],'The group painted a river','recorded')",c))
print('  ',run(f"select public.queue_parent_feedback('{a}','{n}',1,'{nid()}',array['{m}']::uuid[],array[]::uuid[])",c))
print('  the owner sends the same note:',run(f"select public.queue_parent_feedback('{a}','{n}',1,'{nid()}',array['{m}']::uuid[],array[]::uuid[])",o))
print('13748',run("select prosrc from pg_proc where proname='library_admin_check'")[1], 'auth.sessions exists here:',run("select to_regclass('auth.sessions')")[1])
# 13546: classes that carry children's names on the public page
o3=person('Nita'); a3=academy(o3); must(run(f"insert into public.coach_profile(user_id,gender,expertise) values('{o3}','F','{{drawing}}') on conflict do nothing"))
for i,n in enumerate(('Kabir Rao','Diya Sen','Tara Das')):
    bb=batch(a3,f'{n.split()[0]} group'); kid(a3,n,bb); must(run(f"insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at) values('{a3}','{bb}',now()+interval '{i+1} day',now()+interval '{i+1} day 1 hour')")); print('  show',run(f"select public.set_batch_on_page('{bb}',true,null)",o3)[0])
print('  save',run("select public.save_coach_page('Drawing','We draw every week and learn colours together.','5 to 9','Mylapore','')",o3)[0], run("select public.publish_coach_page()",o3)[1])
print('13546',run(f"select public.public_coach_page_v2((select token from public.coach_pages where user_id='{o3}'))"))
