"""Lane RVA: who may save and read a spelling; wrong values; a second saver; two at one moment; left, back, moved, deleted. EXPECTED beside each line."""
import sys
if 'copy' in sys.argv: import rva_db
from rva_kit import *
import threading
O=coach('who','Kavita Rao'); b=batch(O,'Beginners'); b2=batch(O,'Evening'); A=kid(O,'Adrian',[b]); K=kid(O,'Karen',[b2]); P=parent(O,[(A,'Adrian')],'wp')
X=coach('oth','Asha Rao'); xb=batch(X,'Art'); xk=kid(X,'Leon',[xb]); C1=staff(O,b,'c1'); C2=staff(O,b2,'c2'); AD=staff(O,b,'ad',True); R=staff(O,b,'rm'); sql(f"update academy_staff set revoked_at=now() where user_id='{R.id}'")
AS=staff(O,b,'as'); roles=sql("select pg_get_constraintdef(oid) from pg_constraint where conrelid='public.academy_staff'::regclass and pg_get_constraintdef(oid) like '%role%'"); say('roles of the staff table',roles)
try: sql(f"update academy_staff set role='assistant' where user_id='{AS.id}'")
except RuntimeError as e: say('no assistant role in the table'); 
W_=[('owner',O),('admin',AD),('coach of the class',C1),('coach of another class',C2),('coach of another academy',X),('parent',P),('removed coach',R),('assistant',AS),('guest',g)]
read=lambda c: c.rpc('v6_child_spellings',target_academy=O.ac)
must(spell(O,K,'Karen','devanagari','कैरेन'))
for n,c in W_: say(n,'| saves Adrian',res(spell(c,A,'Adrian','devanagari','एड्रियन')),'| Karen',res(spell(c,K,'Karen','gujarati','કેરન')),'| wrong name given',res(spell(c,A,'Leon','devanagari','लियोन')),'| reads',(lambda r: TXT(r).replace(A,'ADRIAN').replace(K,'KAREN') if r[0]<300 else res(r))(read(c)))
for n,c in W_: say(n,'| table directly',[c.get(t)[0] for t in ('child_spellings',)], '| private function', res(c.rpc('child_names',target_academy=O.ac)),'| rename right',res(c.rpc('v6_rename_student',target_student=K,was='nobody',new_name='Karen')))
say('== overwriting the owner'); must(spell(O,A,'Adrian','devanagari','एड्रियन')); say('invited coach changes it',res(spell(C1,A,'Adrian','devanagari','अदिति')),'| owner reads',[x for x in read(O)[1]['said'] if x['student']==A],'| skip over it',res(spell(C1,A,'Adrian','devanagari',None)),[x for x in read(O)[1]['said'] if x['student']==A],'| trace',sql(f"select written_by='{C1.id}',written_at is not null from coach_private.child_spellings where student_id='{A}' and script='devanagari'"))
say('== values (expected refused 22023 unless said)')
V=[('digits','devanagari','एड्रियन1'),('own digits','devanagari','एड्रियन१'),('1 letter','devanagari','ए'),('60 letters: saved','devanagari','क'*60),('61','devanagari','क'*61),('markup','latin','<b>Adrian</b>'),('Latin in Devanagari','devanagari','Adrian'),('mixed','devanagari','एड्रियन Adrian'),('Cyrillic а as Latin','latin','Аdrian'),('Greek','latin','Ανna'),('zero width space','devanagari','एड्\u200bरियन'),('soft hyphen','devanagari','एड्\u00adरियन'),('right to left mark','devanagari','एड्\u202eरियन'),('joiner: saved','devanagari','एड्\u200dरियन'),('only marks','devanagari','्््'),('only joiners','devanagari','\u200d\u200d\u200d'),('empty','devanagari',''),('spaces','devanagari','   '),('emoji','devanagari','एड्रियन😀'),('new line','devanagari','एड्\nरियन'),('no such script','klingon','abc'),('danda','devanagari','एड्रियन।'),('quote','latin',"O'Brien'); drop table x--"),('comma, two names','devanagari','जॉन, मीरा'),('two endings only','devanagari','ने को'),('dots only behind','devanagari','क. ख. ग.')]
for n,sc,w in V: r=spell(O,A,'Adrian',sc,w); say(n,ascii(w)[:40],'|',res(r)); 
say('null script',res(spell(O,A,'Adrian',None,'एड्रियन')),'| null name',res(spell(O,A,None,'devanagari','एड्रियन')),'| no such child',res(spell(O,nid(),'x','devanagari','एड्रियन')))
say('== a spelling that counts for nothing: saved, then the message'); 
for w,t in (('ने को','ने को आज अच्छा गाया'),('की की','की की ने गाया'),('को','को ने गाया'),('र.व. ने','र.व. ने गाया')): say(w,res(spell(O,A,'Adrian','devanagari',w)),'|',res(say_class(O,b,t))); free(O)
say('== corrected name, retry'); must(spell(O,A,'Adrian','devanagari','एड्रियन')); say('class message (expected refused)',res(say_class(O,b,'एड्रियन ने गाया'))); must(O.rpc('v6_rename_student',target_student=A,was='Adrian',new_name='Adriaan')); say('told after the correction',[x for x in read(O)[1]['said'] if x['student']==A],'| late save for the old name (expected P0409)',res(spell(O,A,'Adrian','devanagari','एड्रियन'))); must(O.rpc('v6_rename_student',target_student=A,was='Adriaan',new_name='Adrian')); say('back to the first name: counts again?',[x['written'] for x in read(O)[1]['said'] if x['student']==A])
say('== two at one moment'); rs=[]
def t(c,w): rs.append(res(spell(c,A,'Adrian','devanagari',w)))
if 'copy' in sys.argv:
    dbs=[rva_db.Psql() for _ in range(2)]
    th=[threading.Thread(target=lambda c=c,w=w,d=d: rs.append(res(rva_db.rpc(c.id,'v6_save_child_spelling',dict(target_student=A,was='Adrian',script_in='devanagari',written_in=w),d)))) for c,w,d in ((O,'एड्रियन',dbs[0]),(C1,'एड्रीयन',dbs[1]))]
else: th=[threading.Thread(target=t,args=x) for x in ((O,'एड्रियन'),(C1,'एड्रीयन'))]
[x.start() for x in th]; [x.join() for x in th]; say(rs,sql(f"select count(*),min(written) from coach_private.child_spellings where student_id='{A}' and script='devanagari'"))
say('== moved, left, back, deleted'); must(spell(O,A,'Adrian','devanagari','एड्रियन')); free(O)
ask=lambda: res(say_class(O,b2,'एड्रियन ने गाया')); sees=lambda c: any(x['student']==A for x in (read(c)[1] or {}).get('said',[]))
say('in the first class; message to the other class',ask(),'| reads: coach 1',sees(C1),'coach 2',sees(C2)); today=sql("select (now() at time zone 'Asia/Kolkata')::date")[0][0]
say('add to the second',res(O.rpc('add_batch_students',target_academy=O.ac,target_batch=b2,student_ids=[A]))); sql(f"update enrolments set starts_on=starts_on-9 where student_id='{A}'"); say('taken from the first',res(O.rpc('end_enrolment',target_student=A,target_batch=b,end_date=today))); sql(f"update enrolments set ends_on=ends_on-1 where student_id='{A}' and batch_id='{b}'"); say('moved: coach 1',sees(C1),'coach 2',sees(C2),'| message',ask())
r=O.rpc('archive_student',target_student=A); say('archive',res(r)); 
if r[0]>=300: sql(f"update students set archived_at=now() where id='{A}'")
say('left: owner still reads',sees(O),'coach 2',sees(C2),'| message (expected refused, he has left)',ask(),'| save for one who left',res(spell(O,A,'Adrian','devanagari','एड्रियन')))
sql(f"update students set archived_at=null where id='{A}'"); say('back: message',ask(),'| owner reads',sees(O))
say('delete with the child: only read from the table definition',sql("select pg_get_constraintdef(oid) from pg_constraint where conrelid='coach_private.child_spellings'::regclass and contype='f'"))
save('who-copy.txt' if 'copy' in sys.argv else 'who-real.txt')
