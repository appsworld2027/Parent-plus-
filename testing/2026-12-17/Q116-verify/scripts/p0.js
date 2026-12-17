const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
const r=await p.goto('https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app/',{waitUntil:'load'});console.log(r.status());
await p.waitForTimeout(3000);console.log((await p.innerText('body')).slice(0,300));await p.screenshot({path:'evidence/p0.png'});
for(const u of ['/c/zzz','/c/!!bad','/c/','/c/not-a-real-page-slug']){const q=await c.newPage();await q.goto('https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app'+u);await q.waitForTimeout(4000);console.log(u,JSON.stringify((await q.innerText('body')).slice(0,160)));}
await b.close()})();
