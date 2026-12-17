const L=require('./lib2');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.parentIn(p,'qa-q75-parenta@example.test');await p.waitForTimeout(5000);
await p.getByRole('button',{name:'Thank you'}).first().click();await p.waitForTimeout(3000);
let t=await L.body(p);let i=t.indexOf('Let your coach know');console.log('REACT',t.slice(i,i+300));await L.shot(p,'PA4','parenta-react');
await p.getByRole('textbox',{name:'Message'}).fill('Thank you! Meera loved the tree. Can she bring her own pencils on Thursday?');await p.getByRole('button',{name:'Send message'}).click();await p.waitForTimeout(4000);
t=await L.body(p);i=t.indexOf('Messages with');console.log('MSG',t.slice(i,i+500));await L.shot(p,'PA4','parenta-msg');
console.log(JSON.stringify(w));await b.close();})().catch(e=>console.error(e.message));
