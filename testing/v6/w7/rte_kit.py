"""Lane RTE: who may answer the class kit question at the server, and what the database gives a guest or coach of the swimming course. Local services only.
EXPECTED (written first): owner and the class's own coach may answer; admin may read; assistant, other coach's class, other owner, parent, guest may not; no swimming course text to anyone but a library admin."""
import json, sys
from priv_api import U, Anon, sql, nid, must
OUT=[]
def say(*a): t=' '.join(str(x) for x in a); OUT.append(t); print(t)
tag=nid()[:8]; own=U(f'rte-kit-own{tag}@example.test',True); other=U(f'rte-kit-oth{tag}@example.test',True); coach=U(f'rte-kit-coach{tag}@example.test',True); admin=U(f'rte-kit-adm{tag}@example.test',True); anon=Anon()
def academy(u,n):
    a=nid(); sql(f"insert into academies(id,owner_id,name) values('{a}','{u.id}','{n}')") if not sql(f"select 1 from academies where owner_id='{u.id}'") else None
    return sql(f"select id from academies where owner_id='{u.id}'")[0][0]
A=academy(own,'Kit Academy'); B=academy(other,'Other Academy')
def batch(a,n): sql(f"insert into batches(academy_id,name) values('{a}','{n}')"); return sql(f"select id from batches where academy_id='{a}' and name='{n}'")[0][0]
b1,b2,b3=batch(A,'Skating'),batch(A,'Yoga'),batch(B,'Foreign')
cols=[r[0] for r in sql("select column_name||':'||is_nullable from information_schema.columns where table_name='academy_staff'")]; say('staff columns',cols)
json.dump(dict(A=A,B=B,b1=b1,b2=b2,b3=b3,own=own.email,other=other.email,coach=coach.email,admin=admin.email),open('/tmp/claude-0/s/088294314898/scratchpad/rte-kit.json','w'))
sql(f"insert into academy_staff(academy_id,user_id,role,batch_ids,granted_by) values('{A}','{coach.id}','coach',array['{b1}']::uuid[],'{own.id}'),('{A}','{admin.id}','admin','{{}}','{own.id}')")
asst=U(f'rte-kit-as{tag}@example.test',True)
c=dict(r for r in sql("select column_name,data_type from information_schema.columns where table_name='academy_assistants'"))
extra={k:v for k,v in dict(granted_by=f"'{own.id}'",created_by=f"'{own.id}'",batch_ids=f"array['{b1}']::uuid[]",batch_id=f"'{b1}'").items() if k in c}
sql(f"insert into academy_assistants(academy_id,user_id,expires_at{''.join(','+k for k in extra)}) values('{A}','{asst.id}',now()+interval '3 days'{''.join(','+v for v in extra.values())})")
par=U(f'rte-kit-par{tag}@example.test',True)
save=lambda u,b,items,have=True: u.rpc('save_class_kit',target_batch=b,items=items,have_in=have)
rows=lambda: sql(f"select b.name,k.item,k.have,k.answered_by from class_kit k join batches b on b.id=k.batch_id where k.academy_id='{A}' order by 1,2")
who=[('owner',own),('own coach',coach),('admin',admin),('assistant',asst),('other owner',other),('parent/plain account',par),('signed out',anon)]
for n,u in who:
    sql(f"delete from class_kit where academy_id='{A}'"); r=save(u,b1,['helmets']); r2=save(u,b2,['mats'])
    say(n,'| own class',r[0],str((r[1] or {}).get('message','') if isinstance(r[1],dict) else r[1])[:40],'| second class',r2[0],'| stored',[x[:3] for x in rows()])
sql(f"delete from class_kit where academy_id='{A}'"); must(save(own,b1,[' Helmets ','helmets','Wrist Guards'])); must(save(own,b1,['wrist guards'],False)); must(save(own,b2,['yoga mat']))
say('after yes helmets, no guards, mat on other class',[x[:3] for x in rows()])
for n,u in who: r=u.get('class_kit',f'academy_id=eq.{A}&select=batch_id,item,have'); say(n,'reads',r[0],len(r[1]) if isinstance(r[1],list) else str(r[1])[:80])
for n,u in who: r=__import__('priv_api').http('POST','/rest/v1/class_kit',u.tok,dict(batch_id=b1,academy_id=A,item='x',have=True)); r2=__import__('priv_api').http('DELETE',f'/rest/v1/class_kit?academy_id=eq.{A}',u.tok); say(n,'writes table directly',r[0],'deletes',r2[0])
for label,b,i,h in [('empty list',b1,[],True),('html',b1,['<b>'],True),('null have',b1,['mats'],None),('13 items',b1,[f'item {n}' for n in range(13)],True),('phone number words',b1,['call 90000 00001'],True),('other academy class',b3,['mats'],True)]: r=save(own,b,i,h); say('owner sends',label,r[0],str(r[1])[:90])
sql(f"update academy_staff set revoked_at=now() where user_id='{coach.id}'"); say('coach after access ended',save(coach,b1,['helmets'])[0],'reads',len(coach.get('class_kit','select=item')[1]))
say('--- swimming course at the server')
for n,u in [('swimming owner/coach',own),('signed out',anon)]:
    for t in ('library_course','library_course_item','library_course_rule','library_course_release'): r=u.get(t,'select=*&limit=3' if t!='library_course_release' else 'select=course_id,version,content&limit=3'); say(n,t,r[0],json.dumps(r[1])[:110])
    for f,a in [('library_course_get',{'p_id':'course:swimming'}),('library_course_list',{}),('library_course_review',{'p_id':'course:swimming'}),('library_course_check',{'p_id':'course:swimming'}),('library_course_history',{'p_id':'course:swimming'})]: r=u.rpc(f,**a); say(n,f,r[0],json.dumps(r[1])[:110])
open('/tmp/claude-0/s/088294314898/scratchpad/rte-kit.txt','w').write('\n'.join(OUT))
