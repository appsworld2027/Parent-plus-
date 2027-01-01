import sys; sys.path.insert(0,'REAL_VOICES_FOLDER/tools')
from trial import *; from cutter import levels,spoken
# what the cutter leaves out INSIDE the recordings: where, how loud, against the loudness of that recording
for l in('mixed','hi','en'):
    tot=0;ins=0;why=collections.Counter()
    for c in CL['a']:
        if c['language']!=l: continue
        s=rd(f"half/{c['id']}.pcm"); p=cut(s); L=levels(s); k=np.zeros(len(L),bool)
        for a,b in p: k[a//320:b//320]=True
        sp=spoken(L,5,-62)
        for n in c['notes']:
            a,b=int(n['from']*50),int(n['to']*50); loud=np.sort(L[a:b])[-(b-a)//2:].mean(); o=~k[a:b]; ins+=b-a; tot+=o.sum()
            head=np.argmin(o) if o[0] else 0; tail=np.argmin(o[::-1]) if o[-1] else 0
            q=o&(L[a:b]>loud-20)
            if q.sum()>=5 and l=='mixed': print(f"  {c['id']} note {n['from']:.1f}-{n['to']:.1f} loud {loud:.0f} dB, left out {o.sum()/50:.1f}s (start {head/50:.1f} end {tail/50:.1f}); within 20 dB of the voice {q.sum()/50:.1f}s; floor there {np.percentile(L[max(0,a-1500):a+50],10):.0f}")
            why['quiet voice']+=q.sum()
    print(l,f'inside recordings {ins/50:.0f}s, left out {tot/50:.1f}s, of it as loud as speech (within 20 dB) {why["quiet voice"]/50:.1f}s')
