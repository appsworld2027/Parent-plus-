import json,os,sys
D=os.path.dirname(os.path.abspath(__file__))+'/..'; J=D+'/results.json'
P='testing/2026-12-07/Q63-r3-continue2/'
def rec(i,st,reason,actual,ev,issue='',vp='390x844'):
    R=json.load(open(J)) if os.path.exists(J) else {}
    evl=[]
    for e in ev.split(';'):
        e=e.strip()
        if not e: continue
        if os.path.exists(D+'/'+e): evl.append(P+e)
        else: print('WARN missing evidence',i,e)
    R[i]=dict(status=st,reason=reason,actual=actual,ev=';'.join(evl),issue=issue,vp=vp)
    json.dump(R,open(J,'w'),indent=1)
