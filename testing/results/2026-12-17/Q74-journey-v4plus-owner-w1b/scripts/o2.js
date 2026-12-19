const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await p.waitForTimeout(3000);
const t=await L.body(p);
await p.getByRole('button',{name:'Refresh Parent requests'}).click();await p.waitForTimeout(3000);
await p.getByText('I verified this guardian and child match').click();await p.waitForTimeout(800);await p.getByRole('button',{name:'Approve Parent connection for Meera'}).click();await p.waitForTimeout(4000);
const t2=await L.body(p);const i=t2.indexOf('Parent connections');console.log('AFTER',t2.slice(i,i+700));
await p.screenshot({path:'../evidence/Q74-O-approved.png',fullPage:true});await b.close();})().catch(e=>{console.error(e.message)});
