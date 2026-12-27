"""Lane RTH, QA-DEF-13502: what staff may read when a child has left, at 00:30 and 05:00 in the academy's own day while the server's UTC day is another one. The clock of the database is not moved: the academy's zone is chosen so that its own time is 00:30 or 05:00. Local services only."""
import datetime as dt
from rth_kit import *
now=dt.datetime.now(dt.timezone.utc); say('server',now.isoformat(timespec='minutes'))
def zone(h,m,plus):  # a zone in which it is h:m on the UTC day plus `plus` days
    t=dt.datetime(now.year,now.month,now.day,h,m,tzinfo=dt.timezone.utc)+dt.timedelta(days=plus); d=int((t-now).total_seconds()//60)
    s='-' if d>0 else '+'; d=abs(d); return f"<TST>{s}{d//60:02d}:{d%60:02d}"
def academy(tag,tz):
    o=coach(tag,'Meera Rao'); b=batch(o,'Beginners'); b2=batch(o,'Advanced'); K={n:kid(o,n,[b]) for n in('Yday','Today','Plus','Before','Stays','Moved')}
    try: sql(f"begin; set local session_replication_role=replica; update academies set timezone='{tz}' where id='{o.ac}'; commit")
    except Exception as e: say('zone refused',tz,str(e)[:160]); return None
    day=dt.date.fromisoformat(sql(f"select (now() at time zone '{tz}')::date")[0][0]); loc=sql(f"select to_char(now() at time zone '{tz}','YYYY-MM-DD HH24:MI')")[0][0]
    c=U(f'rth-{tag}c{S}@example.test',True); inv=must(o.rpc('create_coach_invite',target_academy=o.ac,batch_id_in=b)); must(c.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')))
    u=U(f'rth-{tag}a{S}@example.test',True); inv=must(o.rpc('create_assistant_invite',target_academy=o.ac,batch_ids=[b])); must(u.rpc('redeem_assistant_invite',invite_token=inv.get('token') or inv.get('invite_token') if isinstance(inv,dict) else inv))
    for n,i in K.items(): must(o.rpc('save_student_safety_note',target_student=i,note_text='NOTE '+n))
    sql(f"update enrolments set starts_on='{day-dt.timedelta(days=20)}', created_at=now()-interval '20 days' where academy_id='{o.ac}'")
    for n,d in(('Yday',-1),('Today',0),('Plus',1),('Before',-2),('Moved',-1)): sql(f"update enrolments set ends_on='{day+dt.timedelta(days=d)}' where student_id='{K[n]}'")
    sql(f"insert into enrolments(academy_id,student_id,batch_id,starts_on) values('{o.ac}','{K['Moved']}','{b2}','{day}')")
    sid=lambda x:sorted(k for k,v in K.items() if v in json.dumps(x))
    say(f'-- {tag} zone {tz}: academy time {loc}, UTC day {now.date()}. Expected for staff: Plus, Stays, Today'); want=['Plus','Stays','Today']; out={}
    out['coach students']=sid(c.get('students',f'academy_id=eq.{o.ac}')[1]); out['coach contacts']=sid(c.get('student_contacts',f'academy_id=eq.{o.ac}')[1]); out['coach notes']=sid(c.get('student_safety_notes',f'academy_id=eq.{o.ac}')[1]); out['coach enrolments']=sid(c.get('enrolments',f'academy_id=eq.{o.ac}')[1]); out['coach families']=sid(c.rpc('get_coach_families',target_academy=o.ac)[1]); out['coach flags']=sid(c.rpc('student_safety_flags',target_academy=o.ac)[1]); out['assistant flags']=sid(u.rpc('student_safety_flags',target_academy=o.ac)[1])
    for k,v in out.items(): say('  ',k,v,'OK' if v==want else 'DIFFERENT')
    say('   owner students',sid(o.get('students',f'academy_id=eq.{o.ac}')[1]),'owner flags',sid(o.rpc('student_safety_flags',target_academy=o.ac)[1]),'assistant context',sid(u.rpc('get_assistant_context')[1]) if u.rpc('get_assistant_context')[0]<300 else 'n/a')
    return dict(o=o.email,c=c.email,a=u.email,ac=o.ac,K=K)
R={}
R['india0030']=academy('d1',zone(0,30,1)); R['india0500']=academy('d2',zone(5,0,1)); R['west2330']=academy('d3',zone(23,30,-1)); R['ny']=academy('ny','America/New_York'); R['kolkata']=academy('ko','Asia/Kolkata')
sql('update academies set timezone=\'Asia/Kolkata\' where timezone like \'<TST>%\' and id in (\''+'\',\''.join(x['ac'] for x in R.values() if x)+'\')')
json.dump(R,open(D+'day.json','w')); open(D+'day.txt','w').write('\n'.join(OUT))
