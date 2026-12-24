"""Lane RTL: 13498 with days in between and through another class, 13501 what a paused family reads, 13540 joy and rose, plan names."""
from rtl_kit import *
O=coach('bk','Anu Rao'); b=batch(O,'Beginners'); a=batch(O,'Advanced'); show(b)
K={n:kid(O,n,[b]) for n in ('Mira Sen','Kabir Das','Zoya Ali','Joy Dias','Rose Paul','Will Roy','May Lobo','Om Patil')}; sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'")
ds=[cls(O,b,f'-{d} days') for d in (6,4,2)]; cls(O,b,'-10 min'); cls(O,b,'1 day'); cls(O,a,'1 day')
sql(f"insert into attendance(academy_id,session_id,student_id,batch_id,status) select '{O.ac}','{ds[0]}',student_id,'{b}','present' from enrolments where batch_id='{b}'")
P={n:parent(O,[(K[n],n.split()[0])],'bx'+n[0].lower()) for n in ('Mira Sen','Kabir Das','Zoya Ali','Om Patil')}
D0=lambda k: sql(f"select (now() at time zone 'Asia/Kolkata')::date-{k}")[0][0]
en=lambda n: sql(f"select b.name,e.starts_on,e.ends_on,(select string_agg(p.paused_from||'..'||coalesce(p.paused_until::text,'open')||case when p.away then ' away' else '' end||case when p.cancelled_at is null then '' else ' cancelled' end,',') from enrolment_pauses p where p.enrolment_id=e.id) from enrolments e join batches b on b.id=e.batch_id where e.student_id='{K[n]}' order by 1")
reads=lambda n: [x['body'] for x in P[n].rpc('get_parent_announcements')[1]]; msg=lambda t: O.rpc('send_batch_announcement',target_batch=b,message=t,key_in=nid())
state=lambda k: sql(f"select student_id is not null, revoked_at is not null from parent_student_links where student_id='{K[k]}'") if sql("select 1 from information_schema.columns where table_name='parent_student_links' and column_name='revoked_at'") else ''
say('first message',msg('Bring paper')[0]); say('Kabir leaves, last day 5 days ago',O.rpc('end_enrolment',target_student=K['Kabir Das'],target_batch=b,end_date=D0(5))[:2],en('Kabir Das'))
say('message while he is away',msg('Colours on Friday')[0]); say('Kabir’s old family reads',reads('Kabir Das'))
say('comes back',O.rpc('add_batch_students',target_academy=O.ac,target_batch=b,student_ids=[K['Kabir Das']]),en('Kabir Das')); say('attendance kept',sql(f"select count(*) from attendance where student_id='{K['Kabir Das']}'"),'old family reads after the return',reads('Kabir Das'),'link',O.rpc('get_coach_families',target_academy=O.ac)[0])
say('a second time in one day',O.rpc('add_batch_students',target_academy=O.ac,target_batch=b,student_ids=[K['Kabir Das']]),en('Kabir Das'))
say('Zoya leaves 3 days ago and comes back through the other class',O.rpc('end_enrolment',target_student=K['Zoya Ali'],target_batch=b,end_date=D0(3))[0],O.rpc('add_batch_students',target_academy=O.ac,target_batch=a,student_ids=[K['Zoya Ali']])[0],en('Zoya Ali'),'old family reads',reads('Zoya Ali'))
say('pause Mira from today',O.rpc('pause_enrolment',target_student=K['Mira Sen'],target_batch=b,from_day=D0(0),until_day=None)[0]); say('message on a paused day',msg('Paused day message')[0]); say('Mira’s family reads',reads('Mira Sen'),'| Om’s family reads',reads('Om Patil')); say('counted for',[x['student_name'] for x in O.rpc('announcement_audience',target_batch=b)[1]]); say('today at the parent',P['Mira Sen'].rpc('get_parent_today_signals')[1])
say('resume',O.rpc('resume_enrolment',target_student=K['Mira Sen'],target_batch=b)[0],'reads',reads('Mira Sen'))
say('--- joy, rose, will, may while the children are here, then after they left')
T=['It was a joy to teach today','We will paint roses next week','Will you bring crayons? May we start at 5?','You may bring a friend','Joy sang well','Rose painted a boat','ROSE and JOY','May was calm']
B2=batch(O,'Weekend'); cls(O,B2,'2 days'); 
import itertools
def check(l):
    c=O if l=='here' else O
    for t in T: say(l,'|',t,'|',sql(f"select coach_private.text_names_child($q${t}$q$,coach_private.child_names('{O.ac}'::uuid,'{{}}'::uuid[]))")[0][0])
check('here'); say('left',[O.rpc('archive_student',target_student=K[n])[0] for n in ('Joy Dias','Rose Paul','Will Roy','May Lobo')]); check('left')
for t in T[:5]: r=O.rpc('send_batch_announcement',target_batch=B2,message=t,key_in=nid()); say('sent to a class after they left |',t,'|',r[0],r[1].get('message') if r[0]>=300 else '')
json.dump({'c':O.email,'ac':O.ac,'b':b,'k':K,'pm':P['Mira Sen'].email},open(D+'back.json','w')); save('back.txt')
