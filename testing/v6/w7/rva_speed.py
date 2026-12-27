"""Lane RVA: by the clock. Postgres 16, JIT on, functions as shipped, as a signed-in coach through the real API (no time limit there), or with "copy 8s" in the private copy with the limit of the hosted service. Every child typed in English with a Hindi spelling.
EXPECTED (decisions section 19): 4,000 letters beside 400 children is refused, never let through."""
import sys
if "copy" in sys.argv: import rva_db
else:
    class rva_db: LIMIT=["0"]
from rva_kit import *
F='Aarav:आरव Vihaan:विहान Aditya:आदित्य Arjun:अर्जुन Reyansh:रेयांश Krishna:कृष्णा Ishaan:ईशान Rohan:रोहन Kavya:काव्या Ananya:अनन्या Aadhya:आध्या Myra:मायरा Navya:नव्या Riya:रिया Tanvi:तन्वी Nisha:निशा Pooja:पूजा Zoya:ज़ोया Farhan:फ़रहान Adrian:एड्रियन'.split()
L='Patil:पाटील Sharma:शर्मा Verma:वर्मा Iyer:अय्यर Menon:मेनन Khan:खान Gupta:गुप्ता Joshi:जोशी Kulkarni:कुलकर्णी Deshpande:देशपांडे Reddy:रेड्डी Nair:नायर Bose:बोस Chavan:चव्हाण Shinde:शिंदे Gaikwad:गायकवाड Thomas:थॉमस Pinto:पिंटो Bhosale:भोसले Kamble:कांबळे'.split()
N=[(f'{F[i%20].split(":")[0]} {L[(i//20+i)%20].split(":")[0]}',f'{F[i%20].split(":")[1]} {L[(i//20+i)%20].split(":")[1]}') for i in range(400)]
T={'English':'The hall is being painted, so we meet in the garden this week. Kindly bring a towel and a bottle. We practised balance and everyone finished the puzzle. ','Hindi':'कल की कक्षा बगीचे में होगी. कृपया समय पर आएँ. सब बच्चों ने पहेली पूरी की. अगले हफ्ते नया गाना शुरू करेंगे. '}
def clock(f): a=time.time(); r=f(); return round(time.time()-a,2),(r[0] if r[0]<300 else r[1]['code']+' '+r[1]['message'][:60])
for n in [int(x) for x in sys.argv[1:] if x.isdigit()]:
    O=coach(f's{n}','Kavita Rao'); b=batch(O,'Beginners'); om=kid(O,'Omkar',[b]); must(spell(O,om,'Omkar','devanagari','ओंकार'))
    sql(f"with k as (insert into students(id,academy_id,name,age_years) select gen_random_uuid(),'{O.ac}',x->>0,8 from jsonb_array_elements($j${json.dumps(N[:n-1])}$j$::jsonb) x returning id,name) insert into coach_private.child_spellings(student_id,script,written,name_hash) select k.id,'devanagari',x->>1,coach_private.spelling_name_hash(k.name) from k join (select distinct on (x->>0) x from jsonb_array_elements($j${json.dumps(N[:n-1])}$j$::jsonb) x order by x->>0) y on y.x->>0=k.name")
    say('==',n,'children, spellings',sql(f"select cardinality(coach_private.child_names('{O.ac}'))")[0][0],'names to compare; jit',sql('show jit')[0][0]); rva_db.LIMIT[0]=next((x for x in sys.argv if x.endswith('s') and x[:-1].isdigit()),'8s')
    for la,z in T.items():
        for m in (60,500): y=(z*60)[:m].strip(); free(O); a=clock(lambda:say_class(O,b,y)); free(O); say(la,m,'letters, class message',a,clock(lambda:say_class(O,b,y)))
        for m in (2000,4000): y=(z*60)[:m-1].strip()+'.'; q,_=0,0; r=[]; r.append(clock(lambda:note(O,b,[om],y)[1])); say(la,m,'letters, note for one child',r,'| the words to ask',clock(lambda:O.rpc('v6_words_to_ask',target_batch=b,target_student=om,said=y)))
        y=(z*60)[:1980].strip()+' '+('एड्रियन शर्मा' if la=='Hindi' else 'Rohanbhai sang'); say(la,'2000 letters that name another child at the end',clock(lambda:note(O,b,[om],y)[1])); y=(z*60)[:3970].strip()+' '+('एड्रियन ने गाया' if la=='Hindi' else 'Rohanbhai sang'); say(la,'4000 letters that name another child at the end',clock(lambda:note(O,b,[om],y)[1]))
    rva_db.LIMIT[0]='0'; say('notes saved',sql(f"select char_length(note),count(*) from observations where academy_id='{O.ac}' group by 1 order by 1"),'| messages',sql(f"select count(*) from batch_announcements where academy_id='{O.ac}'"))
save('speed-'+('copy-' if 'copy' in sys.argv else 'real-')+'-'.join(x for x in sys.argv[1:] if x!='copy')+'.txt')
