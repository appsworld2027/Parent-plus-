"""Lane SVC: by the clock through the real API: 60, 500 and 2,000 letters beside 40 and 200 children who all have a spelling: class message, note, private message to a parent of two, month card.
EXPECTED: well inside the 8 seconds a call may take (05-DECISIONS section 19: 400 children, 2,000 letters 4 to 5 seconds); a message that names another child at its end is refused, never let through."""
import svc_run,sys
sys.modules.setdefault('rva_speed_names',None)
from rva_kit import *
src=open('/home/user/Parent-plus-/testing/v6/w7/rva_speed.py',encoding='utf8').read(); exec('\n'.join(l for l in src.split('\n') if l.startswith(('F=','L=','N=','T=','def clock'))))
say('load',open('/proc/loadavg').read().strip(),'| jit',sql('show jit')[0][0],'| statement_timeout for this role',sql("select coalesce(array_to_string(rolconfig,','),'none') from pg_roles where rolname='authenticated'")[0][0])
for n in (40,200):
    O=coach(f'v{n}','Kavita Rao'); b=batch(O,'Beginners'); om=kid(O,'Omkar Das',[b]); r2=kid(O,'Ria Das',[b]); must(spell(O,om,'Omkar Das','devanagari','ओंकार दास')); must(spell(O,r2,'Ria Das','devanagari','रिया दास')); P=parent(O,[(om,'Om'),(r2,'Ria')],f'vp{n}'); l=link(O,om)
    J=json.dumps(N[:n-2]); sql(f"with k as (insert into students(id,academy_id,name,age_years) select gen_random_uuid(),'{O.ac}',x->>0,8 from jsonb_array_elements($j${J}$j$::jsonb) x returning id,name) insert into coach_private.child_spellings(student_id,script,written,name_hash) select k.id,'devanagari',x->>1,coach_private.spelling_name_hash(k.name) from k join (select distinct on (x->>0) x from jsonb_array_elements($j${J}$j$::jsonb) x order by x->>0) y on y.x->>0=k.name")
    say('==',sql(f"select count(*) from students where academy_id='{O.ac}'")[0][0],'children,',sql(f"select cardinality(coach_private.child_names('{O.ac}'))")[0][0],'names to compare')
    for la,z in T.items():
        for m in (60,500,2000):
            y=(z*60)[:m-1].strip()+'.'; free(O); a=[('class message',clock(lambda:say_class(O,b,y)))] if m<2000 else []
            a+=[('note',clock(lambda:note(O,b,[om],y)[1])),('private, parent of two',clock(lambda:O.rpc('send_family_message',target_link=l,body_in=y))),('month card',clock(lambda:O.rpc('approve_child_card',target_academy=O.ac,target_student=om,card_month='2026-12',card_signature='s',card_idea='',card_body=y))),('words to ask',clock(lambda:O.rpc('v6_words_to_ask',target_batch=b,target_student=om,said=y)))]
            sql(f"update family_messages set created_at=created_at-interval '2 hours' where academy_id='{O.ac}'"); say(la,m,'letters',' | '.join(f'{d} {s} s {g}' for d,(s,g) in a))
        y=(z*60)[:1970].strip()+' '+('एड्रियन ने गाया' if la=='Hindi' else 'Adrian sang'); say(la,'2000, another child at the end','note',clock(lambda:note(O,b,[om],y)[1]),'private',clock(lambda:O.rpc('send_family_message',target_link=l,body_in=y)))
say('load',open('/proc/loadavg').read().strip()); save('speed.txt')
