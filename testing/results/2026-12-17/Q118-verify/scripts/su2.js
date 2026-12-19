const L=require('./lib');(async()=>{const {b,p}=await L.ctx();
const t0=Date.now();
await L.login(p,'qa-q118-coach@example.test');
console.log('t',Date.now()-t0);console.log('AFTER LOGIN:',await L.body(p,800));
await b.close()})()
