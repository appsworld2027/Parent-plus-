"""Lane RTU, after RTS: every door on the real server: what goes out in silence (S1 lines), what is asked, and the ways around the question by direct calls. Expected written beside each line before the run."""
from rtu_kit import *
from concurrent.futures import ThreadPoolExecutor
T0=time.time()
A=coach('door','Rina Shah'); b=batch(A,'Beginners'); b2=batch(A,'Advanced'); om=kid(A,'Om Patil',[b,b2])
N={n:kid(A,n,[b]) for n in ('Rohan Das','Mira Sen','Kavin','സച്ചിൻ','అరుణ్','সুজিৎ','निशा')}; ish=kid(A,'ईशान',[b]); isha=kid(A,'ईशा',[b])
cls(A,b,'-9 min'); cls(A,b,'1 day'); s2=cls(A,b,'2 days'); s3=cls(A,b,'3 days'); P=parent(A,[(om,'Om')],'dp'); M=parent(A,[(N['Mira Sen'],'Mira')],'dm')
say('== 1. names that go out in silence (expected: refused or asked)')
SIL=[('Rohan Das typed in English','रोहन ने अच्छा गाया'),('Mira Sen typed in English','मीरा ने अच्छा गाया'),('Kavin typed in English','கவின் நன்றாக பாடினான்'),('निशा typed in Hindi','Nisha sang well'),('സച്ചിൻ','സച്ചിന്റെ പാട്ട് നന്നായി'),('అరుణ్','అరుణ్\u200cతో ఆడాము'),('সুজিৎ','সুজিতের গান সুন্দর')]
for c,t in SIL: say('class message | child',c,'|',t,'|',res(say_class(A,b,t)))
say('family of Om reads',reads(P))
for c,t in SIL[:1]+SIL[4:]:
    q,r=note(A,b,[om],t); h=queue(A,q,[om]) if r[0]<300 else r; say('feedback to Om | child',c,'|',t,'| saved',res(r),'| queued',res(h))
    q,r=note(A,b,[om,N['Mira Sen']],t+'।','batch'); h=queue(A,q,[om,N['Mira Sen']]) if r[0]<300 else r; say('group feedback | child',c,'| saved',res(r),'| queued',res(h))
    say('private message to Om’s family | child',c,'|',res(A.rpc('send_family_message',target_link=link(A,om),body_in=t)))
say('family of Om reads feedback',[ (y.get('snapshot') or {}).get('note') or y.get('note') for y in P.get('parent_feedback_handoffs')[1]])
mc=lambda t,k=om: A.rpc('approve_child_card',target_academy=A.ac,target_student=k,card_month='2026-12',card_signature='s',card_idea='',card_body=t)
say('month card of Om with रोहन',res(mc('रोहन के साथ खेला'))); say('month card with Rohanbhai (expected refused, nobody can be asked)',res(mc('Played with Rohanbhai')))
say('== 2. ways around the question'); free(A); L='Rohanbhai sang well'
say('no answer, an older app (expected refused P0409)',res(say_class(A,b,L)))
def fresh(): sql(f"delete from coach_private.name_answers where user_id='{A.id}'"); free(A)
fresh(); say('answer',ordinary(A,L,['Rohanbhai'])); 
for d,t in (('other text','Rohanbhai sang very well'),('two spaces inside','Rohanbhai  sang well'),('other capitals in the text','rohanbhai sang well'),('full stop added','Rohanbhai sang well.')): say('the answer was for another text:',d,'(expected refused)',res(say_class(A,b,t)))
say('spaces around only (expected sent)',res(say_class(A,b,'  '+L+' ')))
Z=coach('zed','Bela Sen'); zb=batch(Z,'Beginners'); zk=kid(Z,'Rohan Roy',[zb]); cls(Z,zb,'1 day')
say('another person, own academy with a Rohan (expected refused)',res(say_class(Z,zb,L)))
fresh(); ordinary(A,'Rohan sang well',['Rohan']); say('“ordinary” for a certain name (expected refused)',res(say_class(A,b,'Rohan sang well')))
fresh(); T2='Rohanbhai and Mirabai sang'; ordinary(A,T2,['Rohanbhai']); say('answer for one of two words (expected refused)',res(say_class(A,b,T2))); ordinary(A,T2,['Mirabai']); say('then the other word alone, as from a second device (expected refused)',res(say_class(A,b,T2))); ordinary(A,T2,['Rohanbhai','Mirabai']); say('both together (expected sent)',res(say_class(A,b,T2)))
fresh(); ordinary(A,L,['Rohanbhai']); sql(f"update coach_private.name_answers set answered_at=now()-interval '11 minutes' where user_id='{A.id}'"); say('after eleven minutes (expected refused)',res(say_class(A,b,L)))
fresh(); T3='Rohanbhai and Zubinbhai sang'; ordinary(A,T3,['Rohanbhai']); kid(A,'Zubin Rao',[b]); say('a child Zubin added after the answer (expected refused)',res(say_class(A,b,T3)))
fresh(); ordinary(A,L,['Rohanbhai']); kid(A,'Rohanbhai Mehta',[b]); say('a child whose name IS the answered word added after it (expected refused, certain)',res(say_class(A,b,L)))
fresh(); T4='Mirabai was a poet'; ordinary(A,T4,['Mirabai']); say('same words to a second class of the same academy (expected sent: the rule asks for the whole academy)',res(say_class(A,b,T4)),res(say_class(A,b2,T4)))
# one person in two academies
X=coach('two','Tara Iyer'); xb=batch(X,'Beginners'); kid(X,'Zubi Rao',[xb]); cls(X,xb,'1 day'); inv=must(A.rpc('create_coach_invite',target_academy=A.ac,batch_id_in=b)); must(X.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')))
T5='Zubinbhai sang well'; ordinary(X,T5,['Zubinbhai']); say('two academies: own academy with a Zubi, answered',res(say_class(X,xb,T5))); free(A); say('two academies: then the same words to a class of the other academy, which has a Zubin (13708: expected refused P0409)',res(say_class(X,b,T5)))
sql(f"delete from coach_private.name_answers where user_id='{X.id}'"); free(A); say('the same without an answer',res(say_class(X,b,T5)))
say('two devices at one moment: both answer and send, 6 times')
A2=login(A.email); A2.ac=A.ac; bad=0
for i in range(6):
    free(A); t=f'Mirabai song number {i}'
    def go(u): ordinary(u,t,['Mirabai']); return res(say_class(u,b2,t))
    with ThreadPoolExecutor(2) as ex: r=list(ex.map(go,(A,A2)))
    bad+=r!=['SENT','SENT']
say('  not sent',bad)
say('== 3. every door with a look-alike: silent refusal without an answer, sent with it'); fresh()
for d,t in (('cancel notice','Class update: Beginners on Thu 25 Dec is cancelled. Reason: Mirabai day'),('move notice','Class update: Beginners moves from Thu 25 Dec to Fri 26 Dec. Mirabai day'),('holiday notice','Holiday: Mirabai Jayanti on Fri 26 Dec. No class.'),('unwell notice','Reminder: Mirabai show')):
    r=res(say_class(A,b,t)); w=A.rpc('v6_words_to_ask',target_batch=b,target_student=None,said=t)[1]; ordinary(A,t,w); say(d,'|',r,'| asks',w,'| after the answer',res(say_class(A,b,t)))
q,r=note(A,b,[om],'Mirabai song learnt'); w=A.rpc('v6_words_to_ask',target_batch=b,target_student=om,said='Mirabai song learnt')[1]; ordinary(A,'Mirabai song learnt',w,om); q2,r2=note(A,b,[om],'Mirabai song learnt'); say('feedback |',res(r),'| asks',w,'| after',res(r2),res(queue(A,q2,[om])))
q,r=note(A,b,[om,isha],'Mirabai group song','batch'); ordinary(A,'Mirabai group song',['Mirabai']); q2,r2=note(A,b,[om,isha],'Mirabai group song','batch'); say('group feedback |',res(r),'| after',res(r2),res(queue(A,q2,[om,isha])))
l=link(A,om); t='Mirabai song for Om'; r=A.rpc('send_family_message',target_link=l,body_in=t); w=A.rpc('v6_message_words_to_ask',target_link=l,said=t)[1]; ordinary(A,t,w,l); say('private message |',res(r),'| asks',w,'| after',res(A.rpc('send_family_message',target_link=l,body_in=t)))
say('two children, one name beginning the other: note to ईशान with ईशानं',res(note(A,b,[ish],'ईशानं मदत केली')[1]),A.rpc('v6_words_to_ask',target_batch=b,target_student=ish,said='ईशानं मदत केली')[1])
C=W(f'rtu-inv{S}@example.test',True); inv=must(A.rpc('create_coach_invite',target_academy=A.ac,batch_id_in=b)); must(C.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')))
t='Mirabai steps were neat'; q,r=note(C,b,[om],t,ac=A.ac); ordinary(C,t,['Mirabai'],om); q2,r2=note(C,b,[om],t,ac=A.ac); say('invited coach saves |',res(r),'| after own answer',res(r2),'| ask owner',res(C.rpc('v6_ask_owner',target_observation=q2)))
say('owner sends it without an answer (expected refused)',res(queue(A,q2,[om]))); ordinary(A,t,['Mirabai'],om); say('owner after own answer (expected sent)',res(queue(A,q2,[om])))
for n in ('Mirabai batch','मीरा की टोली','Miraची बॅच','सचिन वर्ग'):
    x=batch(A,n); A.rpc('add_batch_students',target_academy=A.ac,target_batch=x,student_ids=[om]); cls(A,x,'1 day')
sg=json.dumps([P.rpc('get_parent_today_signals')[1],P.rpc('get_parent_attendance_sessions')[1],reads(P)],ensure_ascii=False); say('class names in what Om’s family gets:',{n:n in sg for n in ('Mirabai batch','मीरा की टोली','Miraची बॅच','सचिन वर्ग')},'| Your class' if 'our class' in sg else '')
json.dump({'c':A.email,'ac':A.ac,'b':b,'b2':b2,'om':om,'mira':N['Mira Sen'],'p':P.email,'inv':C.email,'two':X.email,'other':Z.email,'l':l},open(D+'doors.json','w')); say('seconds',round(time.time()-T0)); save('doors.txt')
