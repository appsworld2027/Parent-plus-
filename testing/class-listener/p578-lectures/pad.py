import sys; sys.path.insert(0,'REAL_VOICES_FOLDER/tools')
from trial import *
l=sys.argv[1]; os.makedirs(W+'sounds/pad',exist_ok=True); N=np.random.default_rng(9); w=whole('shruti','a',l); line(l+' whole',w)
ns=[n for c in CL['a'] if c['language']==l for n in c['notes']]
def quiet(x):
    fr=x[:len(x)//1600*1600].reshape(-1,1600).astype(float); m=(fr**2).mean(1); return fr[np.argmin(m+1e18*(m==0))]
def pads(x,k,a,b):
    a,b=int(a*16000),int(b*16000); q=quiet(x)
    if k=='zero': f=lambda n:np.zeros(n)
    if k=='white': f=lambda n:N.standard_normal(n)*np.sqrt(np.mean(q**2))
    if k=='room': f=lambda n:np.resize(np.concatenate([q,q[::-1]]),n)
    return np.concatenate([f(a),x,f(b)])
for k,a,b in [('zero',.5,.5),('white',.5,.5),('room',.5,.5),('white',.5,0),('white',0,.5),('white',.2,.2)]:
    P={}
    for n in ns:
        f=f"pad/{k}-{a}-{b}-{n['id']}.pcm"
        if not os.path.exists(W+'sounds/'+f): np.clip(np.round(pads(rd(f"clean/{n['id']}.pcm"),k,a,b)),-32768,32767).astype('<i2').tofile(W+'sounds/'+f)
        P[n['id']]=(n['text'],(f,0,len(rd(f)),l))
    h=hear('shruti',[j for _,j in P.values()]); line(f'{l} {k} {a} before {b} after',score({i:(t,' '.join(z[0] for z in h[j])) for i,(t,j) in P.items()},l),w)
