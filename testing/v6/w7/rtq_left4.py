"""Lane RTQ: one day after the last day: which call ends the family's access, and what each call gives, in order."""
from rtq_kit import *
v=json.load(open(D+'left.json')); O=login(v['c']); O.ac=v['ac']; D0=lambda k: sql(f"select (now() at time zone 'Asia/Kolkata')::date-{k}")[0][0]
for j,order in enumerate((('msg','msg','att','msg'),('con','msg'),('sig','msg'),('att','con','msg'))):
    i=kid(O,f'Uma{chr(97+j)}x Pathak',[v['b']]); p=parent(O,[(i,'U')],f'um{j}'); O.rpc('end_enrolment',target_student=i,target_batch=v['b'],end_date=D0(0)); f=[x['id'] for x in p.get('family_children')[1]][0]
    sql(f"set session_replication_role=replica; update enrolments set ends_on='{D0(1)}', starts_on='{D0(60)}' where student_id='{i}'"); out=[]
    for c in order:
        r={'msg':lambda:p.rpc('get_parent_announcements'),'att':lambda:p.rpc('get_parent_attendance_sessions',target_child=f,target_day=D0(6)),'con':lambda:p.rpc('get_parent_coach_connections'),'sig':lambda:p.rpc('get_parent_today_signals')}[c](); out.append((c,len(r[1]),'link '+sql(f"select active from parent_coach_links where student_id='{i}'")[0][0]))
    say(out)
save('left4.txt')
