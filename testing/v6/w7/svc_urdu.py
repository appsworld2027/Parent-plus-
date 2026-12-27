"""Lane SVC, QA-DEF-13720: 12 children typed in Urdu, the coach writes Hindi; and 12 typed in Hindi, the coach writes Urdu.
EXPECTED, written before the first run (05-DECISIONS 19, V6-R-26, V6-R-37): after the coach's first message in the other script the server says that script (the question is asked in it).
Answered: every text with the name, alone or with an ending, is refused or asked at every door; the child's own note, private message and month card are sent. Unanswered and skipped: nothing is blocked (a known limit) and the app's list for "could not check" holds the child."""
import svc_run,collections
from rva_kit import *
from rva_names import ends
P12='''عائشہ|आयशा;فاطمہ|फ़ातिमा;زینب|ज़ैनब;محمد|मोहम्मद;یوسف|यूसुफ़;حمزہ|हमज़ा;ثنا|सना;بلال|बिलाल;مریم|मरियम;عمران|इमरान;شبانہ|शबाना;فرحان|फ़रहान'''
PAIRS=[p.split('|') for p in P12.split(';')]
MIDU='آج کلاس میں {} بہت اچھا کام ہوا'; MIDH='आज कक्षा में {} बहुत अच्छा काम हुआ'
way={'Urdu list, Hindi message':(0,1,'devanagari','hi',MIDH,'कल सब रंग लेकर आना'),'Hindi list, Urdu message':(1,0,'urdu','ur',MIDU,'کل سب رنگ لے کر آنا')}
def g(r): return 'SENT' if r[0]<300 else {'22023':'refused','P0409':'asked'}.get(r[1]['code'],str(r)) if 'name' in r[1]['message'] else str(r)
app=[]
for w,(ti,wi,sc,la,mid,hello) in way.items():
    O=coach('ur' if ti==0 else 'hi','Kavita Rao'); b=batch(O,'Beginners'); om=kid(O,'اوم' if ti==0 else 'ओम',[b]); P=parent(O,[(om,'Om')],'up'+la); l=link(O,om); say('==',w)
    say('before any message, scripts told',O.rpc('v6_child_spellings',target_academy=O.ac)[1]); must(say_class(O,b,hello)); say('after the first message, scripts told',O.rpc('v6_child_spellings',target_academy=O.ac)[1]['scripts'],'expected',[sc])
    K=[]; 
    for x in PAIRS: K.append(kid(O,x[ti],[b]))
    for step in ('unanswered','skipped','answered'):
        N=collections.Counter(); bad=[]
        for k,x in zip(K,PAIRS):
            name,own=x[ti],x[wi]; f=[own]+ends(la,own)
            if step!='unanswered': must(spell(O,k,name,sc,None if step=='skipped' else own))
            for i,z in enumerate(f if step=='answered' else f[:2]):
                t=mid.format(z); free(O); r={'class message':say_class(O,b,t),'note for another child':note(O,b,[om],t)[1],'private message':O.rpc('send_family_message',target_link=l,body_in=t),'group note':note(O,b,[om,k],t,'batch')[1],'month card':O.rpc('approve_child_card',target_academy=O.ac,target_student=om,card_month='2026-12',card_signature='s',card_idea='',card_body=t)}
                sql(f"update family_messages set created_at=created_at-interval '2 hours' where academy_id='{O.ac}'")
                for d,y in r.items():
                    N[g(y)]+=1
                    if (step=='answered')==(g(y)=='SENT') : bad.append(f'{name} {z} {d} {g(y)}')
            t=mid.format(own); y=g(note(O,b,[k],t)[1]); N['own note '+y]+=1
            if y!='SENT': bad.append(f'own note {name} {y}')
        say(step,dict(N),'| not as expected' if step=='answered' else '| caught all the same',len(bad),bad[:8])
        app.append(dict(way=w,step=step,scripts=O.rpc('v6_child_spellings',target_academy=O.ac)[1],kids=[dict(id=k,name=x[ti],text=mid.format(x[wi]),spelt=x[wi]) for k,x in zip(K,PAIRS)],sc=sc))
save('urdu.txt'); json.dump(app,open('/tmp/w7/svc/urdu.json','w'),ensure_ascii=False)
