from real import *
from cutter import levels
import bench,trial,real as R_
_orig=bench.hear
def said(s,over=5.,still=-62.):
    l=levels(s); 
    if not len(l): return np.zeros(0,bool)
    return (l>still)&(l>np.sort(l)[len(l)//10]+over)
def holes(words,sp,n,least):
    """parts (in frames) of a stretch in which somebody speaks for `least` s and more, and no word was written"""
    out=[]; at=0.
    for a,b in [(w[1],w[2]) for w in words]+[(n/50,n/50)]:
        x,y=int(at*50+.999),int(a*50)
        if y>x and sp[x:y].sum()>=least*50: f=x+int(np.argmax(sp[x:y])); out.append((max(x,f-15),y))
        at=max(at,b)
    return out
STAT=collections.Counter()
def voice(s,words,near):
    """frames about as loud as the words already heard in the stretch; no words: nothing to compare with, nothing heard again"""
    l=levels(s); m=np.zeros(len(l),bool)
    for _,a,b in words: m[int(a*50):int(b*50)+1]=True
    if not m.any(): return np.zeros(len(l),bool)
    return l>10*np.log10(np.mean(10**(l[m]/10)))-near
def again(engine,jobs,least=1.5,rounds=4,near=None):
    res={j:list(w) for j,w in _orig(engine,jobs).items()}; 
    if engine!='shruti': return res
    snd={}; SP={}; todo=[]; STAT.clear()
    for j in res:
        snd.setdefault(j[0],rd(j[0])); sp=SP[j]=said(snd[j[0]][j[1]:j[2]])&(True if near is None else voice(snd[j[0]][j[1]:j[2]],res[j],near)); STAT['s']+=(j[2]-j[1])/16000
        todo+=[(j,x,y) for x,y in holes(res[j],sp,len(sp),least)]
    for _ in range(rounds):
        if not todo: break
        q={(j,x,y):(j[0],j[1]+x*320,min(j[2],j[1]+y*320) if y*320+320<=j[2]-j[1] else j[2],j[3]) for j,x,y in todo}; h=_orig(engine,list(q.values())); new=[]
        for (j,x,y),k in q.items():
            STAT['again s']+=(k[2]-k[1])/16000; STAT['again']+=1; w=[[t,a+x/50,b+x/50] for t,a,b in h[k]]; STAT['words']+=len(w)
            if not w: continue
            res[j]=sorted(res[j]+w,key=lambda z:z[1]); sp=SP[j]
            new+=[(j,x+a,x+b) for a,b in holes([[t,a-x/50,b-x/50] for t,a,b in w],sp[x:y],y-x,least)]
        todo=new
    return res
def use(**k):
    f=(lambda e,J,procs=2:again(e,J,**k)) if k else _orig
    trial.hear=f; R_.hear=f
