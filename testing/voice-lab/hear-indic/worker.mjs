// Trial of 30 Dec 2026, not shipped: IndicConformer Hindi in Chromium. Numbers and what is needed: ../hear-MEASURED.md
import * as ort from './ort.wasm.min.mjs'; import { features, decode, readTokens, readWav } from './asr.mjs';
ort.env.wasm.numThreads=1; ort.env.wasm.wasmPaths=new URL('./',self.location.href).href;
self.onmessage=async({data:{base,names}})=>{ try{ const t0=performance.now();
 const buf=await (await fetch(base+'model.int8.onnx')).arrayBuffer(), tok=readTokens(await (await fetch(base+'tokens.txt')).text()), t1=performance.now();
 const sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',buf))].map(b=>b.toString(16).padStart(2,'0')).join(''), t2=performance.now();
 const s=await ort.InferenceSession.create(new Uint8Array(buf),{executionProviders:['wasm']}); 
 postMessage({iso:self.crossOriginIsolated,bytes:buf.byteLength,sha,fetchMs:t1-t0|0,hashMs:t2-t1|0,sessionMs:performance.now()-t2|0});
 for(const n of names){ const pcm=readWav(await (await fetch((n.includes('/')?'':'v/')+n+'.wav')).arrayBuffer()),a=performance.now(),x=features(pcm),c=performance.now();
  const r=(await s.run({audio_signal:new ort.Tensor('float32',x.data,[1,80,x.T]),length:new ort.Tensor('int64',[BigInt(x.T)],[1])})).logprobs,w=decode(r.data,r.dims[1],257,tok);
  postMessage({n,text:w.map(q=>q.word).join(' '),sec:pcm.length/16000,fe:c-a|0,ms:performance.now()-a|0,words:w}); }
 postMessage({done:1}); }catch(e){postMessage({error:String(e&&e.stack||e),done:1});} };
