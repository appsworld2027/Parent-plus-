"""Lane RTQ: the last day simply passes (the date in the row is set back; nobody presses anything)."""
from rtq_kit import *
v=json.load(open(D+'left.json')); O=login(v['c']); O.ac=v['ac']; D0=lambda k: sql(f"select (now() at time zone 'Asia/Kolkata')::date-{k}")[0][0]
i=kid(O,'Ovi Pathak',[v['b']]); p=parent(O,[(i,'Ovi')],'ov'); sql(f"update enrolments set starts_on=starts_on-20 where student_id='{i}'"); r=lambda: sorted((x['body'],x['batch_name']) for x in p.rpc('get_parent_announcements')[1])
say('leaves today',O.rpc('end_enrolment',target_student=i,target_batch=v['b'],end_date=D0(0))[0]); f=[x['id'] for x in p.get('family_children')[1]][0]
for k in (0,1,3,8,40):
    sql(f"set session_replication_role=replica; update enrolments set ends_on='{D0(k)}', starts_on='{D0(60)}' where student_id='{i}'"); say('last day was',k,'days ago | reads',r(),'| today signals',len(p.rpc('get_parent_today_signals')[1]),'| connections',len(p.rpc('get_parent_coach_connections')[1]),'| attendance day 6 days ago',len(p.rpc('get_parent_attendance_sessions',target_child=f,target_day=D0(6))[1]),'| classes today',len(p.rpc('get_parent_attendance_sessions',target_child=f,target_day=D0(0))[1]),'| link active',sql(f"select active from parent_coach_links where student_id='{i}'"))
O.rpc('send_batch_announcement',target_batch=v['b'],message='Long after Ovi left',key_in=nid()); say('new message | reads',r()); save('left3.txt')
