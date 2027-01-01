import sys; sys.path.insert(0,'REAL_VOICES_FOLDER/tools')
from bench import *; from cutter import cut,D
def drops(): return set(json.load(open(W+'results/drop.json'))) if os.path.exists(W+'results/drop.json') else set()
CL={h:[x for x in json.load(open(W+'sounds/half/list.json')) if x['half']==h] for h in 'ab'}
def score(pairs,l):  # pairs: id->(ref,hyp)
    return {i:count(r,h,l!='en',True) for i,(r,h) in pairs.items()}
def whole(engine,half,l,f=lambda s:[(0,len(s))]):
    J=[]; P={}
    for c in CL[half]:
        if c['language']!=l: continue
        for n in c['notes']:
            s=rd(f"clean/{n['id']}.pcm"); P[n['id']]=(n['text'],[(f"clean/{n['id']}.pcm",a,b,l if engine.startswith('shruti') else 'hi') for a,b in f(s)]); J+=P[n['id']][1]
    h=hear(engine,J); return score({i:(t,' '.join(w[0] for j in js for w in h[j])) for i,(t,js) in P.items()},l)
def classes(engine,half,l,f):
    """f(samples,class)->stretches"""
    J=[];C=[]
    for c in CL[half]:
        if c['language']!=l: continue
        p=[(f"half/{c['id']}.pcm",a,b,l if engine.startswith('shruti') else 'hi') for a,b in f(rd(f"half/{c['id']}.pcm"),c)]; C.append((c,p)); J+=p
    h=hear(engine,J); out={}
    for c,p in C:
        g={n['id']:[] for n in c['notes']}
        for j in p:
            for t,a,b in h[j]:
                m=(a+b)/2+j[1]/16000; n=min(c['notes'],key=lambda n:max(n['from']-m,m-n['to'],0)); g[n['id']].append(t)
        out.update({n['id']:(n['text'],' '.join(g[n['id']])) for n in c['notes']})
    return score(out,l)
def line(name,r,base=None):
    d=drops(); r={i:c for i,c in r.items() if i not in d}; s=lambda k:sum(c[k] for c in r.values()); t=f"{name:34} {s('wrong'):4}/{s('words')} {100*s('wrong')/s('words'):.1f}% lost {s('d')} added {s('i')} other {s('s')}"
    if base:
        R=random.Random(1); k=[(c['wrong']-base[i]['wrong'],c['words']) for i,c in r.items()]; z=[]
        for _ in range(2000): q=[R.choice(k) for _ in k]; z.append(100*sum(a for a,_ in q)/sum(b for _,b in q))
        z.sort(); t+=f"   against base {sum(a for a,_ in k):+d}, points {z[50]:+.1f}..{z[1949]:+.1f}"
    print(t,flush=True); return r
