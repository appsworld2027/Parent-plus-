const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
const log=[];const t0=Date.now();const T=()=>((Date.now()-t0)/1000).toFixed(1);
p.on('response',async r=>{const u=r.url();if(u.includes('supabase.co/')&&!u.includes('/auth/'))log.push(T()+' '+r.request().method()+' '+u.split('supabase.co/')[1].slice(0,60)+' '+r.status())});
p.on('requestfailed',r=>log.push(T()+' FAILED '+r.url().slice(-60)+' '+(r.failure()||{}).errorText));
await L.menu(p,'Quick start');
await p.getByLabel('Class name').fill('Skating Pro 8 PM');await p.getByLabel(/Start time today/).fill('22:30');
const names=['Aditi','Bhavya','Chirag','Dhruv','Esha','Farhan','Gauri','Harsh','Ishaan','Jiya'];
await p.getByLabel('First names, one per line').fill(names.join('\n'));
await p.getByRole('button',{name:'Create my class'}).click();
for(let i=0;i<50;i++){await p.waitForTimeout(2000);const t=await L.body(p);if(!/Setting up/.test(t))break;}
console.log('T1',T());console.log((await L.body(p)).slice(0,420));
await L.shot(p,'Q74-QS-partial','after1');
await p.getByRole('button',{name:'Create my class'}).click();
for(let i=0;i<50;i++){await p.waitForTimeout(2000);const t=await L.body(p);if(!/Setting up/.test(t))break;}
console.log('T2',T());console.log((await L.body(p)).slice(0,420));await L.shot(p,'Q74-QS-partial','after2');
console.log(log.join('\n'));await b.close();})().catch(e=>{console.error(e.message)});
