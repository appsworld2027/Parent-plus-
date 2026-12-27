"""Lane RTQ: 202612231999, what a family reads after its child left a class or the academy, and for how long; a second academy and a guest get nothing. Also seeds the pages for 13541, 13546, 13547, 13548."""
from rtq_kit import *
O=coach('lf','Anu Rao'); b=batch(O,'Beginners'); a=batch(O,'Advanced'); show(b); show(a)
K={n:kid(O,n,[b]) for n in ('Mira Sen','Kabir Das','Zoya Ali','Joy Dias','Rose Paul','Om Patil')}; must(O.rpc('add_batch_students',target_academy=O.ac,target_batch=a,student_ids=[K['Mira Sen'],K['Kabir Das'],K['Om Patil']]))
sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'"); cls(O,b,'-10 min'); cls(O,a,'1 day'); cls(O,b,'1 day')
s=cls(O,b,'-6 days'); sql(f"insert into attendance(academy_id,session_id,student_id,batch_id,status) select '{O.ac}','{s}',student_id,'{b}','present' from enrolments where batch_id='{b}'")
P={n:parent(O,[(K[n],n.split()[0])],'lf'+n[0].lower()) for n in ('Mira Sen','Kabir Das','Zoya Ali','Om Patil')}
D0=lambda k: sql(f"select (now() at time zone 'Asia/Kolkata')::date-{k}")[0][0]
reads=lambda n: sorted(x['body'] for x in P[n].rpc('get_parent_announcements')[1]) if isinstance(P[n].rpc('get_parent_announcements')[1],list) else P[n].rpc('get_parent_announcements')
def msg(t,k,where=b): m=nid(); r=O.rpc('send_batch_announcement',target_batch=where,message=t,key_in=nid()); sql(f"update batch_announcements set created_at=now()-interval '{k} days' where batch_id='{where}' and body=$q${t}$q$"); return r[0]
for t,k in (('eight days old',8),('six days old',6),('four days old',4),('two days old',2),('today',0)): say('message',t,msg(t,k))
say('other class',msg('Advanced four days old',4,a))
say('before anything | Mira',reads('Mira Sen')); say('before | Om',reads('Om Patil'))
# Kabir left Beginners 3 days ago, still in Advanced; Zoya left the only class 5 days ago
say('Kabir leaves Beginners, last day 3 days ago',O.rpc('end_enrolment',target_student=K['Kabir Das'],target_batch=b,end_date=D0(3))[0],'reads',reads('Kabir Das'))
say('Zoya leaves her only class, last day 5 days ago',O.rpc('end_enrolment',target_student=K['Zoya Ali'],target_batch=b,end_date=D0(5))[0],'reads',reads('Zoya Ali'))
# Mira: paused from 5 days ago without an end, left during the pause (last day 3 days ago)
e=sql(f"select id from enrolments where student_id='{K['Mira Sen']}' and batch_id='{b}'")[0][0]
say('Mira paused from today',O.rpc('pause_enrolment',target_student=K['Mira Sen'],target_batch=b,from_day=D0(0),until_day=None)[0]); sql(f"update enrolment_pauses set paused_from='{D0(5)}' where enrolment_id='{e}'")
say('Mira paused 5 days | reads (expected: six days old, other class)',reads('Mira Sen'))
say('Mira leaves during the pause, last day 3 days ago',O.rpc('end_enrolment',target_student=K['Mira Sen'],target_batch=b,end_date=D0(3))[:2],'reads (expected the same, never four days old)',reads('Mira Sen'))
say('pauses',sql(f"select paused_from,paused_until,away,cancelled_at is not null from enrolment_pauses where enrolment_id='{e}'"),sql(f"select starts_on,ends_on from enrolments where id='{e}'"))
say('Om reads still',reads('Om Patil'))
for n in ('Zoya Ali','Kabir Das'): say('after leaving |',n,'| attendance rows the family reads',len(P[n].rpc('get_parent_attendance_sessions')[1] or []) if P[n].rpc('get_parent_attendance_sessions')[0]==200 else P[n].rpc('get_parent_attendance_sessions'),'| today',P[n].rpc('get_parent_today_signals')[1],'| connections',[(c.get('status') or c.get('link_status'),c.get('academy_name')) for c in P[n].rpc('get_parent_coach_connections')[1]])
# new message after leaving
say('new message now',msg('After they left',0)); say('Zoya reads',reads('Zoya Ali'),'| Kabir',reads('Kabir Das'),'| Mira',reads('Mira Sen'),'| Om',reads('Om Patil'))
# archived: gone from the academy
say('Zoya taken off the roster',O.rpc('archive_student',target_student=K['Zoya Ali'])[0],'reads',reads('Zoya Ali'),'| today',P['Zoya Ali'].rpc('get_parent_today_signals')[1],'| connections',[(c.get('status') or c.get('link_status')) for c in P['Zoya Ali'].rpc('get_parent_coach_connections')[1]],'| children',[x.get('name') for x in P['Zoya Ali'].get('students')[1] if isinstance(x,dict)])
# other academy, guest
X=coach('lx','Bela Sen'); xb=batch(X,'Beginners'); xk=kid(X,'Tara Roy',[xb]); XP=parent(X,[(xk,'Tara')],'lxp')
say('second academy: owner asks',X.rpc('announcement_audience',target_batch=b)[:2],'| its parent reads',XP.rpc('get_parent_announcements')[1],'| table',X.get('batch_announcements',f'batch_id=eq.{b}')[:2],'| enrolments',X.get('enrolments',f'academy_id=eq.{O.ac}')[:2])
say('guest: messages',g.rpc('get_parent_announcements')[:2],'| table',Anon().get('batch_announcements')[:2] if hasattr(Anon,'get') else '-')
# 13540
say('--- Joy and Rose left'); say([O.rpc('archive_student',target_student=K[n])[0] for n in ('Joy Dias','Rose Paul')])
for t in ('It was a joy to teach today','We will paint roses next week','Rose petals for the craft','Joy of painting day on Friday','Joy sang well'): r=O.rpc('send_batch_announcement',target_batch=a,message=t,key_in=nid()); say(t,'|','SENT' if r[0]<300 else r[1].get('message'))
json.dump({'c':O.email,'ac':O.ac,'b':b,'a':a,'zp':P['Zoya Ali'].email,'kp':P['Kabir Das'].email},open(D+'left.json','w'))
say('--- pages')
C=coach('pg','Asha Verma'); q=batch(C,'Beginners'); show(q); cls(C,q,'1 day')
C.rpc('ensure_coach_page_draft',p_activity='Drawing',p_about='Patient drawing lessons for children',p_age_group='6 to 10',p_area='Krishna Nagar',p_price_note='₹1,200 a month'); must(C.rpc('save_coach_page_v2',p={**PAGE,'area':'Krishna Nagar'})); say('published',publish(C)[0]); t=token(C); kid(C,'Krishna Iyer',[q]); say('guest reads area',repr(guest(t)['public_coach_page_v2'][1]['area']),'| server tells the coach',C.rpc('get_my_coach_page')[1]['removed'])
N=coach('pn','Rina Shah'); 
for i in range(26):
    y=batch(N,f'Kid{chr(97+i)}la group' if i<14 else f'Batch {i}'); show(y); cls(N,y,f'{i%6+1} days')
    if i<14: kid(N,f'Kid{chr(97+i)}la Shah',[y])
must(draft(N)); say('published',publish(N)[0]); say('guest class names',len(guest(token(N))['get_page_batches_by_ref'][1]))
J=coach('jn','Meera Rao'); d=batch(J,'Daily'); kid(J,'Tara Shah',[d]); 
for i in range(7): cls(J,d,f'{i} days')
cls(J,d,'-5 min'); u=W(f'rtq-jc{S}@example.test',True); inv=must(J.rpc('create_coach_invite',target_academy=J.ac,batch_id_in=d)); u.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')); u.rpc('coach_onboarding_set',p_step='launchpad')
json.dump({'pg':C.email,'pt':t,'sp':N.email,'st':token(N),'o':J.email,'ac':J.ac,'n':u.email,'uid':u.id},open(D+'page.json','w')); save('left.txt')
