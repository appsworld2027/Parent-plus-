const L=require('./lib');(async()=>{const {b,p}=await L.ctx();
const t0=Date.now();await p.goto(L.BASE+'/c/pune-art-corner',{waitUntil:'networkidle',timeout:90000}).catch(e=>console.log('goto',e.message.slice(0,80)));
console.log('load ms',Date.now()-t0);await p.waitForTimeout(3000);
console.log('lang',await p.evaluate(()=>document.documentElement.lang),'title',await p.title());
console.log(await L.body(p,2500));await p.screenshot({path:L.EV+'g1-public.png',fullPage:true});
console.log('AXE',await L.axe(p));
await b.close()})()
