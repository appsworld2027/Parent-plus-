const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');
await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Menu'}).first().click();await p.waitForTimeout(1000);
await p.getByRole('button',{name:'Batches',exact:true}).click();await p.waitForTimeout(3000);
console.log('BATCHES',await L.body(p));await L.shot(p,'s9','batches');await L.btns(p);
await b.close();})();
