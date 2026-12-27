# P331, QA-DEF-13709 on 202612254450: run from the repository's root against the database of testing/v6/p321/db.py, with 4450 put in. Fictional names only.
import sys; sys.path.insert(0,'testing/v6/p321')
from db import *
o=person('Meera'); a=academy(o); b=batch(a,'Weekend'); b2=batch(a,'Evening'); kids=[kid(a,n,b) for n in 'Mira Tarun Vikas Sonal Gopal Leela Pankaj Uday Bina Chetan'.split()]
kid(a,'Dev Rao',b2); kid(a,'Parth Shah',b2); c=coach_in(o,a,b)
def note(t,k): return run(f"select id from public.save_observation('{a}','{nid()}',0,'{b}',null,'student',array['{k}']::uuid[],$q${t}$q$,'recorded')",c)
T=['practised with devotion today','showed real devotion','is devoted to drawing','sang a devotional song']
ok=0; asked=0
for i in range(40):
    k=kids[i%10]; t=f"{T[i%4]}, page {i+1}"; r=note(t,k)
    if not r[0]:
        q=run(f"select public.v6_words_to_ask('{b}','{k}',$q${t}$q$)",c)
        if not q[0]: print('note',i+1,'cannot be answered:',r[1],'|',q[1]); break
        w=q[1][0][0]; asked+=1
        z=run(f"select public.v6_ordinary_words('{k}',$q${t}$q$,'{w}'::text[])",c); r=note(t,k)
        if i==0: print('first:',w,z,r[0], r[1] if not r[0] else '')
    ok+=r[0]
print('saved',ok,'answered',asked)
for i in range(6): print(note('was devoted today, line %d'%i,kids[0])[1][:90] )
print('everyday note:',note('painted a big tree and shared the colours',kids[1]))
