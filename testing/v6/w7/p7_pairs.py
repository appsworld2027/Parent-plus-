"""Lane P7H (P307), QA-DEF-13720 on the names P296 used (smart/oldnames.check.ts): 12 names between Urdu and Devanagari both ways, and 8 pairs of other Indian scripts. Needs SQL 202612252300 and 3300.
EXPECTED, written before the first run (05-DECISIONS 19, V6-R-26): no spelling saved: the server cannot know the name and lets it go, but the app says that this child's name could not be checked (p7-pairs.check.ts reads that from the app's own rule) at every approval;
spelling saved: refused or asked at every door, alone and with every usual ending, and the child's own note goes. What reaches the family is read from what is stored for them."""
import svc_run,collections
from rva_kit import *
from rva_names import ends
U='عائشہ आयशा|فاطمہ फ़ातिमा|احمد अहमद|زویا ज़ोया|سارا सारा|علی अली|حمزہ हमज़ा|ریحان रेहान|مریم मरियम|یوسف यूसुफ़|ثنا सना|عمر उमर'
P=[p.split(' ') for p in U.split('|')]
T=dict(hi='{} ने अच्छा गाया',ur='{} نے اچھا گایا',ta='{} நன்றாகப் பாடினான்',te='{} బాగా పాడింది'); OM=dict(hi='ओम',ur='اوم',ta='ஓம்',te='ఓం'); SC=dict(hi='devanagari',ur='urdu',ta='tamil',te='telugu')
HELLO=dict(hi='कल सब रंग लेकर आना',ur='کل سب رنگ لے کر آنا',ta='நாளை அனைவரும் வண்ணம் கொண்டு வாருங்கள்',te='రేపు అందరూ రంగులు తీసుకురండి')
WAYS=[('Urdu list, Hindi message','hi',P),('Hindi list, Urdu message','ur',[p[::-1] for p in P])]+[(f'{a} list, {b} message',l,[(x,y)]) for a,b,l,x,y in (('Malayalam','Tamil','ta','ആദി','ஆதி'),('Gujarati','Hindi','hi','રિયા','रिया'),('Bengali','Hindi','hi','রিয়া','रिया'),('Hindi','Tamil','ta','कविता','கவிதா'),('Telugu','Hindi','hi','రవి','रवि'),('Kannada','Telugu','te','ಅನಿಕಾ','అనికా'),('Punjabi','Hindi','hi','ਸਿਮਰਨ','सिमरन'),('Malayalam','Hindi','hi','ദേവിക','देविका'))]
def g(r): return 'SENT' if r[0]<300 else {'22023':'refused','P0409':'asked'}.get(r[1].get('code'),str(r)) if 'name' in str(r[1].get('message')) else str(r)
def reads(O,t): # everything stored for a family that holds this text
    q=t.replace("'","''"); return [int(x) for x in sql(f"select (select count(*) from batch_announcements a join announcement_deliveries d on d.announcement_id=a.id where a.academy_id='{O.ac}' and a.body='{q}'),(select count(*) from family_messages where academy_id='{O.ac}' and body='{q}'),(select count(*) from parent_feedback_handoffs h join observations o on o.id=h.observation_id where o.academy_id='{O.ac}' and h.snapshot->>'note'='{q}')")[0]]
app=[]; total=collections.Counter()
for i,(w,la,pairs) in enumerate(WAYS):
    O=coach(f'pw{i}','Kavita Rao'); b=batch(O,'Beginners'); om=kid(O,OM[la],[b]); parent(O,[(om,'Om')],f'pp{i}'); l=link(O,om); K=[kid(O,x[0],[b]) for x in pairs]
    app.append(dict(way=w,step='before any message',told=O.rpc('v6_child_spellings',target_academy=O.ac)[1],kids=[dict(id=k,name=x[0],text=T[la].format(x[1])) for k,x in zip(K,pairs)])); must(say_class(O,b,HELLO[la])); told=O.rpc('v6_child_spellings',target_academy=O.ac)[1]; say('==',w,'| scripts told after the first message',told['scripts'])
    def send(who,t,kind='student'): # saved, then queued to the families, as the app does it
        q,r=note(O,b,who,t,kind); return queue(O,q,who) if r[0]<300 else r
    def doors(t):
        free(O); r={'class message':say_class(O,b,t),'note for another child':send([om],t),'private message':O.rpc('send_family_message',target_link=l,body_in=t),'group note':send([om,K[0]],t,'batch'),'month card':O.rpc('approve_child_card',target_academy=O.ac,target_student=om,card_month='2026-12',card_signature='s',card_idea='',card_body=t)}
        sql(f"update family_messages set created_at=created_at-interval '2 hours' where academy_id='{O.ac}'"); return {d:g(y) for d,y in r.items()}
    for step in ('no spelling','saved'):
        N=collections.Counter(); bad=[]; got=[0,0,0]; names=set()
        for k,x in zip(K,pairs):
            if step=='saved': must(spell(O,k,x[0],SC[la],x[1]))
            for t in [T[la].format(x[1])]+([T[la].format(e) for e in ends(la,x[1])] if step=='saved' else []):
                was=reads(O,t); r=doors(t); N.update(r.values()); f=[a-c for a,c in zip(reads(O,t),was)]; got=[a+c for a,c in zip(got,f)]
                if step=='saved' and ('SENT' in r.values() or any(f)): bad.append((x[0],t,r,f))
                if 'SENT' in r.values(): names.add(x[0])
            if step=='saved':
                y=g(send([k],T[la].format(x[1]))); N['own note '+y]+=1
                if y!='SENT': bad.append(('own',x[0],y))
        say(f'{step}: names that the server let through {len(names)} of {len(pairs)} |',dict(N),'| rows stored for families: class, private, notes',got,'| not as expected',len(bad),bad[:4]); total[step+' let through']+=len(names); total[step+' names']+=len(pairs)
        app.append(dict(way=w,step=step,told=O.rpc('v6_child_spellings',target_academy=O.ac)[1],kids=[dict(id=k,name=x[0],text=T[la].format(x[1])) for k,x in zip(K,pairs)]))
say('TOTAL',dict(total)); save('pairs.txt'); json.dump(app,open('/tmp/w7/svc/pairs.json','w'),ensure_ascii=False)
