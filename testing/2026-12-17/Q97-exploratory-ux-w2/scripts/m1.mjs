import * as H from './hl.mjs';import {load,rpc,get,save,short,signin} from './lib.mjs';
const s=load();const C=s.coach;
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
await H.psignin(p,'qa-q97-parenta@example.test');console.log(await H.ready(p));
const msgIdx=async()=>{const t=await H.body(p);const i=t.indexOf('Messages with');return t.slice(i,i+500)};
console.log(await msgIdx());
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('textarea,input,button')].filter(e=>e.offsetParent).map(e=>[e.tagName,e.getAttribute('aria-label')||e.placeholder||(e.innerText||'').slice(0,25),e.maxLength>0?e.maxLength:'']).slice(-25))));
await p.getByText('Messages with',{exact:false}).first().scrollIntoViewIfNeeded();await H.shot(p,'M1','messages-section');
console.log(w.errs);await b.close();
