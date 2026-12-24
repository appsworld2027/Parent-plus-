"""Lane RTU: 13711 on the server, 13714 what stays stored, the ways round with other children (second time), S1 a second time in another academy, ordinary use of the limit."""
from rtu_kit import *
A=coach('more','Rina Shah'); b=batch(A,'Beginners'); om=kid(A,'Om Patil',[b]); ish=kid(A,'ईशान',[b]); kid(A,'ईशा',[b]); cls(A,b,'1 day'); P=parent(A,[(om,'Om')],'mp')
for n in ('Krishna Nair','Pranav','Swetha','Rushi','Trupti','Eshwar','Joy Sen','Hriday','Harman'): kid(A,n,[b])
say('== S1 a second time, other names. Expected refused or asked')
for n,t in (('Krishna Nair','கிருஷ்ணா நன்றாக ஆடினான்'),('Pranav','பிரணவ் பாடினான்'),('Swetha','சுவேதா பாடினாள்'),('Rushi','ઋષિએ સરસ ગાયું'),('Trupti','तृप्तीने छान गायले'),('Eshwar','ईश्वर को शाबाश'),('Joy Sen','জয় ভালো গেয়েছে'),('Hriday','हृदय ने गाया')): free(A); say('child',n,'|',t,'|',res(say_class(A,b,t)))
say('family of Om reads',reads(P))
say('== 13711: note for ईशान beside ईशा'); t='ईशानं छान चित्र काढलं'; say('unanswered (expected refused)',res(note(A,b,[ish],t)[1]),'asks',A.rpc('v6_words_to_ask',target_batch=b,target_student=ish,said=t)[1]); ordinary(A,t,['ईशानं'],ish); q,r=note(A,b,[ish],t); say('answered: no other child (expected sent)',res(r)); say('the same answer for Om (expected refused)',res(note(A,b,[om],t)[1])); say('and as a class message (expected refused)',res(say_class(A,b,t)))
say('== ways round, another child'); L='Harmanji sang well'; free(A)
say('no answer',res(say_class(A,b,L))); ordinary(A,L,['Harmanji'],om); say('answer given for a family, sent to a class (expected refused)',res(say_class(A,b,L))); say('and to that family (expected sent)',res(note(A,b,[om],L)[1])); say('to the other family (expected refused)',res(note(A,b,[ish],L)[1])); say('private message to the first family with the answer for the child (expected refused, other recipient)',res(A.rpc('send_family_message',target_link=link(A,om),body_in=L)))
say('one million: 200 words answered in one go incl. a certain name',res(ordinary(A,'Harman sang',['Harman']+['x']*150)),res(say_class(A,b,'Harman sang')))
say('== 13714: stored rows'); n=lambda: sql(f"select count(*) from coach_private.name_answers where user_id='{A.id}'")[0][0]
B=coach('mor2','Bela Sen'); bb=batch(B,'Beginners'); say('rows of this coach',n()); sql(f"update coach_private.name_answers set answered_at=now()-interval '11 minutes' where user_id='{A.id}'"); ordinary(B,'some words',['words']); say('eleven minutes old, after another coach answers (expected 0)',n())
say('rows older than ten minutes of anybody',sql("select count(*) from coach_private.name_answers where answered_at<now()-interval '10 minutes'")[0][0],'| question rows',sql("select count(*) from coach_private.name_questions where asked_at<now()-interval '10 minutes'")[0][0],'| job that clears them when nobody answers',sql("select count(*) from pg_proc where prosrc ~ 'name_answers' and proname !~ 'ordinary_words|assert_names'")[0][0])
ordinary(A,L,['Harmanji']); say('a row',sql(f"select row_to_json(a) from coach_private.name_answers a where user_id='{A.id}' limit 1")); say('read by the API as the coach',http('GET','/rest/v1/name_answers?select=*',A.tok)[0],http('GET','/rest/v1/name_questions?select=*',A.tok)[0],http('GET','/rest/v1/name_answers?select=*',A.tok,None,{'Accept-Profile':'coach_private'})[0])
say('== the limit in ordinary use: an invited coach, 20 notes in ten minutes'); C=W(f'rtu-use{S}@example.test',True); inv=must(A.rpc('create_coach_invite',target_academy=A.ac,batch_id_in=b)); must(C.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')))
for per in (1,2):
    sql(f"delete from coach_private.name_questions where user_id='{C.id}'"); out=[]
    for i in range(20):
        t=f'Practice number {i} {per} went well'
        for _ in range(per): r=C.rpc('v6_words_to_ask',target_batch=b,target_student=om,said=t)[0]
        out.append((r,res(note(C,b,[om],t,ac=A.ac)[1])))
    say(per,'question(s) for each note: note saved',sum(x[1]=='SENT' for x in out),'of 20; words answered',sum(x[0]==200 for x in out),'of 20')
sql(f"delete from coach_private.name_questions where user_id='{C.id}'")
for i in range(30): C.rpc('v6_words_to_ask',target_batch=b,target_student=om,said='hello')
t='Krishnaji visited us'; say('past the limit the coach writes a look-alike | words',res(C.rpc('v6_words_to_ask',target_batch=b,target_student=om,said=t)),'| note',res(note(C,b,[om],t,ac=A.ac)[1]))
save('more-real.txt')
