# greedy (beam 1); altslate whisper-small-hinglish q5_0 in whisper.cpp, 2 threads, -l en -nf as its card says; also any other ggml file
import sys,json,subprocess,os,re,wave
name,model,sets=sys.argv[1],sys.argv[2],sys.argv[3:]
for st in sets:
    L=[x for x in json.load(open(f'sounds/{st}/list.json')) if x['kind']=='note' and x['language']!='en']; d=f'wav/{st}'; os.makedirs(d,exist_ok=True)
    for x in L:
        w=wave.open(f"{d}/{x['id']}.wav",'wb'); w.setparams((1,2,16000,0,'NONE','')); w.writeframes(open(f"sounds/{st}/{x['id']}.pcm",'rb').read()); w.close()
    r=subprocess.run(['/usr/bin/env','python3','-I','-c','import resource,subprocess,sys;p=subprocess.run(sys.argv[1:],stderr=subprocess.DEVNULL);u=resource.getrusage(resource.RUSAGE_CHILDREN);print("USE",u.ru_utime+u.ru_stime,u.ru_maxrss//1024,p.returncode)','src/wcpp/build/bin/whisper-cli','-m',model,'-l','hi','-nf','-bs','1','-bo','1','-t','2','-nt','-np','-oj']+sum([['-f',f"{d}/{x['id']}.wav"] for x in L],[]),capture_output=True,text=True)
    use=r.stdout[r.stdout.rfind('USE'):].split(); sec=sum(x['seconds'] for x in L); out=[]
    for x in L: out.append(dict(id=x['id'],lang=x['language'],ref=x['notes'][0]['text'],hyp=' '.join(t['text'] for t in json.load(open(f"{d}/{x['id']}.wav.json",errors='replace'))['transcription'])))
    json.dump(dict(engine=name,set=st,cpu=float(use[1])/sec,mem=int(use[2]),rows=out),open(f'results/{name}.{st}.json','w'),ensure_ascii=False); print(name,st,float(use[1])/sec,use[2:],flush=True)
    for l in('hi','mixed'): print('  ',next(f"{o['ref'][:90]} => {o['hyp'][:110]}" for o in out if o['lang']==l))
