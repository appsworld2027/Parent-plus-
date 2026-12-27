"""Lane RTU: on the real server. 1 the names of the wide list that go out in silence, seen by another family. 2 ordinary words refused with no way to answer. 3 the limit on v6_words_to_ask: guessing and ordinary use. 4 class names with a list in English, month card. 5 speed. Expected beside each line."""
from rtu_kit import *
A=coach('real','Rina Shah'); b=batch(A,'Beginners'); b2=batch(A,'Advanced'); om=kid(A,'Om Patil',[b,b2]); cls(A,b,'1 day'); cls(A,b,'-9 min'); cls(A,b2,'1 day'); P=parent(A,[(om,'Om')],'rp')
L=[('Rutuja','ऋतुजा ने अच्छा गाया'),('Krunal','કૃણાલે સરસ દોર્યું'),('Esha','ईशाने छान गायले'),('Priya','பிரியா நன்றாக பாடினாள்'),('Lakshmi','லட்சுமி நன்றாக ஆடினாள்'),('Eshaan','ईशान को शाबाश'),('Mrunal','मृणालला शाबास'),('Trupti','तृप्तीचे चित्र छान'),('ऋषी','Rushi sang well'),('કૃપા','Krupa danced well'),('প্রজ্ঞা','Pragna sang well'),('Meenakshi','மீனாட்சி பாடினாள்'),('Yusuf','یوسف نے اچھا گایا'),('ज्योत्स्ना','ज्योत्सना ने अच्छा नाचा'),('عائشہ','आयशा ने अच्छा गाया'),('Neha Rai','राय ने अच्छा गाया')]
for n in dict.fromkeys(n for n,_ in L): kid(A,n,[b])
say('== 1. expected for every line: refused or asked')
for n,t in L[:7]+L[13:]:
    free(A); say('class message | child',n,'|',t,'|',res(say_class(A,b,t)))
say('family of Om reads',reads(P))
Y=[]
for n,t in L[:4]:
    q,r=note(A,b,[om],t); h=queue(A,q,[om]) if r[0]<300 else r; say('feedback to Om | child',n,'| saved',res(r),'| sent',res(h),'| private message',res(A.rpc('send_family_message',target_link=link(A,om),body_in=t)))
say('family of Om reads feedback',[ (y.get('snapshot') or {}).get('note') or y.get('note') for y in P.get('parent_feedback_handoffs')[1]])
mc=lambda t: A.rpc('approve_child_card',target_academy=A.ac,target_student=om,card_month='2026-12',card_signature='s',card_idea='',card_body=t)
say('month card of Om | child Rutuja |',res(mc('ऋतुजा के साथ नाचा'))); say('month card, found by the rule (expected refused) |',res(mc('रोहन के साथ खेला')) if False else res(mc('नेहा के साथ नाचा')))
say('== 2. ordinary words, after every answer the app can give. Expected SENT')
D=coach('ordi','Asha Rao'); w=batch(D,'Beginners'); cls(D,w,'1 day')
O=[('தேவ்','அடுத்த மாதம் முதல் காலணிகள் தேவை','needed'),('हरि','हरी सब्ज़ी खाना ज़रूरी है','green'),('மலர்','வண்ண மலர்கள் வரைந்தோம்','flowers'),('वीर','वीरों की कहानी सुनी','heroes'),('भाव','गीत की भावना समझो','feeling'),('Ray Pinto','Draw the rays of the sun','rays'),('Angel Roy','The angels wear white','angels'),('Pearl Dias','Paint the pearls white','pearls'),('कल्प','अपनी कल्पना से चित्र बनाओ','imagination'),('हंस','खुलकर हंसना भी कसरत है','laugh'),('મન','મનથી ગાઓ','from the heart'),('দীপা','দীপাবলি উৎসব','Diwali')]
for n,t,k in O:
    x=kid(D,n,[w]); free(D); a=D.rpc('v6_words_to_ask',target_batch=w,target_student=None,said=t)[1]; ordinary(D,t,a or [z for z in t.split()]); say('child',n,'|',t,'|',k,'| asks',a,'| after the answer',res(say_class(D,w,t)))
say('== 3. invited coach'); C=W(f'rtu-lim{S}@example.test',True); inv=must(A.rpc('create_coach_invite',target_academy=A.ac,batch_id_in=b)); must(C.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')))
for n in ('Zarina Qazi','Farhan','Kiaan','Simran'): kid(A,n,[b2])
ask=lambda t,s=None: C.rpc('v6_words_to_ask',target_batch=b,target_student=s,said=t); G='Aarav Vihaan Zoya Kabir Rohan Zarina Farhan Imran Neel Yash Dhruv Kiaan Zara Simran Harpreet Kavin Nisha Pooja Tanvi Navya Sara Myra Diya Kavya Zubin Rohit Tejas Veda Arush Ved'.split()
say('all 30 guesses in one call (expected null, more than 5?)',ask('. '.join(n+'qz' for n in G))); say('30 guesses in 5 calls of 6',[ask('. '.join(n+'qz' for n in G[i:i+6]))[1] for i in range(0,30,6)],'| in the other class only: Zarina Farhan Kiaan Simran')
say('1001 letters',res(ask('a'*1001))); r=[ask(f'hello {i}')[0] for i in range(30)]; say('further calls until the limit',r.count(200),'then',r[-1],res(ask('hello')))
say('at the limit: a plain message of the invited coach (expected saved)',res(note(C,b,[om],'Om danced well',ac=A.ac)[1])); t='Rutujaben song'; say('at the limit: a look-alike, unanswered',res(note(C,b,[om],t,ac=A.ac)[1])); ordinary(C,t,['Rutujaben'],om); say('at the limit: a look-alike, answered',res(note(C,b,[om],t,ac=A.ac)[1]))
sql(f"update coach_private.name_questions set asked_at=now()-interval '11 minutes' where user_id='{C.id}'"); say('eleven minutes later',res(ask('hello'))); say('how many guesses in a day: 30 calls x 144 windows x ~140 words of 7 letters =',30*144*140)
say('the owner, 40 calls (expected no limit)',[A.rpc('v6_words_to_ask',target_batch=b,target_student=None,said='hello')[0] for _ in range(40)].count(200))
say('gives a full name or a word not in the text?',ask('Zarinaqz and Farhanqz')[1]); say('a child of the other class as the target (expected refused)',res(ask('x',sql(f"select id from students where academy_id='{A.ac}' and name='Farhan'")[0][0])))
say('certain name asked for (expected empty: does an empty answer tell?)',ask('Zarina sang')[1],'| an unknown name',ask('Mortimer sang')[1])
say('certain name of the other class sent in a note of the invited coach',res(note(C,b,[om],'Zarina sang',ac=A.ac)[1]),'| unknown name',res(note(C,b,[om],'Mortimer sang',ac=A.ac)[1]))
say('== 4. class names that Om’s family reads, list in English (expected “your class” or Your class)')
kid(A,'Mira Sen',[b]); kid(A,'Rohan Das',[b])
for n in ('मीरा की टोली','रोहन वर्ग','Rutuja batch','ऋतुजा वर्ग','ईशा गट','பிரியா வகுப்பு','Advanced'):
    f=sql(f"select coach_private.class_name_for_families('{A.ac}',$q${n}$q$)")[0][0]; say(n,'->',f)
x=batch(A,'ऋतुजा वर्ग'); A.rpc('add_batch_students',target_academy=A.ac,target_batch=x,student_ids=[om]); cls(A,x,'1 day'); free(A); say_class(A,x,'Hello all'); say('what the family really gets',[ {k:v for k,v in y.items() if 'name' in k} for y in P.rpc('get_parent_announcements')[1] if y['body']=='Hello all'])
say('== 5. speed, 200 children, both scripts'); B=coach('fast','Asha Verma'); q=batch(B,'Beginners'); cls(B,q,'1 day'); o=kid(B,'Om Patel',[q])
F='Aarav Vihaan Aditya Arjun Sai Reyansh Krishna Ishaan Rohan Kavya Ananya Diya Aadhya Myra Sara Navya Riya Tanvi Nisha Pooja'.split(); LA='Patil Sharma Verma Iyer Menon Khan Singh Gupta Joshi Kulkarni'.split(); DV='आरव विहान रोहन काव्या अनन्या दिया मायरा सारा रिया नील'.split()
nm=[(F[i%20]+' '+LA[i%10]) if i%2 else DV[i//2%10]+' '+['पाटील','शर्मा','जोशी'][i%3] for i in range(199)]; sql(f"insert into students(id,academy_id,name,age_years) select gen_random_uuid(),'{B.ac}',n,8 from unnest(array[{','.join(chr(39)+n+chr(39) for n in nm)}]) n")
en='The hall is being painted, so we meet in the garden this week. Kindly bring a towel and a bottle. '; hi='कल की कक्षा बगीचे में होगी. कृपया समय पर आएँ. सब बच्चों ने पहेली पूरी की. '; ta='நாளைய வகுப்பு தோட்டத்தில் நடக்கும். மழை பெய்யலாம், குடை கொண்டு வாருங்கள். '; nb=['Rohanbhai Miraji. ','Meet Kavyaben. ']
def tm(f): a=time.time(); r=f(); return round(time.time()-a,2),r[0]
for n,z in (('English',en),('Hindi',hi),('Tamil',ta),('English and Hindi',en+hi),('all three',en+hi+ta),('with look-alikes',en+nb[0]+hi+nb[1])):
    y=(z*40)[:2000]; say(n,'2000 letters | words to ask',[tm(lambda:B.rpc('v6_words_to_ask',target_batch=q,target_student=None,said=y)) for _ in range(3)],'| save a note',[tm(lambda:note(B,q,[o],y[:-2]+str(k))[1]) for k in range(2)],'| 490 letters to a class',tm(lambda:say_class(B,q,y[:490])))
json.dump({'c':A.email,'p':P.email,'o':D.email,'i':C.email},open(D_+'real.json','w')) if False else None; save('real.txt')
