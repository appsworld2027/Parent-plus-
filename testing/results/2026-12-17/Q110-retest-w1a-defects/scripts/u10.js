const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const net=[];
p.on('response',async r=>{if(/signal|class_signal/i.test(r.url()))net.push(r.request().method()+' '+r.status()+' '+r.url().split('supabase.co')[1].slice(0,70)+' '+(await r.text().catch(()=>'')).slice(0,120));});
await L.parentIn(p,'qa-q110-parenta@example.test');await p.getByRole('button',{name:'Running late'}).first().waitFor({timeout:60000});await p.waitForTimeout(2000);
const n=await p.getByRole('button',{name:'Running late'}).count();console.log('signal cards',n);
const res=[];for(let i=0;i<n;i++){await p.getByRole('button',{name:'Running late'}).nth(i).click();await p.waitForTimeout(2500);const al=(await p.getByRole('alert').allInnerTexts()).join(' / ');const t=await full(p);res.push(i+': '+(al||t.match(/(Sent|Your coach|could not|Try again|retry)[^|]*/i)?.[0]||'no visible feedback'));}
console.log(res.join('\n'));console.log(net.join('\n'));const e=await L.shot(p,'Q110-6318','signals');
const bad=res.some(x=>/retry|try again|could not/i.test(x));
L.R('QA-DEF-6318',bad?'STILL FAILS':'FIXED ON THIS BUILD',`parent Home > Today's class shows ${n} identical cards "Saturday Sketch Club" (no time on the card) and offers Running late / Missing today / Dropped off on every one, including a class that ended 4 hours earlier. Tapping Running late on each: ${res.join(' || ')}. Network: ${net.slice(0,6).join(' ; ')}`,e);
await b.close();})().catch(e=>console.log('ERR',e.message.slice(0,200)));
