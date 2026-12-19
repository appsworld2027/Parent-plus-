const L=require('./lib2');
(async()=>{const b=await L.launch();
for(const [em,msg] of [['coach','QA Q75 coach note two: art kits are ready.'],['owner','QA Q75 owner note: fee reminders next week.']]){const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signin(p,`qa-q75-${em}@example.test`);await p.waitForTimeout(12000);
await p.getByRole('button',{name:'Batch Drawing batch'}).click();await p.waitForTimeout(1500);
await p.getByRole('textbox',{name:'Announcement message'}).fill(msg);
await p.getByRole('button',{name:'Post announcement'}).click();
for(const s of [1,3,8]){await p.waitForTimeout(s*1000);const t=await L.body(p);const i=t.indexOf('Announce to a batch');console.log(em,'t+',s,t.slice(i,i+260));}
console.log(em,'box value after:',await p.getByRole('textbox',{name:'Announcement message'}).inputValue());await L.shot(p,'AS8',em+'-announce3');console.log(JSON.stringify(w));await c.close();}
await b.close();})().catch(e=>console.error(e.message));
