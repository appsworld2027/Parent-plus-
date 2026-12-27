"""Lane RTS: what the new functions give away, who may call them, what is stored, class names families read, speed on the real server."""
from rts_kit import *
from priv_api import Anon
v=json.load(open(D+'doors.json')); A=login(v['c']); P=login(v['p']); Z=login(v['other']); C=login(v['inv']); X=login(v['two']); b,b2,om,l=v['b'],v['b2'],v['om'],v['l']; G=Anon()
R=W(f'rts-rem{S}@example.test',True); inv=must(A.rpc('create_coach_invite',target_academy=A.ac if hasattr(A,'ac') else v['ac'],batch_id_in=b)); must(R.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token'))); say('coach before removal',R.rpc('v6_words_to_ask',target_batch=b,target_student=None,said='Mirabai')[:2])
sql(f"update academy_staff set revoked_at=now() where user_id='{R.id}'") if sql("select 1 from information_schema.columns where table_name='academy_staff' and column_name='revoked_at'") else sql(f"delete from academy_staff where user_id='{R.id}'")
AS=W(f'rts-ass{S}@example.test',True); inv=must(A.rpc('create_assistant_invite',target_academy=v['ac'],batch_ids=[b])); say('assistant joins',AS.rpc('redeem_assistant_invite',invite_token=inv.get('token') or inv.get('invite_token') if isinstance(inv,dict) else inv)[0])
who={'owner':A,'invited coach of this class':C,'invited coach (other academy’s owner)':X,'removed coach':R,'assistant':AS,'second academy':Z,'parent of Om':P,'guest':G}
say('== who may ask'); sh=lambda r: f"{r[0]} {json.dumps(r[1],ensure_ascii=False)[:120]}"
for n,u in who.items():
    say(n,'| words, his class',sh(u.rpc('v6_words_to_ask',target_batch=b,target_student=None,said='Mirabai')),'| the other class',sh(u.rpc('v6_words_to_ask',target_batch=b2,target_student=None,said='Mirabai')),'| private conversation',sh(u.rpc('v6_message_words_to_ask',target_link=l,said='Mirabai')),'| gives an answer',sh(u.rpc('v6_ordinary_words',said='x Mirabai',words=['Mirabai'])))
say('child of another class: invited coach asks for a child not in the class named',sh(C.rpc('v6_words_to_ask',target_batch=b,target_student=nid(),said='Mirabai')))
say('invited coach asks with no class',sh(C.rpc('v6_words_to_ask',target_batch=None,target_student=None,said='Mirabai')))
say('== how much an invited coach can read out of it'); must(A.rpc('save_student',target_academy=v['ac'],target_student=nid(),student_name='Zarina Qazi',age_years=8,guardian_name='G',guardian_email='',guardian_phone='+919800000001',batch_ids=[b2]))
D1='Aarav Vihaan Zoya Mira Kabir Rohan Zarina Farhan Imran Neel Yash Dhruv Kiaan Zara Simran Harpreet Kavin Nisha Pooja Tanvi Riya Navya Sara Myra Diya Kavya Om Zubin Rohit Ishaan'.split()
say('students the invited coach sees himself',sorted(x['name'] for x in (C.get('students',f"academy_id=eq.{v['ac']}&select=name")[1] or [])))
say('one call with 30 common names, each with two letters more',C.rpc('v6_words_to_ask',target_batch=b,target_student=None,said='. '.join(n+'qz' for n in D1)),'(Zarina is only in the other class)')
i=time.time(); say('ten calls in a row',[C.rpc('v6_words_to_ask',target_batch=b,target_student=None,said='. '.join(n+'qz' for n in D1)*1)[0] for _ in range(10)],round(time.time()-i,1),'s')
say('== what is stored')
for n,u in who.items():
    if n in ('owner','second academy','parent of Om','guest'): say(n,'| table by the API',sh(u.get('name_answers')),'| other schema',sh(http('GET','/rest/v1/name_answers?select=*',u.tok,None,{'Accept-Profile':'coach_private'})),'| inner function',sh(http('POST','/rest/v1/rpc/name_check',u.tok,{'said':'Mira','others':['Mira']},{'Content-Profile':'coach_private'})))
say('a row',sql(f"select row_to_json(a) from coach_private.name_answers a where user_id='{A.id}' limit 1")); say('rows holding a readable word',sql("select count(*) from coach_private.name_answers where text_hash !~ '^[0-9a-f]{64}$' or exists(select 1 from unnest(word_hashes) w where w !~ '^[0-9a-f]{64}$')"))
say('role authenticated on the table',sql("select has_table_privilege('authenticated','coach_private.name_answers','select'),has_table_privilege('anon','coach_private.name_answers','select')"))
say('checks of what is sent as an answer',[sh(A.rpc('v6_ordinary_words',said=t,words=w)) for t,w in (('',['a']),('a',[]),('a',['x']*201),('a'*20001,['x']),('a',[None]),('a',['x'*201]))])
say('== class names the family of Om reads (each class sends one message)')
for n in ('Mirabai batch','मीरा की टोली','Miraची बॅच','Beginners two'):
    x=sql(f"select id from batches where academy_id='{v['ac']}' and name='{n}'"); x=x[0][0] if x else None
    if not x: x=nid(); must(http('POST','/rest/v1/batches',A.tok,{'id':x,'academy_id':v['ac'],'name':n,'show_on_page':False,'monthly_fee_paise':100000})); A.rpc('add_batch_students',target_academy=v['ac'],target_batch=x,student_ids=[om])
    r=A.rpc('send_batch_announcement',target_batch=x,message=f'Hello {len(n)}',key_in=nid()); y=[a for a in P.rpc('get_parent_announcements')[1] if a['body']==f'Hello {len(n)}']; say(n,'|',res(r),'| the family reads',[a.get('class_name') or a.get('batch_name') or a for a in y])
say('== speed, 200 children'); B=coach('fast','Asha Verma'); q=batch(B,'Beginners'); cls(B,q,'1 day'); o=kid(B,'Om Patel',[q])
F='Aarav Vihaan Aditya Arjun Sai Reyansh Krishna Ishaan Rohan Kavya Ananya Diya Aadhya Myra Sara Navya Riya Tanvi Nisha Pooja'.split(); LA='Patil Sharma Verma Iyer Menon Khan Singh Gupta Joshi Kulkarni'.split(); DV='आरव विहान रोहन काव्या अनन्या दिया मायरा सारा रिया नील'.split()
nm=[(F[i%20]+' '+LA[i%10]) if i%2 else DV[i//2%10]+' '+['पाटील','शर्मा','जोशी'][i%3] for i in range(199)]; sql(f"insert into students(id,academy_id,name,age_years) select gen_random_uuid(),'{B.ac}',n,8 from unnest(array[{','.join(chr(39)+n+chr(39) for n in nm)}]) n")
en='The hall is being painted, so we meet in the garden this week. Kindly bring a towel and a bottle. We tried forward rolls and cartwheels. '; hi='कल की कक्षा बगीचे में होगी. कृपया समय पर आएँ. सब बच्चों ने पहेली पूरी की. '; ta='நாளைய வகுப்பு தோட்டத்தில் நடக்கும். மழை பெய்யலாம், குடை கொண்டு வாருங்கள். '
def t(f): a=time.time(); r=f(); return round(time.time()-a,2),r[0],(r[1] if r[0]>=300 else (r[1] if isinstance(r[1],list) and r[1] and isinstance(r[1][0],str) else ''))
for n,z in (('English',en),('Hindi',hi),('Tamil',ta)):
    x=(z*40)[:2000]; say(n,'2000 letters | words to ask',[t(lambda:B.rpc('v6_words_to_ask',target_batch=q,target_student=None,said=x)) for _ in range(3)],'| save a note',[t(lambda:note(B,q,[o],x+str(k))[1]) for k in range(2)],'| 500 letters to a class',t(lambda:say_class(B,q,x[:490])))
save('away.txt')
