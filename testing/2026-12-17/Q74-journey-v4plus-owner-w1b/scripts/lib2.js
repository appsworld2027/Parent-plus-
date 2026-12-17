const L=require('./lib');
// owner on Post update with studio loaded
L.postStudio=async(b,email='qa-q74-owner@example.test')=>{const s=await L.sess(b,email);const p=s.p;
 await p.getByRole('button',{name:'Write feedback for parents'}).waitFor({timeout:150000});await p.getByRole('button',{name:'Write feedback for parents'}).click();
 await p.getByRole('button',{name:/^Class: /}).first().waitFor({timeout:150000});await p.waitForTimeout(1500);return s;};
L.studioText=async p=>{const t=await L.body(p);const i=t.indexOf('Start a new update');return t.slice(i,i+2600);};
module.exports=L;
L.todayReady=async(p)=>{await p.getByRole('button',{name:/^Not now: /}).first().waitFor({timeout:150000}).catch(()=>{});await p.waitForTimeout(1500);};
module.exports=L;
L.click=async(p,name,wait=4000)=>{const b=p.getByRole('button',{name});await b.first().waitFor({timeout:150000});await b.first().click();await p.waitForTimeout(wait);};
module.exports=L;
L.toSim=async(p)=>{await L.click(p,'A little look at your coaching world',6000);await L.click(p,'Explore possibilities',6000);await L.click(p,/Explore a simple scenario/,6000);};
module.exports=L;
