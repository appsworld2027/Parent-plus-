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

# Empty places: owners without students, and without classes; the type corrected in Settings (coach_persona.prefs.coachType) or from facts.
for n,t in [('e_home','home_tutor'),('e_part','part_time'),('e_acad','academy_owner'),('e_ind','independent')]:
    o=coach(n,'Tara','chess'); prefs(o,coachType=t); 
o=coach('e_new','Tina','chess'); group(o,'Ages 6-8',[1,3])
o=coach('e_time','Tulsi','chess'); group(o,'Ages 6-8',[1,3]); prefs(o,weekFrom='text')
json.dump(OUT,open(sys.argv[1],'w')); print(len(OUT))
