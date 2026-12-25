import re,sys
src=open('/home/user/Parent-plus-/testing/v6/w7/smart/types_seed.py').read().split("o = coach('p1'")[0].replace("os.path.dirname(__file__), '..'","'/home/user/Parent-plus-/testing/v6/w7'")
exec(src)
def kit(o,b,have): sql(f"insert into class_kit(academy_id,batch_id,item,have,answered_by) values('{o.ac}','{b}','mats',{have},'{o.id}')")
import traceback
def full(n,name,sub,g,days=[1,2,3,4,5],k=3,c=False,mats=None):
    o=coach(n,name,sub); b=group(o,g,days,'18:00'); 
    if k: kids(o,[b],k)
    if c: course(o,b)
    if mats is not None: kit(o,b,mats)
    return o,b
full('yoga','Yara','yoga','Yoga Ages 6-8',mats=False); full('yoga0','Yuva','yoga','Yoga group'); full('gym0','Gauri','gymnastics','Gym group',mats=False,k=0)
full('cricket','Chetan','cricket','Ages 3-5',k=0); full('gym13','Gopi','gymnastics','Ages 13+',k=0); full('calli','Kala','calligraphy','Ages 3-5',k=0)
full('chess','Chirag','chess','Ages 6-8',k=0); full('gymsave','Ganga','gymnastics','Ages 6-8',k=0)
o=coach('p3b','Chitra','drawing'); b=group(o,'Beginners',[1,3]); kids(o,[b],3); prefs(o,weekFrom='text')
o=coach('p4b','Esha','gymnastics'); b=group(o,'Beginners',[2,4]); course(o,b)
o=coach('p7b','Hema','gymnastics'); b=group(o,'Weekend gym',[6,7],'10:00'); course(o,b)
w,b=full('gymown','Gita','gymnastics','Gym Ages 6-8',c=True)
i=coach('gymco','Guna','gymnastics',False); inv=must(w.rpc('create_coach_invite',target_academy=w.ac,batch_id_in=b)); must(i.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')))
json.dump(OUT,open(sys.argv[1],'w')); print(len(OUT))
