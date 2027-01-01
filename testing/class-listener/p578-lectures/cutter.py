# Cutter.kt in Python, for trying rules; checked against the Kotlin one (same.py)
import numpy as np
D=dict(short=15.,pause=.4,long=28.,silence=2.,edge=.5,over=5.,still=-62.)
def levels(s):
    n=len(s)//320; f=s[:n*320].astype(np.int64).reshape(-1,320); e=(f*f).sum(1)
    with np.errstate(divide='ignore'): return np.maximum(-100,np.where(e==0,-100,10*np.log10(e/320/(32768.*32768))))
def spoken(l,over,still):
    out=np.zeros(len(l),bool); floor=-100.; asked=0
    for i,v in enumerate(l):
        if i+1>=100:
            if asked%10==0: w=np.sort(l[max(0,i-1499):i+1]); floor=w[len(w)//10]
            asked+=1
        out[i]=v>still and v>floor+over
    return out
def cut(s,**r):
    r={**D,**r}; l=levels(s); sp=spoken(l,r['over'],r['still']); at=lambda x:int(x*50); out=[]; a=0  # a: first frame kept
    for t in range(1,len(l)+1):
        n=t-a; w=sp[a:t]; ix=np.flatnonzero(w)
        if len(ix)==0:
            if n>at(r['edge'])+50: a+=n-at(r['edge'])
            continue
        st,la=ix[0],ix[-1]; q=n-1-la
        if st>at(r['edge'])+50: a+=st-at(r['edge']); continue
        tr=min(n,la+1+at(r['edge']))
        if q>=at(r['silence']): nx=n-at(r['edge']); out.append((a*320,(a+min(tr,nx))*320)); a+=nx; continue
        if n>=at(r['short']) and q>=at(r['pause']): m=n-q//2; out.append((a*320,(a+m)*320)); a+=m; continue
        if n>=at(r['long']):
            lo=l[a:t]; best=n; least=1e9
            for i in range(at(r['short']),n-10+1):
                v=lo[i:i+10].sum()
                if v<least: least=v; best=i+5
            out.append((a*320,(a+best)*320)); a+=best
    w=sp[a:]
    if w.any(): n=len(w); tr=min(n,np.flatnonzero(w)[-1]+1+at(r['edge'])); out.append((a*320,(a+tr)*320))
    return out
