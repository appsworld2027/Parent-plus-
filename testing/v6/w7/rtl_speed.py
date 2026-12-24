"""Lane RTL: QA-DEF-13542: 500 children, 30 classes named after children among them, in seconds; then plan names."""
from rtl_kit import *
import random
def t(f): a=time.time(); r=f(); return round(time.time()-a,2),r
random.seed(5); FI='Aarav Vihaan Aditya Arjun Sai Reyansh Krishna Ishaan Rohan Kavya Ananya Diya Aadhya Myra Sara Navya Riya Tanvi Nisha Pooja Neel Yash Dhruv Kiaan Zara Farhan Imran Simran Harpreet Gurnoor'.split(); LA='Patil Sharma Verma Iyer Menon Khan Singh Gupta Joshi Kulkarni Nair Reddy Das Bose Shah Mehta Pillai Naidu Chopra Bhat'.split(); DV='आरव विहान रोहन काव्या अनन्या दिया मायरा सारा रिया नील'.split()
A=coach('sp','Asha Verma'); bs=[batch(A,f'Group {i+1} evening') for i in range(27)]+[batch(A,'Riya and friends'),batch(A,'आरवची टोळी'),batch(A,'Mira mornings')]; [show(b) for b in bs]
for i,b in enumerate(bs): cls(A,b,f'{i%10+1} days')
names=[(random.choice(FI)+' '+random.choice(LA)+(' '+random.choice(LA) if i%3==0 else '')) if i%8 else random.choice(DV)+' '+random.choice(['पाटील','शर्मा','जोशी']) for i in range(499)]
sql("begin; alter table students disable trigger user; "+f"insert into students(id,academy_id,name,age_years) select gen_random_uuid(),'{A.ac}',n,8 from unnest(array[{','.join(chr(39)+n+chr(39) for n in names)}]) n; alter table students enable trigger user; commit") if False else sql(f"insert into students(id,academy_id,name,age_years) select gen_random_uuid(),'{A.ac}',n,8 from unnest(array[{','.join(chr(39)+n+chr(39) for n in names)}]) n")
om=kid(A,'Om Patel',[bs[0]]); say('children',sql(f"select count(*) from students where academy_id='{A.ac}'")[0][0],'classes',len(bs)); sql(f"insert into enrolments(academy_id,student_id,batch_id,starts_on) select '{A.ac}',s.id,'{bs[0]}',current_date-9 from students s where s.academy_id='{A.ac}' and s.id<>'{om}' limit 40")
P=parent(A,[(om,'Om')],'sq')
must(draft(A,experience='Ten years of patient teaching in small groups, with crayons, paints and clay.',qualifications='Diploma in fine art'))
for i in range(3):
    s,r=t(lambda:publish(A)); say('publish',s,'s',r[0],(r[1] or {}).get('published') if isinstance(r[1],dict) else r[1])
tk=token(A)
for i in range(3):
    for f,k in GF[:4]: s,r=t(lambda:g.rpc(f,**{k:tk})); say(f'guest {f}',s,'s',r[0])
r=guest(tk); say('left readable',[x['name'] for x in r['get_page_batches_by_ref'][1] if not x['name'].startswith('Group')])
for i in range(3): s,r=t(lambda:A.rpc('send_batch_announcement',target_batch=bs[0],message=f'Bring blue paper and two brushes on day {i}. Class starts at five as always, thank you.',key_in=nid())); say('class message',s,'s',r[0],r[1] if r[0]>=300 else '')
l=sql(f"select id from parent_coach_links where academy_id='{A.ac}'")[0][0]
for i in range(2): s,r=t(lambda:A.rpc('send_family_message',target_link=l,body_in=f'Om was calm and painted well {i}')); say('private message',s,'s',r[0],r[1] if r[0]>=300 else '')
ids=[x[0] for x in sql(f"select student_id from enrolments where batch_id='{bs[0]}'")]
s,r=t(lambda:A.rpc('publish_teaching_path',target_batch=bs[0],new_stages=[{'name':f'Week {i}','when':f'Week {i}','acts':['Paint two blue kites','Mix a green'],'signs':['Mixes a colour']} for i in range(1,5)])); say('plan',s,'s',r[0])
s,r=t(lambda:kid(A,'Pari Shetty',[bs[1]])); say('add a child with the page published',s,'s'); s,r=t(lambda:P.rpc('get_parent_today_signals')); say('family reads',s,'s',r[0]); s,r=t(lambda:P.rpc('get_parent_announcements')); say('family reads messages',s,'s',r[0])
# the same checks again on published pages, as the SQL does when it is applied
s,r=t(lambda:sql(f"begin; select coach_private.recheck_published_page('{A.id}',coach_private.learner_tokens('{A.id}')); rollback")); say('page checked again (500 children)',s,'s',r)
json.dump({'c':A.email,'t':tk},open(D+'speed.json','w')); 
for l,st in (('names a child (नील beside नीलसाठी)','नीलसाठी चित्र'),('names a child','रोहनची नौका'),('harmless','Paint two boats')): r=A.rpc('publish_teaching_path',target_batch=bs[1],new_stages=[{'name':'Week 1','when':'Week 1','acts':[st,'Mix a green'],'signs':['Mixes a colour']}]); say('plan step',l,'|',st,'|',r[0],r[1].get('message') if r[0]>=300 else '')
save('speed.txt')
