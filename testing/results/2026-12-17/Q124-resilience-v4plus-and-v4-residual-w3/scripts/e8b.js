const L=require('./lib');
(async()=>{const b=await L.launch();const {c,p,w}=await L.sess(b,'qa-q124-coach@example.test');await p.waitForTimeout(3500);
await L.goTab(p,'Students');await p.goBack();await p.waitForTimeout(1500);console.log('after back url',p.url());
await p.goForward();await p.waitForTimeout(6000);console.log('FORWARD:',(await L.body(p)).slice(0,200));await L.shot(p,'e8','forward');
for(const d of ['/students','/c/nonexistent-slug-q124','/parent','/c/']){const q=await c.newPage();await q.goto(L.BASE+d);await q.waitForTimeout(5000);console.log('DEEP',d,'->',q.url().replace(L.BASE,''),'|',(await L.body(q)).slice(0,200));await L.shot(q,'e8','deep'+d.replace(/\W/g,'_'));await q.close();}
await b.close();})();
