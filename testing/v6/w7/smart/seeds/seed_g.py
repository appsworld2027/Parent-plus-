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
full('idea','Ila','drawing','Ages 6-8')
full('idea2','Isha','craft','Ages 6-8',[1,3,5])
full('none','Nila','drawing','Ages 6-8'); full('ideanew','Ira','drawing','Ages 6-8',[1,2,3,4,5]); sql(f"delete from class_sessions where starts_at<now() and academy_id in ('{ [0] and ''}')") if 0 else None
def weekly(n,name,sub):
    o=coach(n,name,sub); d=int(sql("select extract(isodow from current_date)")[0][0]); b=group(o,'Ages 6-8',[d],'07:00'); kids(o,[b],2)
weekly('week','Wafa','drawing'); weekly('week2','Wini','craft')
full('sing','Sia','singing','Ages 6-8',[1,3]); full('chessw','Chhaya','chess','Ages 6-8',[1,3]); full('badm','Bina','badminton','Evening Group',[2,4]); full('craftd','Deepa','craft','Ages 6-8',[1,2,3,4,5,6,7])
for n in ['ideanew','nonenew']:
    if n=='nonenew': full('nonenew','Noor','drawing','Ages 6-8',[1,2,3,4,5])
    sql(f"delete from class_sessions where starts_at<now() and academy_id=(select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='{OUT[n]['email']}')")
json.dump(OUT,open(sys.argv[1],'w')); print(len(OUT))
