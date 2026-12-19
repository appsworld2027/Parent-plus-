const L=require('./lib');
(async()=>{const b=await L.launch();
for(const e of ['qa-q70-admin','qa-q70-coach','qa-q70-ownerb','qa-q70-coach2']){const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
await L.signup(p,e+'@example.test');console.log(e,(await L.body(p)).slice(0,400),JSON.stringify(w.auth));await L.shot(p,'e9',e);await c.close();}
await b.close();})();
