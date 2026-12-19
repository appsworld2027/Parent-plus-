const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q75-owner@example.test');await p.waitForTimeout(4000);await L.openStaff(p);
console.log((await L.body(p)).slice(0,1200));
const add=async(email,role,batch)=>{await p.getByLabel('Staff email').fill(email);await p.getByRole('radio',{name:'Role '+role}).click();if(batch)await p.getByRole('checkbox',{name:'Batch '+batch}).first().click();await p.getByRole('button',{name:'Add person',exact:true}).click();await p.waitForTimeout(3500);console.log(await L.alerts(p));};
await add('qa-q75-coach@example.test','Coach','Drawing batch');
await add('qa-q75-admin@example.test','Admin');
console.log((await L.body(p)).slice(0,1500));await L.shot(p,'setup','staff');
await b.close();})().catch(e=>console.error(e.message));
