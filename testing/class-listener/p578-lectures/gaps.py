import sys; sys.path.insert(0,'REAL_VOICES_FOLDER/tools')
from real import *; from cutter import levels,spoken
st=sys.argv[1]; r={k:float(v) for k,v in (q.split('=') for q in sys.argv[2].split(','))}; J=[]
for c in SETS[st]:
    if c['half']=='a': s=rd(f"{st}/{c['id']}.pcm"); sp=spoken(levels(s),5,-62); J+=[((f"{st}/{c['id']}.pcm",a,b,c['language']),sp[a//320:b//320]) for a,b in cut(s,**r)]
h=hear('shruti',[j for j,_ in J]); by=collections.defaultdict(lambda:[0,0.,0.,0.,0.,0]); 
for j,sp in J:
    w=h[j]; n=len(sp)/50; k='%02d-%02d'%(int(n//5)*5,int(n//5)*5+5); v=by[k]; v[0]+=1; v[1]+=n; v[2]+=len(w); said=sp.sum()/50
    e=[0]+[x for t,a,b in w for x in(a,b)]+[n]; g=[(e[i],e[i+1]) for i in range(0,len(e),2)]; miss=[sp[int(a*50):int(b*50)].sum()/50 for a,b in g]; v[3]+=sum(m for m in miss if m>1.5); v[4]+=miss[-1] if miss[-1]>1.5 else 0; v[5]+=miss[-1]>1.5
    big=[(round(a,1),round(b,1)) for (a,b),m in zip(g,miss) if m>2.5]
    if big and len(sys.argv)>3: print(j[0][5:22],f'{j[1]/16000:.1f}+{n:.1f}s','words',len(w),'speech without a word at',big)
print('stretch s: number, words per s, speech without words (s) in the middle+end, at the end, how many end early')
for k,v in sorted(by.items()): print(k,v[0],round(v[2]/v[1],2),round(v[3],1),round(v[4],1),v[5])
