from rtj_kit import *
import rtj_kit as K
s=json.load(open(D+'speed.json')); A=U(s['c']); A.ac=sql(f"select id from academies where owner_id='{A.id}'")[0][0]
def t(f): a=time.time(); r=f(); return round(time.time()-a,2),r
bs=[x[0] for x in sql(f"select id from batches where academy_id='{A.ac}' order by name")]
def ask(l):
    for f,k in(GF[0],GF[3]): say(l,f,[(lambda x:(x[0],x[1][0],str(x[1][1])[:90] if x[1][0]!=200 else ''))(t(lambda:g.rpc(f,**{k:s['t']}))) for _ in range(3)])
ask('3 of 30 classes named after a child:')
for n in(0,10,30):
    for i,b in enumerate(bs): nm=(f'Riya team {i} n{n}' if i<n else f'Set {i} n{n}'); sql(f"update batches set name='{nm}' where id='{b}'")
    ask(f'{n} of 30 classes named after a child:')
B=coach('sm','Asha Verma'); b=[batch(B,f'Riya team {i}') for i in range(8)]; [show(x) for x in b]; [cls(B,x,'2 days') for x in b]
import random; sql(f"insert into students(id,academy_id,name,age_years) select gen_random_uuid(),'{B.ac}','Riya Kid'||n,8 from generate_series(1,60) n"); must(draft(B)); must(publish(B)); s['t']=token(B); ask('60 children, 8 classes all named after a child:')
save('speed2.txt')
