import sys; sys.path.insert(0,'REAL_VOICES_FOLDER/tools')
from bench import *
e=sys.argv[1]; L=[x for x in json.load(open(W+'sounds/clean/list.json')) if x['kind']=='note' and not(e=='indic' and 0)]
J={x['id']:('clean/'+x['id']+'.pcm',0,len(rd('clean/'+x['id']+'.pcm')),x['told'] if e=='shruti' else 'hi') for x in L}; h=hear(e,list(J.values()))
json.dump({i:' '.join(w[0] for w in h[j]) for i,j in J.items()},open(W+f'results/whole-{e}.json','w'),ensure_ascii=False); print(e,len(h))
