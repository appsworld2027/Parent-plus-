import sys; sys.path.insert(0,'REAL_VOICES_FOLDER/tools')
from bench import *; from cutter import cut
M=[x for x in json.load(open(W+'sounds/fresh/list.json')) if x['language']=='none']; J={x['id']:[(f"fresh/{x['id']}.pcm",a,b,x['told']) for a,b in cut(rd(f"fresh/{x['id']}.pcm"))] for x in M}
for e in('shruti','shruti2'): h=hear(e,[j for v in J.values() for j in v]); g=collections.Counter(); [g.update({x['room']:sum(len(h[j]) for j in J[x['id']])}) for x in M]; print('nobody speaks, invented words',e,dict(g),'in',len(M),'clips')
