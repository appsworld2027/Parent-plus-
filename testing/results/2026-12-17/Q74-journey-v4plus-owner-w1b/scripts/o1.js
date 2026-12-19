const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Refresh Parent requests'}).click();await p.waitForTimeout(4000);
const t=await L.body(p);console.log(t.slice(t.indexOf('Parent connections'),t.indexOf('Parent connections')+900));
await L.btns(p);await p.screenshot({path:'../evidence/Q74-O-parentreq.png',fullPage:true});await b.close();})().catch(e=>{console.error(e.message)});
