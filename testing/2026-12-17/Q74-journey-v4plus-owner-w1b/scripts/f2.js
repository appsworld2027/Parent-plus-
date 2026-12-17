const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.postStudio(b);
console.log('S0',await L.studioText(p));
await p.getByRole('button',{name:'Class: Skating Beginners 6 PM'}).click();await p.waitForTimeout(2500);
console.log('S1',await L.studioText(p));
await p.getByRole('button',{name:'For Meera'}).click();await p.waitForTimeout(1500);
console.log('S2',await L.studioText(p));await L.shot(p,'Q74-J4','studio-meera');
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
