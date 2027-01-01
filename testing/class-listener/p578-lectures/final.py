import sys; sys.path.insert(0,'REAL_VOICES_FOLDER/tools')
from real import *; import real as R_
h=sys.argv[1]
def both(n,f): b=line(f'[{h}] {n} old',f('shruti')); line(f'[{h}] {n} new',f('shruti2'),b)
for s in sys.argv[2].split(','):
    if s in('hi','en','mixed'): both(s+' joined',lambda e:classes(e,h,s,lambda q,c:cut(q)))
    elif s in('made','fresh'):
        M=json.load(open(W+f'sounds/{s}/list.json'))
        for r in('quiet','noisy'): R_.SETS[s]=[dict(x,half='x',language=x['told']) for x in M if x['kind']=='class' and x['room']==r]; both(f'{s} {r}',lambda e:real(e,s,'x',lambda q,c:cut(q)))
    else: both(s,lambda e:real(e,s,h,lambda q,c:cut(q)))
