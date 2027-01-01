import sys; sys.path.insert(0,'REAL_VOICES_FOLDER/tools')
import fsspec,pyarrow.parquet as pq,io,soundfile as sf
from bench import *
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import resample_poly
B='https://huggingface.co/datasets/dianavdavidson/MUCS-Hinglish/resolve/main/data/test-0000%d-of-00002.parquet'
R=json.load(open(W+'data/mucs.json')); by=collections.defaultdict(dict); [by[r['speaker_id']].__setitem__(int(r['segment_part']),r) for r in R]
H=json.load(open(W+'results/halves.json')); old={r['speaker']:H[r['id']] for r in json.load(open(W+'sounds/refs.json')) if r['lang']=='mixed'}
rest=[s for s in sorted(by) if s not in old]; half={**old,**{s:'ab'[k%2] for k,s in enumerate(rest)}}
plan={}
for s in sorted(by):
    d=by[s]; ks=sorted(d); mid=ks[len(ks)//3]; run=[]; k=mid
    while len(run)<14 and k in d: run.append(d[k]); k+=1
    if len(run)>=8: plan[s]=run
need=sorted({(int(r['f']),int(r['g'])) for v in plan.values() for r in v}); print(len(plan),'lectures',len(need),'parts of the files',collections.Counter(half[s] for s in plan))
def get(q):
    f=pq.ParquetFile(fsspec.open(B%q[0],block_size=1<<20).open()); a=f.read_row_group(q[1],columns=['audio'])['audio']; return q,{int(r['k']):a[int(r['k'])].as_py()['bytes'] for v in plan.values() for r in v if (int(r['f']),int(r['g']))==q}
with ThreadPoolExecutor(8) as p: A=dict(p.map(get,need))
def load(b):
    x,r=sf.read(io.BytesIO(b),dtype='float64'); x=x if x.ndim==1 else x.mean(1); return x if r==16000 else resample_poly(x,16000,r)
os.makedirs(W+'sounds/lect',exist_ok=True); out=[]; jump=[];tot=0
for s,v in plan.items():
    xs=[load(A[int(r['f']),int(r['g'])][int(r['k'])]) for r in v]; ins=[];at=0;keep=[]
    for r,x in zip(v,xs):
        if at/16000+len(x)/16000>110: break
        ins.append(dict(id=r['segment_id'],text=r['transcript'],**{'from':at/16000,'to':(at+len(x))/16000})); at+=len(x); keep.append(x)
    for p,q in zip(keep,keep[1:]): jump.append(abs(p[-1]-q[0])/(np.abs(np.diff(p[-400:])).max()+np.abs(np.diff(q[:400])).max()+1e-4))
    i=f'{half[s]}-lect-{s}'; np.clip(np.round(np.concatenate(keep)*32768),-32768,32767).astype('<i2').tofile(W+f'sounds/lect/{i}.pcm'); out.append(dict(id=i,kind='class',half=half[s],language='mixed',told='mixed',seconds=at/16000,notes=ins)); tot+=at/16000
json.dump(out,open(W+'sounds/lect/list.json','w'),ensure_ascii=False); print(len(out),'lectures',round(tot),'s', {h:(sum(o['half']==h for o in out),sum(len(n['text'].split()) for o in out if o['half']==h for n in o['notes'])) for h in 'ab'}); print('sample jump at joins, share below the normal step:',np.mean(np.array(jump)<=1).round(2),len(jump))
