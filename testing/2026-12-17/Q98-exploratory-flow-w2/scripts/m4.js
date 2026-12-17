const L=require('./lib');const {shot,body,alerts}=L;
(async()=>{const b=await L.launch();
const c=await L.ctx(b);const q=await c.newPage();await L.parentIn(q,'qa-q98-parenta@example.test');await L.ready(q,'Send message');
const th=async()=>{const t=await body(q);const k=t.indexOf('Messages with');return t.slice(k+110,k+330)};
console.log('before:',await th());
await q.getByPlaceholder('Write a message').fill('Hi coach, Aarav will be 10 minutes late on Friday. Thank you!');
await q.getByRole('button',{name:'Send message'}).click();
for(const s of [1,3,8]){await q.waitForTimeout(s*1000);console.log('t+'+s,await th(),'| textarea=',await q.getByPlaceholder('Write a message').inputValue().catch(()=>'?'));}
await shot(q,'m4','after-send');
await q.reload();await L.ready(q,'Send message');console.log('after reload:',await th());
await b.close();})();
