const L=require('./lib');const {shot,body,alerts}=L;
(async()=>{const b=await L.launch();
const c=await L.ctx(b);const q=await c.newPage();await L.parentIn(q,'qa-q98-parentb@example.test');await q.waitForTimeout(12000);
await q.getByPlaceholder('Write a message').fill('Meera had a fever today, sorry she missed class. Can she catch up on Saturday? Thanks 🙏');
const s=q.getByRole('button',{name:'Send message'});console.log('disabledEmpty?');await s.click();await q.waitForTimeout(4000);
console.log('P after send:',(await body(q)).match(/Messages with.{0,500}/)?.[0],await alerts(q));await shot(q,'m0','parent-sent');
const cc=await L.ctx(b);const p=await cc.newPage();await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(7000);
const t=await body(p);console.log('COACH TODAY msgs:',t.match(/Messages.{0,300}/)?.[0]);await shot(p,'m0','coach-today');await L.btns(p);
await b.close();})();
