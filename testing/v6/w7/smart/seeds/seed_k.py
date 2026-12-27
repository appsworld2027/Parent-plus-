import re,sys
src=open('/home/user/Parent-plus-/testing/v6/w7/smart/types_seed.py').read().split("o = coach('p1'")[0].replace("os.path.dirname(__file__), '..'","'/home/user/Parent-plus-/testing/v6/w7'")
exec(src)
def kit(o,b,have): sql(f"insert into class_kit(academy_id,batch_id,item,have,answered_by) values('{o.ac}','{b}','mats',{have},'{o.id}')")
import traceback
def full(n,name,sub,g,days=[1,2,3,4,5],k=3,c=False,mats=None):
    o=coach(n,name,sub); b=group(o,g,days,'22:30'); 
    if k: kids(o,[b],k)
    if c: course(o,b)
    if mats is not None: kit(o,b,mats)
    return o,b

for n,s,g in [('gym','gymnastics','Gym group'),('skate','skating','Ages 6-8'),('draw','drawing','Art group'),('drawage','drawing','Ages 6-8'),('chess','chess','Ages 6-8'),('foot','football','Ages 6-8')]: full(n,'Kiran',s,g,k=0)
def pair(tag,g):
    w,b=full('own'+tag,'Omi','gymnastics',g,k=0); i=coach('co'+tag,'Chitra','gymnastics',False); inv=must(w.rpc('create_coach_invite',target_academy=w.ac,batch_id_in=b)); must(i.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token'))); return i
pair('A','Ages 6-8'); pair('B','Gym group'); pair('C','Ages 6-8'); i=pair('D','Gym group'); sql(f"update academy_staff set role='admin' where user_id='{i.id}'")
json.dump(OUT,open(sys.argv[1],'w')); print(len(OUT))
