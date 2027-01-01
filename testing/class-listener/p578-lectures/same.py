import sys; sys.path.insert(0,'REAL_VOICES_FOLDER/tools')
from bench import *; from cutter import cut
fs=[x['id'] for x in json.load(open(W+'sounds/half/list.json'))]
for a in((15,28),(4,8)):
    r=subprocess.run([W+'ears/build/install/ears/bin/ears','cut',*map(str,a)],input='\n'.join(W+f'sounds/half/{f}.pcm' for f in fs),capture_output=True,text=True,env=ENV)
    bad=0
    for f,l in zip(fs,r.stdout.splitlines()):
        k=[tuple(p) for p in json.loads(l)['parts']]; p=cut(rd(f'half/{f}.pcm'),short=a[0],long=a[1])
        if k!=p: bad+=1; print(f,k[:3],p[:3])
    print(a,len(fs),'files, differing',bad)
