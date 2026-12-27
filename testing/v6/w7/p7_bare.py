"""Lane P7X (P307), QA-DEF-14965 and 14966 as one rule. python3 p7_bare.py <label>. Direct on name_check, one statement for each class.
EXPECTED (written first): (1) a child carries a word of their name that is also a classmate's first name: where the bare word is stopped in their note, so is the word with any listed ending. (2) A child with a near-named classmate only: the own word with a listed ending goes where the bare one goes, unless the word is another classmate's."""
import svc_run,sys,json,collections
from rva_kit import *
N=[('Ravi','रवि'),('Kiran','किरण'),('Tara','तारा'),('Meera','मीरा'),('Amit','अमित'),('Asha','आशा'),('Neha','नेहा'),('Rohan','रोहन'),('Anil','अनिल'),('Sunil','सुनील'),('Kavya','काव्या'),('Dev','देव'),('Jyoti','ज्योती'),('Lata','लता'),('Uma','उमा'),('Sai','साई'),('Om','ओम'),('Nisha','निशा'),('Vijay','विजय'),('Saba','साबा'),('Chetan','चेतन'),('Dipak','दिपक')]
NEAR=[('Sumit','सुमित','Sumeet','सुमीत'),('Dilip','दिलिप','Dileep','दिलीप'),('Anita','अनिता','Aneeta','अनीता'),('Ravi','रवि','Ravee','रवी'),('Nisha','निशा','Neesha','नीशा'),('Sunil','सुनिल','Suneel','सुनील')]; SUR=[('Shah','शाह'),('Rao','राव'),('Patil','पाटील'),('Das','दास')]
E=['ने','ला','चा','ची','चे','को','का','की','के','से','शी','साठी','पासून','सोबत','ही','च','नेही','लाही','नेच','जी','मुळे','कडे']
def lit(s): return "'"+s.replace("'","''")+"'"
def arr(a): return 'array['+','.join(lit(x) for x in a)+']::text[]'
def many(texts,others,own):
    got=[r[1] for r in sql(f"select u.i, case when c.certain then 'refused' when cardinality(c.ask)>0 then 'asked' else 'goes' end from unnest({arr(texts)}) with ordinality u(t,i), coach_private.name_check(u.t,{arr(others)},{arr([own])}) c order by u.i")]
    ROWS.update({f'BARE|{t}|{others}|{own}':g for t,g in zip(texts,got)}); return got
X='\x03'; ROWS={}; T=collections.Counter(); out={}
print('name_check',sql("select md5(prosrc) from pg_proc where proname='name_check' and pronamespace='coach_private'::regnamespace")[0][0])
for n,w in N:
    for shape,own in (('second word',f'Sumit {n} Shah{X}सुमित {w} शाह'),('last name first',f'{n} Shah{X}शाह {w}'),('last name',f'Pooja {n}{X}पूजा {w}')):
        o=[f'{n} Rao',f'{w} राव']; r=many([f'{w} छान गायले']+[f'{w}{e} छान गायले' for e in E],o,own)
        for e,v in zip(E,r[1:]):
            k='bare stopped, form '+('stopped' if v!='goes' else 'GOES') if r[0]!='goes' else 'bare goes, form '+v; T[k]+=1; out[f'{n} {shape} {w}{e}']=[r[0],v]
            if 'GOES' in k and T[k]<=8: print('!!',f'{own.replace(X," = ")} beside {n} Rao: {w} {r[0]}, {w}{e} goes')
for a,wa,b,wb in NEAR:
    for me,mw,ot,ow in ((a,wa,b,wb),(b,wb,a,wa)):
        for (s1,w1) in SUR:
            for (s2,w2) in SUR:
                r=many([f'{mw} छान गायले']+[f'{mw}{e} छान गायले' for e in E],[f'{ot} {s2}',f'{ow} {w2}'],f'{me} {s1}{X}{mw} {w1}')
                for e,v in zip(E,r[1:]): T['near: own form '+v]+=1; out[f'near {me} {s1} beside {ot} {s2} {mw}{e}']=[r[0],v]; v!='goes' and T.update([f'near asked, classmate {s2}, ending {e}'])
print('TOTAL'); [print('  ',k,v) for k,v in sorted(T.items())]; json.dump(out,open(f'/tmp/w7/svc/bare-{sys.argv[1]}.json','w'),ensure_ascii=False); json.dump(ROWS,open(f'/tmp/w7/svc/emph-{sys.argv[1]}-bare.json','w'),ensure_ascii=False) # for p7-emphasis.check.ts
