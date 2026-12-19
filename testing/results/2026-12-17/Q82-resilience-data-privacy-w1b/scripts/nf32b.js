const L=require('./lib');
(async()=>{const b=await L.launch();let c=await L.ctx(b);let p=await c.newPage();let js='';
p.on('response',async r=>{try{if(/index-.*\.js/.test(r.url()))js=await r.text()}catch(e){}});
await p.goto(L.BASE+'/');await p.waitForTimeout(7000);
const i=js.indexOf('7416179485');console.log(js.slice(i-120,i+80));
for(const w of ['Aarav','Meera','test_ankit','@test.com','example.com','localhost']){const k=js.indexOf(w);console.log(w,k,k>0?js.slice(Math.max(0,k-60),k+60).replace(/\n/g,' '):'')}
await b.close();})();
