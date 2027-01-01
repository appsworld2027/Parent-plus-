from trial import *
from multiprocessing import Pool
import soundfile as sf
from scipy.signal import resample_poly
def talks():
    """the three real conversations from beginning to end, as a class is; text in blocks of about a minute between two turns"""
    os.makedirs(W+'sounds/talk',exist_ok=True); out=[]; sec=lambda s:sum(float(p)*m for p,m in zip(s.split(':'),(3600,60,1)))
    for n,h in(('h13_9702','a'),('h14_9725','a'),('h13_1955','b')):
        f=W+f'sounds/talk/{n}.pcm'
        if not os.path.exists(f):
            x,r=sf.read(W+f'data/humyn/{n}.wav',dtype='float64'); x=x if x.ndim==1 else x.mean(1); from math import gcd; x=resample_poly(x,16000//gcd(r,16000),r//gcd(r,16000)) if r!=16000 else x; np.clip(np.round(x*32768),-32768,32767).astype('<i2').tofile(f)
        t=json.load(open(W+f'data/humyn/{n}.json')); N=[];cur=None
        for u in sorted(t,key=lambda u:sec(u['start'])):
            a,b=sec(u['start']),sec(u['end'])
            if cur and (a-cur['from']>60 and a>=cur['to']): N.append(cur); cur=None
            if not cur: cur=dict(id=f'{n}-{len(N)}',text='',**{'from':a,'to':b})
            cur['text']+=' '+u['text']; cur['to']=max(cur['to'],b)
        N.append(cur); out.append(dict(id=n,half=h,language='hi',notes=N))
    return out
SETS={'lect':[dict(c,notes=[dict(id=c['id'],text=' '.join(n['text'] for n in c['notes']),**{'from':0,'to':c['seconds']})]) for c in json.load(open(W+'sounds/lect/list.json'))],'talk':talks()}
def _c(a): return a[0],count(a[1],a[2],a[3]!='en',True)
def real(engine,st,half,f,tell=False):
    J=[];C=[]
    for c in SETS[st]:
        if c['half']!=half: continue
        p=[(f"{st}/{c['id']}.pcm",a,b,c['language'] if engine.startswith('shruti') else 'hi') for a,b in f(rd(f"{st}/{c['id']}.pcm"),c)]; C.append((c,p)); J+=p
    h=hear(engine,J); T=[]
    for c,p in C:
        g={n['id']:[] for n in c['notes']}
        for j in p:
            for t,a,b in h[j]: m=(a+b)/2+j[1]/16000; g[min(c['notes'],key=lambda n:max(n['from']-m,m-n['to'],0))['id']].append(t)
        T+=[(n['id'],n['text'],' '.join(g[n['id']]),c['language']) for n in c['notes']]
    if tell: print('   ',len(J),'stretches, mean',round(sum(j[2]-j[1] for j in J)/16000/len(J),1),'s')
    with Pool(4) as q: return dict(q.map(_c,T))
