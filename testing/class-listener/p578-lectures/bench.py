# bench.py: cached hearing of any stretch by the app's own Kotlin; halves by speaker; classes joined per half; scores
import json,os,subprocess,sys,random,numpy as np,collections,hashlib
W='REAL_VOICES_FOLDER/'; sys.path.insert(0,W+'tools'); from score import count
ENV=dict(os.environ,JAVA_TOOL_OPTIONS=os.environ.get('JAVA_TOOL_OPTIONS','')+' -Xmx900m',JAVA_OPTS='-Djava.library.path='+W+'lib:'+W+'jni/sherpa-onnx-v1.13.8-linux-x64-jni/lib')
BIN=dict(shruti='ears-old',indic='ears-old',shruti2='ears/build/install/ears'); ARG=dict(shruti2='shruti')
MODEL={'shruti':'REPO_FOLDER/listener/modules/hear/native/assets/shruti.cact','indic':W+'models/indic'}
def rd(f): return np.fromfile(W+'sounds/'+f,'<i2')
def hear(engine,jobs,procs=2):
    """jobs: (file,first,end,lang) -> {job: [[word,from,to]]}; cached on disk by engine"""
    c=W+f'results/cache-{engine}.jsonl'; have={}
    if os.path.exists(c):
        for l in open(c):
            d=json.loads(l); have[d['key']]=d['words']
    k=lambda j:f"{W}sounds/{j[0]} {j[1]} {j[2]} {j[3]}"; todo=sorted({k(j) for j in jobs}-set(have)); 
    if todo:
        ps=[]
        for p in range(procs):
            t=todo[p::procs]
            if not t: continue
            inp=W+f'results/todo-{engine}-{os.getpid()}-{p}'; open(inp,'w').write('\n'.join(t)+'\n'); ps.append((subprocess.Popen([W+BIN[engine]+'/bin/ears','hear',ARG.get(engine,engine),MODEL[ARG.get(engine,engine)]],stdin=open(inp),stdout=open(inp+'.out','w'),stderr=open(inp+'.err','w'),env=ENV),inp))
        for p,i in ps:
            if p.wait(): raise SystemExit(open(i+'.err').read()[-1500:])
            s=open(i+'.out').read(); open(c,'a').write(s)
            for l in s.splitlines(): d=json.loads(l); have[d['key']]=d['words']
    return {j:have[k(j)] for j in jobs}
