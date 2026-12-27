import re
exec(open('/home/user/Parent-plus-/testing/v6/w7/smart/seeds/seed_f.py').read().split("full('yoga','Yara'")[0])
def away(n,days,today,marks=False):
    o=coach(n,'Kavya','chess'); b=group(o,'Knights',[1,2,3,4,5,6,7],'16:00'); kids(o,[b],2); course(o,b); prefs(o,lastSeenAt=time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time()-days*86400)))
    t={'ended':"starts_at=date_trunc('minute',now())-interval '80 min', ends_at=date_trunc('minute',now())-interval '20 min'",'running':"starts_at=date_trunc('minute',now())-interval '10 min', ends_at=date_trunc('minute',now())+interval '50 min'"}[today]
    sql(f"update class_sessions set {t} where academy_id='{o.ac}' and (starts_at at time zone 'Asia/Kolkata')::date=(now() at time zone 'Asia/Kolkata')::date")
    if marks: sql(f"set session_replication_role=replica; update class_sessions set attendance_revision=1 where academy_id='{o.ac}' and ends_at between now()-interval '30 min' and now()")
away('a40',40,'ended'); away('a40m',40,'ended',True); away('a40r',40,'running'); away('a8',8,'ended'); away('a2',2,'ended')
def single(o,b): sql(f"delete from class_sessions where batch_id='{b}' and id not in (select id from class_sessions where batch_id='{b}' and starts_at>now() order by starts_at limit 1)")
o,b=full('shop','Wafa','drawing','Ages 6-8',[1]); b2=group(o,'Holiday workshop',[6],'10:00'); single(o,b2)
o,b=full('one','Wini','drawing','Holiday workshop',[6]); single(o,b)
o=coach('none','Nora','drawing'); kids(o,[],2)
json.dump(OUT,open(sys.argv[1],'w')); print(len(OUT))
