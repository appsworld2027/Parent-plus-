# run.py <engine> <sets...>: every utterance alone (and, for --cut, the stretches the app cut in the classes) -> results/<engine>.<set>.json
import sys,json,time,os,resource,numpy as np
eng=sys.argv[1]; sets=sys.argv[2:]; M='models/'; T=2
import sherpa_onnx as so
def one(r):
    def f(x,l):
        s=r.create_stream(); s.accept_waveform(16000,x); r.decode_stream(s); return s.result.text
    return f
if eng=='wsmall':  # language told: Hindi for Hindi and mixed
    R={l:so.OfflineRecognizer.from_whisper(encoder=M+'wsmall/small-encoder.int8.onnx',decoder=M+'wsmall/small-decoder.int8.onnx',tokens=M+'wsmall/small-tokens.txt',language=l,num_threads=T) for l in('hi','en')}
    hear=lambda x,l:one(R['en' if l=='en' else 'hi'])(x,l)
elif eng=='indic': r=so.OfflineRecognizer.from_nemo_ctc(model=M+'indic/model.int8.onnx',tokens=M+'indic/tokens.txt',num_threads=T); hear=one(r)
elif eng=='qwen3':
    r=so.OfflineRecognizer.from_qwen3_asr(conv_frontend=M+'qwen3/conv_frontend.onnx',encoder=M+'qwen3/encoder.int8.onnx',decoder=M+'qwen3/decoder.int8.onnx',tokenizer=M+'qwen3/tokenizer',num_threads=T); hear=one(r)
elif eng.startswith('nemotron'):
    r=so.OnlineRecognizer.from_transducer(tokens=M+'nemotron/tokens.txt',encoder=M+'nemotron/encoder.int8.onnx',decoder=M+'nemotron/decoder.int8.onnx',joiner=M+'nemotron/joiner.int8.onnx',num_threads=T)
    L=(lambda l:'auto') if eng.endswith('auto') else (lambda l:'en' if l=='en' else 'hi')
    def hear(x,l):
        s=r.create_stream(); s.set_option('language',L(l)); s.accept_waveform(16000,x); s.accept_waveform(16000,np.zeros(16000,np.float32)); s.input_finished()
        while r.is_ready(s): r.decode_stream(s)
        return r.get_result(s)
os.makedirs('results',exist_ok=True)
for st in sets:
    out=[];cpu=wall=sec=0
    for x in json.load(open(f'sounds/{st}/list.json')):
        if x['kind']!='note': continue
        a=np.fromfile(f"sounds/{st}/{x['id']}.pcm",'<i2').astype(np.float32)/32768
        c,t=time.process_time(),time.time(); w=hear(a,x['language']); cpu+=time.process_time()-c; wall+=time.time()-t; sec+=len(a)/16000
        out.append(dict(id=x['id'],lang=x['language'],ref=x['notes'][0]['text'],hyp=w))
    mem=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss//1024
    json.dump(dict(engine=eng,set=st,cpu=cpu/sec,wall=wall/sec,mem=mem,rows=out),open(f'results/{eng}.{st}.json','w'),ensure_ascii=False)
    print(eng,st,len(out),f'cpu {cpu/sec:.3f} wall {wall/sec:.3f} s/s, {mem} MB',flush=True)
    for l in('hi','en','mixed'): print('  ',next(f"{o['ref'][:90]} => {o['hyp'][:110]}" for o in out if o['lang']==l))
