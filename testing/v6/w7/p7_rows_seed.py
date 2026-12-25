"""Lane P7Q (P307), QA-DEF-14908 and 14909: three academies for p7q-rows.probe.ts. python3 p7_rows_seed.py <name> writes near<name>a (only the second of each pair is written), <name>b (only the first), <name>c (both)."""
import svc_run,sys
from rva_kit import *
n=sys.argv[1]; PAIRS=[('Amit','अमित','Ameet','अमीत'),('Sumit','सुमित','Sumeet','सुमीत'),('Mila','मिला','Meela','मीला'),('Dilip','दिलिप','Dileep','दिलीप'),('Ravi','रवि','Ravee','रवी'),('Mira','मिरा','Meera','मीरा'),('Riya','रिया','Ria','रीया')]
for part in 'abc':
    O=coach(f'rows{n}{part}','Kavita Rao'); b=batch(O,'Beginners'); k={}; rows=[]
    for a,wa,o,wo in PAIRS:
        A,B=f'{a} Shah',f'{o} Rao'; k[A]=kid(O,A,[b]); k[B]=kid(O,B,[b])
        if part in 'ac': must(spell(O,k[B],B,'devanagari',f'{wo} राव')); rows.append([A,wo,B])
        if part in 'bc': must(spell(O,k[A],A,'devanagari',f'{wa} शाह')); rows.append([B,wa,A])
    sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'"); cls(O,b,'70 min'); cls(O,b,'1 day'); ps=[parent(O,[(k[r[0]],r[0].split()[0])],f'rowp{n}{part}{i}') for i,r in enumerate(rows)]; p=ps[0] # a family of its own for every child: a brother or sister may be named
    json.dump(dict(owner=O.email,ac=O.ac,coach='',pm=p.email,kids=k,b=b,a=b,rows=rows),open(f'/tmp/w7/sxa/near{n}{part}.json','w'),ensure_ascii=False); print(O.email,len(rows))
