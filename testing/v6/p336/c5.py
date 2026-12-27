"""P336, C5: the same questions to the public-text check before (qa_old) and after (qa) SQL 202612254410, and the time of a page of 12 texts. python3 testing/v6/p336/c5.py  (databases of mkdb.sh)"""
import json, random, subprocess, hashlib, statistics
def ask(db, sql):
    p=subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-d',db,'-qAt','-v','ON_ERROR_STOP=1'],input=sql,capture_output=True,text=True)
    if p.returncode: raise SystemExit(db+': '+p.stderr[:500])
    return p.stdout.strip('\n')
q=lambda s:"'"+s.replace("'","''")+"'"
R=random.Random(336)
MINE='''Call me on 98765 43210 after six|nine eight seven six five four three two one zero|Write to asha dot art at gmail dot com|asha(at)example(dot)com|www.example.test/drawing|Find us on insta @asha_art|WhatsApp only|double nine eight triple seven 4 5 6 7|Flat 12, Rose Apartments, 3rd Cross|Near the temple, opposite the bank|House no. 7, Park Road 560001|We teach in Indiranagar|Guaranteed first prize for every child|100% results|Best coach in India|Government certified academy|No. 1 classes|Your child will never fall|Safe and injury free|We draw, paint and laugh.|Ages 5 to 9, four children in a class|Fees 1,500 a month|Rs 500 600 700|Batch 2024 2025 2026|one two three four five six|ek do teen char paanch chhe saat|Meet Riya and Kabir|Riya's favourite colour is blue|Class with Zoë and José|K.a.b.i.r draws|R I Y A|riya|RIYA!|Riyaz is a kind of practice|kabirs|I love teaching|t.me/asha|asha @ example . com|०९८७६५४३२१०|नमस्ते बच्चों|रिया अच्छा गाती है|ரியா|ફોન ૯૮૭૬૫|９８７６５４３２１０|ｒｉｙａ|Ri\u200bya|r\u0131ya|К\u0430bir|😀😀|🙏 Join us|a|.|?|\\d+|(((|[a-z|%s %n|$1|O'Hara|tab\there|line\nbreak|zero one five oh nine two won ate fore|l00k at 0ne|o 5 i l 3|sector 5, plot 9|dr. rao|M.G. Road|pin 400 001|"quoted"|50% off|top ranked|award winning|cure for shyness|doctor recommended|lose weight|ISO 9001|the only academy|assured medal'''.split('|')
lib=ask('qa_old',"select 1") and ask('qa',"select distinct t#>>'{}' from public.library_course_item, lateral jsonb_path_query(body,'$.**') t where jsonb_typeof(t)='string' and position(E'\\n' in t#>>'{}')=0").split('\n')
lib=R.sample(lib,min(1500,len(lib))); lines=[l['text'] for l in json.load(open('testing/v6/p336/lines.json'))]
def bend(t):
    k=R.randrange(9)
    if k==0: return t.upper()
    if k==1: return ' '.join(t)
    if k==2: return t.replace('a','а').replace('o','ο')
    if k==3: i=R.randrange(len(t)+1); return t[:i]+R.choice(['\u200b','\u0301','\u00a0','\u202e','\u00ad','é','ñ','ß','İ'])+t[i:]
    if k==4: return t+' '+R.choice(MINE)
    if k==5: return R.choice(MINE)+R.choice([' ',', ','\n','. '])+R.choice(lines)
    if k==6: return t.replace(' ','  ')
    if k==7: return ''.join(chr(ord(c)+0xFEE0) if '!'<=c<='~' else c for c in t)
    return R.choice(['Riya ','kabir ','Zoë-','Will '])+t
texts=MINE+lines+lib+[bend(R.choice(MINE+lines)) for _ in range(1500)]+['', ' ', 'x'*1500, 'a1 '*400, '98 '*300]
lists=[['riya','kabir','zoe','jose','rao'],['Riya','Kabir','Zoë','José'],[],['Will','May','Rose'],['रिया','ரியா','Riya Sen'],['O\'Hara','A.B','(x)','[a','\\d','.*']]
rows=[[t,lists[i%len(lists)]] for i,t in enumerate(texts)]
for t in MINE: rows+= [[t,l] for l in lists]
FN={'public_text_error':"coalesce(coach_private.public_text_error(t,k)::text,'-')",'strip_marks':"md5(coach_private.strip_marks(t))",'fold_text':"md5(coach_private.fold_text(t))",'name_key':"md5(coalesce(coach_private.name_key(t),'-'))",'name_tidy':"md5(coalesce(coach_private.name_tidy(t),'-'))",'name_words':"md5(coalesce(coach_private.name_words(t,true)::text||coach_private.name_words(t,false)::text,'-'))",'text_names_child':"coalesce(coach_private.text_names_child(t,k,null)::text,'-')"}
import concurrent.futures as cf, sys
if 'time' not in sys.argv:
    def part(job):
        d,k=job; T="create temp table x(i int, t text, k text[]);\ninsert into x select o, r->>0, array(select jsonb_array_elements_text(r->1)) from jsonb_array_elements("+q(json.dumps(rows[k:k+250]))+"::jsonb) with ordinality u(r,o);\n"
        return ask(d,T+"select i||'|'||"+"||'|'||".join(FN.values())+" from x order by i;").split('\n')
    jobs=[(d,k) for d in ('qa_old','qa') for k in range(0,len(rows),250)]
    with cf.ThreadPoolExecutor(4) as ex: got=list(ex.map(part,jobs))
    n=len(jobs)//2; a=[l for g in got[:n] for l in g]; b=[l for g in got[n:] for l in g]
    print(len(rows),'questions,',len(set(texts)),'different texts; answers of the text check:',{k:sum(1 for l in a if l.split('|')[1]==k) for k in sorted({l.split('|')[1] for l in a})})
    for n,f in enumerate(FN): d=[i for i,(x,y) in enumerate(zip(a,b)) if x.split('|')[n+1]!=y.split('|')[n+1]]; print(f'{f}: {len(d)} different',[(rows[i],a[i].split("|")[n+1],b[i].split("|")[n+1]) for i in d[:4]])
    # whole pages
    pages=[{k:R.choice(texts)[:300] for k in ('activity','about','age_group','area','price_note')} for _ in range(300)]
    pg="select coalesce(coach_private.page_field_errors(p,array['riya','kabir','will'])::text,'-') from jsonb_array_elements("+q(json.dumps(pages))+"::jsonb) with ordinality u(p,o) order by o;"
    x,y=ask('qa_old',pg),ask('qa',pg); print('page_field_errors: 300 pages,','same' if x==y else 'DIFFERENT','; pages with something to correct:',sum(l not in('-','[]','{}') for l in x.split('\n')))
    faq=[{k:R.choice(texts)[:300] for k in ('fees','timings','trial','bring')} for _ in range(150)]
    fg="select coalesce(coach_private.faq_field_errors(p,array['riya','kabir','will'])::text,'-') from jsonb_array_elements("+q(json.dumps(faq))+"::jsonb) with ordinality u(p,o) order by o;"
    x,y=ask('qa_old',fg),ask('qa',fg); print('faq_field_errors: 150 lists,','same' if x==y else 'DIFFERENT','; with something to correct:',sum(l not in('-','[]','{}') for l in x.split('\n')))

if "time" not in sys.argv: raise SystemExit
# time: a page of 12 texts, a new connection's second to tenth page
plain=[l for l in lines if len(l)>30]; twelve=[R.sample(plain,12) for _ in range(10)]
for mark in ('plain','with accents'):
    for d in ('qa_old','qa'):
        p=subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-d',d,'-qAt'],input="create temp table z(p int,t text); insert into z select o,jsonb_array_elements_text(r) from jsonb_array_elements("+q(json.dumps([[t+(' é' if mark!='plain' else '') for t in p] for p in twelve]))+"::jsonb) with ordinality u(r,o);\n"+'\n'.join(f"do $$ declare s timestamptz:=clock_timestamp(); begin perform coach_private.public_text_error(t,array['Riya Sen','Kabir Rao','Diya']) from z where p={i}; raise info 'MS %',extract(epoch from clock_timestamp()-s)*1000; end $$;" for i in range(1,11)),capture_output=True,text=True).stderr
        ms=[float(l.split('MS ')[1]) for l in p.split('\n') if 'MS ' in l]; print(f'12 texts, {mark}, {"before" if d=="qa_old" else "after"}: first {ms[0]:.0f} ms, middle of the next nine {statistics.median(ms[1:]):.0f} ms, slowest {max(ms[1:]):.0f} ms')
print('rights:',ask('qa',"select p.proname||' anon='||has_function_privilege('anon',p.oid,'execute')||' auth='||has_function_privilege('authenticated',p.oid,'execute') from pg_proc p where p.proname in('public_text_kind','public_text_child','public_text_kinds','named_text_errors','name_openings','public_text_error','page_field_errors','faq_field_errors') order by 1").split('\n'))
print('rights before:',ask('qa_old',"select p.proname||' anon='||has_function_privilege('anon',p.oid,'execute')||' auth='||has_function_privilege('authenticated',p.oid,'execute') from pg_proc p where p.proname in('public_text_error','page_field_errors','faq_field_errors') order by 1").split('\n'))
