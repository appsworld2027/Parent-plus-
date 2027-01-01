import sys; sys.path.insert(0,'REAL_VOICES_FOLDER/tools')
from bench import *
# halves by speaker (fleurs, whose speakers are not told: by sentence); classes of ten utterances with pauses of 0.7 to 6 s, as in build.py, each of one half only
refs=json.load(open(W+'sounds/refs.json')); sp=lambda r:'f-'+r['id'] if r['speaker']=='?' else r['speaker'][:-1] if r['lang']=='hi' else r['speaker']
half={}
for l in('hi','en','mixed'):
    for k,s in enumerate(sorted({sp(r) for r in refs if r['lang']==l})): half[s]='ab'[k%2]
half.update({'h13_9702':'a','h14_9725':'a','h13_1955':'b'})
H={r['id']:half[sp(r)] for r in refs}; json.dump(H,open(W+'results/halves.json','w'))
N=np.random.default_rng(5); out=[]; os.makedirs(W+'sounds/half',exist_ok=True)
for h in 'ab':
    for l in('hi','en','mixed'):
        u=[r for r in refs if H[r['id']]==h and r['lang']==l]; print(h,l,len(u),len({sp(r) for r in u}),sum(len(r['text'].split()) for r in u),'words')
        PR=random.Random(3); PR.shuffle(u)
        for k in range(0,len(u),10):
            p=[];ins=[];at=0
            for r in u[k:k+10]:
                x=rd(f"clean/{r['id']}.pcm").astype(float); fr=x[:len(x)//1600*1600].reshape(-1,1600); m=(fr**2).mean(1); q=fr[np.argmin(m+1e18*(m==0))]
                g=N.standard_normal(int((.7+PR.random()**2*5.3)*16000))*np.sqrt(np.mean(q**2)); p.append(g); at+=len(g); ins.append(dict(id=r['id'],text=r['text'],**{'from':at/16000,'to':(at+len(x))/16000})); p.append(x); at+=len(x)
            i=f'{h}-{l}-class-{k//10}'; np.clip(np.round(np.concatenate(p)),-32768,32767).astype('<i2').tofile(W+f'sounds/half/{i}.pcm'); out.append(dict(id=i,kind='class',half=h,language=l,told=l,room='quiet',seconds=at/16000,notes=ins))
json.dump(out,open(W+'sounds/half/list.json','w'),ensure_ascii=False)
