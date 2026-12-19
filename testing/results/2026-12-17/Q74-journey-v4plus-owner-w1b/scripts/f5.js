const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q74-owner@example.test');
await L.menu(p,'Updates');await p.waitForTimeout(6000);
await p.getByText('Meera balanced well').first().click();await p.waitForTimeout(5000);await L.dumpAll(p,'UPD');await L.shot(p,'Q74-J4','updates');console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
