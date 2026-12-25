"""Lane P7O (P307), QA-DEF-14908: near first names, both directions, with and without an own spelling of the child. python3 p7_own.py <label>. Two doors each: a note and a private message. Compare the files of two labels: with SQL 202612253500 nothing may go out that 202612253300 stops (P309, 25 Dec).
Exact pairs: the note holds the other child's first name exactly as the coach wrote that child."""
import svc_run,sys
from rva_kit import *
PAIRS=[('Amit','अमित','Ameet','अमीत'),('Sumit','सुमित','Sumeet','सुमीत'),('Mila','मिला','Meela','मीला'),('Dilip','दिलिप','Dileep','दिलीप'),('Ravi','रवि','Ravee','रवी'),('Mira','मिरा','Meera','मीरा'),('Riya','रिया','Ria','रीया'),('Kay','के','Kai','काई')]
def g(x): return 'SENT' if x[0]<300 else {'22023':'refused','P0409':'asked'}.get(x[1].get('code'),str(x)[:90]) if 'name' in str(x[1].get('message')) else str(x)[:90]
say('child_own_name',sql("select md5(prosrc) from pg_proc where proname='child_own_name'")[0][0]); res={}
for i,(a,wa,o,wo) in enumerate(PAIRS):
    O=coach(f'ow{i}{sys.argv[1]}','Kavita Rao'); b=batch(O,'Beginners')
    for d,(me,mw,ot,ow) in enumerate(((a,wa,o,wo),(o,wo,a,wa))):
        for own in (False,True):
            # one academy for a pair: after each row its two children are archived and their spellings removed, so no row sees another
            k=kid(O,f'{me} Shah',[b]); x=kid(O,f'{ot} Rao',[b]); must(spell(O,x,f'{ot} Rao','devanagari',f'{ow} राव'))
            if own: must(spell(O,k,f'{me} Shah','devanagari',f'{mw} शाह'))
            parent(O,[(k,'Me')],f'owp{i}{d}{int(own)}{sys.argv[1]}'); l=link(O,k); t=f'{ow} ने आज अच्छा गाया'; q,y=note(O,b,[k],t); y=queue(O,q,[k]) if y[0]<300 else y
            r=[g(y),g(O.rpc('send_family_message',target_link=l,body_in=t))]; key=f"{me} (own {mw if own else 'not written'}) beside {ot} {ow}"; res[key]=r; say(key,'=>',r[0] if r[0]==r[1] else r)
            sql(f"delete from coach_private.child_spellings where student_id in ('{k}','{x}'); update students set archived_at=now() where id in ('{k}','{x}')")
json.dump(res,open(f'/tmp/w7/svc/own-{sys.argv[1]}.json','w'),ensure_ascii=False)
