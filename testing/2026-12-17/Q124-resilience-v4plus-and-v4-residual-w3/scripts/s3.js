const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();const w=L.watch(p);
let t=Date.now();await L.signin(p,'qa-q124-coach@example.test');console.log('signin ms',Date.now()-t);
console.log('AFTER SIGNIN',(await L.body(p)).slice(0,200));
console.log('storage',await p.evaluate(()=>({ls:Object.keys(localStorage),ss:Object.keys(sessionStorage)})));
await p.reload();await p.waitForTimeout(5000);console.log('AFTER RELOAD',(await L.body(p)).slice(0,200));await L.shot(p,'s3','reload');
console.log(JSON.stringify(w));await b.close();})();
