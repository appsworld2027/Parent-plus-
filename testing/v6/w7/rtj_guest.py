"""Lane RTJ 1 and 3: what a guest reads, page published before and after the child is added or renamed."""
from rtj_kit import *
BAD=[('कबीर','कबीरकी कक्षा'),('मीरा','मीराचा वर्ग'),('Anne-Marie Roy','Annemarie group'),('Kabir Rao','Kabir and Mira 5pm'),('Zoë Khan','Zoes team'),('கவின்','கவினின் வகுப்பு'),('மீரா','மீராவின் வகுப்பு'),('મીરા','મીરાનો વર્ગ'),('કબીર','કબીરની ટોળી'),('রিয়া','রিয়ার ক্লাস'),('రవి','రవికి తరగతి'),('Om Patil',"Om's group"),('Mary Ann Dsouza','Maryann group'),('José Lobo','JOSE 4pm'),('Dev-Raj Nair','Dev Raj batch')]
GOOD=['Beginners','Rhythm and beats','Annual day group','Meera-Bhajan class','May and June camp','Will power yoga','Sunrise batch','Class 5A','बालगीत वर्ग']
def names(t): r=guest(t); return {f:TXT(v) for f,v in r.items()}
def check(label,t,bad,good,hidden):
    a=names(t); allt='\n'.join(a.values()); say('==',label,{f:len(v) for f,v in a.items()})
    leak=[(n,[f for f,v in a.items() if n in v]) for n in bad if n in allt]; lost=[n for n in good if n not in a['public_coach_page_v2'] or n not in a['get_page_batches_by_ref'] or n not in a['get_shared_page_batches']]
    say('   class names of children a guest reads:',leak or 'none','| harmless names missing:',lost or 'none','| left-off class seen:',[f for f,v in a.items() if hidden and hidden in v] or 'no')
    return a
# A: children first, then the page
def world(tag):
    c=coach(tag,'Asha Verma'); bs=[]
    for i,n in enumerate([x[1] for x in BAD]+GOOD): b=batch(c,n); show(b); cls(c,b,f'{i%9+1} days'); bs.append(b)
    h=batch(c,'HIDDENCLASS Seniors'); cls(c,h,'2 days'); base=batch(c,'Base'); must(draft(c)); return c,base
C,base=world('ga')
for k,_ in BAD: kid(C,k,[base])
r=publish(C); say('publish',r[0],TXT(r)[:200]); a=check('children there, then published',token(C),[n for _,n in BAD],GOOD,'HIDDENCLASS'); say(a['get_page_batches_by_ref'][:1800])
# B: page first
C2,base2=world('gb'); must(publish(C2)); t=token(C2); check('no child yet: all readable',t,[],[n for _,n in BAD]+GOOD,'HIDDENCLASS')
ks=[kid(C2,k if i%2 else f'Temp{i}',[base2]) for i,(k,_) in enumerate(BAD)]; check('half added, half under other names (even ones still readable)',t,[BAD[i][1] for i in range(len(BAD)) if i%2],GOOD,'HIDDENCLASS')
say('rename',[C2.rpc('v6_rename_student',target_student=ks[i],was=f'Temp{i}',new_name=BAD[i][0])[0] for i in range(0,len(BAD),2)])
check('renamed after publishing',t,[n for _,n in BAD],GOOD,'HIDDENCLASS')
say('all leave',[C2.rpc('archive_student',target_student=k)[0] for k in ks]); check('all have left',t,[n for _,n in BAD],GOOD,'HIDDENCLASS')
# a class renamed and one added after publishing
b=sql(f"select id from batches where academy_id='{C2.ac}' and name='Sunrise batch'")[0][0]; say('class renamed by the coach',http('PATCH',f'/rest/v1/batches?id=eq.{b}',C2.tok,{'name':'मीराची सकाळ'})[0]); check('class renamed',t,['मीराची सकाळ'],[],'HIDDENCLASS')
json.dump({'ga':C.email,'ta':token(C),'gb':C2.email,'tb':t},open(D+'guest.json','w'))
# C: words on the page and answers
KIDS=['कबीर','मीरा','Anne-Marie Roy','Zoë Khan','கவின்','મીરા']; WORDS=['कबीरकी कक्षा','मीराचा वर्ग','Annemarie shines here','Zoes team','கவினின் வகுப்பு','મીરાનો વર્ગ']
F6=['about','age_group','area','price_note','experience','qualifications']
C3=coach('gc','Asha Verma'); b3=batch(C3,'Base'); say('draft with the words, no child yet',draft(C3,**{**dict(zip(F6,WORDS)),'about':'कबीरकी कक्षा is a patient place'})[0]); r=publish(C3); say('publish',r[0],TXT(r)[:300]); t3=token(C3)
IN=['fees','seats','bring']; say('question kinds',IN)
r=C3.rpc('save_coach_faq',p_answers=dict(zip(IN,WORDS[1:]))); say('answers saved',r[0],TXT(r)[:200]); r=C3.rpc('publish_coach_faq'); say('answers out',r[0],TXT(r)[:200])
a=names(t3); say('before the children: words read by a guest',{w:[f for f,v in a.items() if w in v] for w in WORDS})
for k in KIDS: kid(C3,k,[b3])
a=names(t3); say('after: words read by a guest',{w:[f for f,v in a.items() if w in v] for w in WORDS}); say(a)
r=C3.rpc('get_my_coach_page'); say('coach is told (page)',TXT(r)[-1500:]); r=C3.rpc('get_my_coach_faq'); say('coach is told (answers)',TXT(r)[-1200:])
r=publish(C3); say('publish again with the names',r[0],TXT(r)[-900:]); 
for f,w in [('activity','Annemarie dance'),('area','Zoes corner'),('programmes',[{'name':'मीराचा वर्ग','outcomes':['Joy']}]),('slug','annemarie-class')]:
    r=C3.rpc('save_coach_page_v2',p={**PAGE,f:w}); say('save',f,w,r[0],TXT(r)[:160] if r[0]>=300 else ''); r=publish(C3); say('  publish',r[0],TXT(r)[-260:]); a=names(token(C3) or t3); say('  guest reads it in',[f2 for f2,v in a.items() if (w if isinstance(w,str) else 'मीराचा') in v] or 'nothing')
must(C3.rpc('save_coach_page_v2',p=PAGE)); r=C3.rpc('save_coach_faq',p_answers=dict(zip(IN,WORDS[1:]))); say('answers with names saved?',r[0],TXT(r)[:300])
save('guest.txt')
