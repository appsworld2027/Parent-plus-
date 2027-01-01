# three sets of real voices -> sounds/<id>.pcm (16 kHz mono 16 bit) + list.json in the form RealShrutiTest reads
import json,random,re,io,os,csv,tarfile,collections,numpy as np,soundfile as sf,fsspec,pyarrow.parquet as pq
from scipy.signal import resample_poly,fftconvolve
from math import gcd
R=random.Random(7); N=np.random.default_rng(7); U=[]   # U: id,lang,src,speaker,text,audio float
def load(b):
    x,r=sf.read(io.BytesIO(b) if isinstance(b,bytes) else b,dtype='float64'); x=x if x.ndim==1 else x.mean(1)
    return x if r==16000 else resample_poly(x,16000//gcd(r,16000),r//gcd(r,16000))
sec=lambda s:sum(float(p)*m for p,m in zip(s.split(':'),(3600,60,1)))
# Hindi spontaneous (humyn-labs) : 14 of each of the three Hindi talks, 3..25 s, no overlap with the other speaker
for n in ('h13_9702','h13_1955','h14_9725'):
    t=json.load(open(f'data/humyn/{n}.json')); x=load(f'data/humyn/{n}.wav'); ok=[]
    for i,s in enumerate(t):
        a,b=sec(s['start']),sec(s['end']); near=[o for j,o in enumerate(t) if j!=i and sec(o['end'])>a+.05 and sec(o['start'])<b-.05]
        if 3<=b-a<=25 and not near and len(s['text'].split())>=6 and not re.search(r'\d',s['text']): ok.append((s,a,b))
    print(n,len(ok))
    for k,(s,a,b) in enumerate(sorted(R.sample(ok,min(14,len(ok))),key=lambda q:q[1])): U.append((f'hi-{n}-{k}','hi','talk',n+s['speaker'][-1],s['text'],x[int(max(0,a-.1)*16000):int((b+.1)*16000)]))
rows=[r for r in csv.reader(open('data/fleurs/test.tsv'),delimiter='\t',quoting=csv.QUOTE_NONE) if not re.search(r'[\dA-Za-z]',r[2])]; seen=set(); pick={}
R.shuffle(rows)
for r in rows:
    if r[0] not in seen and len(pick)<14: seen.add(r[0]); pick[r[1]]=r
for m in (T:=tarfile.open('data/fleurs/test.tar.gz')):
    b=os.path.basename(m.name)
    if b in pick: U.append((f'hi-fleurs-{pick[b][0]}','hi','read','?',pick[b][2],load(T.extractfile(m).read())))
# English: EdAcc, Indian accent, talk; 5 speakers
me=[r for r in json.load(open('data/edacc/meta.json')) if r['accent']=='Indian English' and 3<=r['duration_sec']<=25 and len(r['text'].split())>=6 and not re.search(r'IGNORE|FOREIGN|OVERLAP|\d',r['text'])]
by=collections.defaultdict(list); [by[r['speaker']].append(r) for r in me]; sel=[]
for s,l in sorted(by.items()): sel+=R.sample(l,min(13,len(l)))
print({s:len(l) for s,l in by.items()}); cache={}
for r in sel:
    key=(r['f'],r['g'])
    if key not in cache: cache[key]=pq.ParquetFile(fsspec.open(f"https://huggingface.co/datasets/changelinglab/edacc-l1cls/resolve/main/data/{r['f']}.parquet").open()).read_row_group(r['g'],columns=['audio'])['audio']
    U.append((f"en-{r['speaker']}-{r['k']}",'en','talk',r['speaker'],re.sub(r'<[^>]*>','',r['text']).lower(),load(cache[key][r['k']].as_py()['bytes'])))
cache.clear()
# mixed: OpenSLR 104 test (MUCS) through the parquet copy
f=pq.ParquetFile(fsspec.open('https://huggingface.co/datasets/dianavdavidson/MUCS-Hinglish/resolve/main/data/test-00000-of-00002.parquet',block_size=1<<20).open()); c=[]
for g in range(f.metadata.num_row_groups):
    for k,r in enumerate(f.read_row_group(g,columns=['transcript','speaker_id','ratio_english_words']).to_pylist()):
        if r['ratio_english_words']>=.2 and 8<=len(r['transcript'].split())<=45 and not re.search(r'\d',r['transcript']): c.append((g,k,r))
sp=collections.defaultdict(list); [sp[q[2]['speaker_id']].append(q) for q in c]; print('mixed speakers',{s:len(l) for s,l in sp.items()})
ch=[]; order=list(sp.values())
while len(ch)<50 and any(order):
    for l in order:
        if l and len(ch)<50: ch.append(l.pop(R.randrange(len(l))))
gs=sorted({q[0] for q in ch})[:16]
for g in gs:
    a=f.read_row_group(g,columns=['audio'])['audio']
    for q in ch:
        if q[0]==g:
            x=load(a[q[1]].as_py()['bytes'])
            if len(x)<28*16000: U.append((f'mixed-{g}-{q[1]}','mixed','lecture',q[2]['speaker_id'],q[2]['transcript'],x))
i16=lambda x:np.clip(np.round(x*32768),-32768,32767).astype('<i2')
db=lambda x:20*np.log10(np.sqrt(np.mean(x**2))+1e-9)
for l in('hi','en','mixed'): u=[q for q in U if q[1]==l]; print(l,len(u),'utt',sum(len(q[5]) for q in u)//16000,'s',len({q[3] for q in u}),'speakers',sum(len(q[4].split()) for q in u),'words','level dBFS median',round(np.median([db(q[5]) for q in u]),1))
# echo: 0.5 s room, direct sound 6 dB over the echo; hall: 6 other voices far away + falling-spectrum noise
def far(x,lang):
    n=int(.5*16000); h=N.standard_normal(n)*10**(-3*np.arange(n)/n); h[:int(.004*16000)]=0; h*=np.sqrt(.25/np.sum(h**2)); h[0]=1; y=fftconvolve(x,h)[:len(x)]
    z=np.zeros(len(x))
    for q in R.sample([u for u in U if u[1]!=lang],6): v=np.resize(q[5]/10**(db(q[5])/20),len(x)); z+=v
    hh=N.standard_normal(16000)*10**(-3*np.arange(16000)/16000); z=fftconvolve(z,hh)[:len(x)]; z/=10**(db(z)/20)
    w=np.fft.rfft(N.standard_normal(len(x))); w[1:]/=np.sqrt(np.arange(1,len(w))); w=np.fft.irfft(w,len(x)); w/=10**(db(w)/20)
    m=(z+w)/10**(db(z+w)/20); return y+m*10**((db(y)-10)/20)
def put(folder,us,f):
    os.makedirs(folder,exist_ok=True); L=[]
    def keep(id,kind,l,x,inside): i16(x).tofile(f'{folder}/{id}.pcm'); L.append(dict(id=id,kind=kind,language=l,room='quiet',told=l,seconds=len(x)/16000,notes=inside))
    for l in('hi','en','mixed'):
        u=[(q[0],q[4],f(q[5],l)) for q in us if q[1]==l]
        for id,t,x in u: keep(id,'note',l,x,[dict(id=id,text=t)])
        PR=random.Random(3)
        for k in range(0,len(u),10):   # classes: ten utterances with pauses of 0.7 to 6 s; the pause holds the same noise level as the quietest 0.1 s before
            p=[];ins=[];at=0
            for id,t,x in u[k:k+10]:
                fr=x[:len(x)//1600*1600].reshape(-1,1600); q=fr[np.argmin((fr**2).mean(1)+1e9*((fr**2).mean(1)==0))]; gap=N.standard_normal(int((.7+PR.random()**2*5.3)*16000))*np.sqrt(np.mean(q**2))
                p.append(gap); at+=len(gap); ins.append(dict(id=id,text=t,**{'from':at/16000,'to':(at+len(x))/16000})); p.append(x); at+=len(x)
            keep(f'{l}-class-{k//10}','class',l,np.concatenate(p),ins)
    json.dump(L,open(f'{folder}/list.json','w'),ensure_ascii=False)
put('sounds/clean',U,lambda x,l:x)
sub=[q for l in('hi','en','mixed') for q in (lambda u:u[::max(1,len(u)//20)][:20])([q for q in U if q[1]==l])]
F={q[0]:far(q[5],q[1]) for q in sub}; byx={id(q[5]):q[0] for q in sub}; fx=lambda x:F[byx[id(x)]]
put('sounds/sub',sub,lambda x,l:x); put('sounds/q20',sub,lambda x,l:x/10); put('sounds/q30',sub,lambda x,l:x*10**-1.5)
put('sounds/far',sub,lambda x,l:fx(x)); put('sounds/far20',sub,lambda x,l:fx(x)/10)
def up(x): x=i16(x)/32768; return x*min(10**((-20-db(x))/20), .98/np.abs(x).max())
put('sounds/q30up',sub,lambda x,l:up(x*10**-1.5)); put('sounds/far20up',sub,lambda x,l:up(fx(x)/10))
json.dump([dict(id=q[0],lang=q[1],src=q[2],speaker=q[3],text=q[4],sub=q in sub if False else q[0] in F) for q in U],open('sounds/refs.json','w'),ensure_ascii=False,indent=0)
