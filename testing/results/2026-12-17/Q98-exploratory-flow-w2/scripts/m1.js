const L=require('./lib');const {shot,body,alerts}=L;
(async()=>{const b=await L.launch();
const c=await L.ctx(b);const q=await c.newPage();await L.parentIn(q,'qa-q98-parentb@example.test');console.log('ready',await L.ready(q,'Send message'));
const m=q.getByPlaceholder('Write a message');await m.fill('Meera had a fever today, sorry she missed class. Can she catch up on Saturday? Thanks 🙏');
console.log('btn disabled?',await q.getByRole('button',{name:'Send message'}).isDisabled());
const t0=Date.now();await q.getByRole('button',{name:'Send message'}).click();
for(let i=0;i<15;i++){await q.waitForTimeout(1000);const t=await body(q);if(/Meera had a fever/.test(t.slice(t.indexOf('Messages with'),t.indexOf('Messages with')+700)))break;}
const t=await body(q);console.log('P after',Date.now()-t0,t.match(/Messages with.{0,420}/)?.[0],await alerts(q));await shot(q,'m1','parent-sent');
await b.close();})();
