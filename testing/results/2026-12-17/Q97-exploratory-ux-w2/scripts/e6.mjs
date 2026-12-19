import * as H from './hl.mjs';import {load,rpc,save} from './lib.mjs';
const C=load().coach;
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
p.on('response',r=>{if(r.url().includes('supabase.co/rest')&&r.status()>=400)console.log('BAD',r.status(),r.url().split('/rest/v1/')[1].slice(0,80));});
const say=async(l,n=1200)=>{console.log('##',l);console.log((await H.body(p)).slice(0,n));await H.shot(p,'E6',l);};
await H.psignin(p,'qa-q97-parenta@example.test');await p.waitForTimeout(8000);await say('01-after-signin');
const btn=p.getByRole('button',{name:'Load saved family records'});
if(await btn.count()){await btn.click();await p.waitForTimeout(6000);await say('02-after-load-click');}
console.log(w.rpc.slice(-15));await b.close();
