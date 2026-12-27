"""Lane P7S (P307), QA-DEF-14909 after P311's patch: what is written onto a name. python3 p7_endings.py <label>. Both children are written; a note and a private message.
EXPECTED (written first): the other child's exact spelling with anything written onto it is asked about; this child's own spelling with the same endings goes; an ordinary word that only begins alike goes."""
import svc_run,sys,collections
from rva_kit import *
PAIRS=[('Sumit','सुमित','Sumeet','सुमीत'),('Dilip','दिलिप','Dileep','दिलीप'),('Anita','अनिता','Aneeta','अनीता'),('Ravi','रवि','Ravee','रवी'),('Mila','मिला','Meela','मीला')]
ENDS=['','नेही','लाही','नं','नेच','भाई','और','ने','चा','साठी','पासून','सोबतच','कडूनही','जी','बेटा','मुळेच']
WORDS={'Ravi':['रविवार को मिलते हैं','रवीवार को मिलते हैं','रविवारी भेटू'],'Mila':['मिलाकर रंग बनाया','मिलाने में मदद की'],'Anita':['अनितांत शांत रहा']}
def g(x): return 'SENT' if x[0]<300 else {'22023':'refused','P0409':'asked'}.get(x[1].get('code'),str(x)[:90])
say('name_twins',sql("select md5(prosrc) from pg_proc where proname='name_twins'")); T=collections.Counter()
for i,(a,wa,o,wo) in enumerate(PAIRS):
    O=coach(f'en{i}{sys.argv[1]}','Kavita Rao'); b=batch(O,'Beginners'); A=kid(O,f'{a} Shah',[b]); B=kid(O,f'{o} Rao',[b]); must(spell(O,A,f'{a} Shah','devanagari',f'{wa} शाह')); must(spell(O,B,f'{o} Rao','devanagari',f'{wo} राव')); L={}
    for k,n in ((A,'a'),(B,'b')): parent(O,[(k,n)],f'enp{i}{n}{sys.argv[1]}'); L[k]=link(O,k)
    for me,mine,other in ((A,wa,wo),(B,wo,wa)):
        for want,base in (('asked',other),('SENT',mine)):
            for e in ENDS:
                t=f'{base}{e} आज छान गायले'; q,y=note(O,b,[me],t); y=queue(O,q,[me]) if y[0]<300 else y; r=[g(y),g(O.rpc('send_family_message',target_link=L[me],body_in=t))]
                if '429' in str(r) or 'too many' in str(r): r=r[:1]
                ok=all(x==want for x in r); T[('other' if want=='asked' else 'own')+(' ok' if ok else ' DIFFERENT')]+=1
                if not ok: say('!!',f'for {mine}, “{base}{e}” expected {want}:',r)
    for t in WORDS.get(a,[]):
        for me,mine in ((A,wa),(B,wo)): q,y=note(O,b,[me],t); y=queue(O,q,[me]) if y[0]<300 else y; T['ordinary '+g(y)]+=1; say('   ordinary',f'for {mine}: {t} =>',g(y))
say('TOTAL',dict(T))
