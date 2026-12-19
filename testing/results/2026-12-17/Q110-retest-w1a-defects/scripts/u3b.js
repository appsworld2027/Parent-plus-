const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('request',r=>{if(!/\.(js|png|ttf|woff2?|ico|css)(\?|$)/.test(r.url()))console.log('REQ',r.method(),r.url().replace(L.BASE,'').slice(0,100))});
p.on('requestfailed',r=>console.log('FAILED',r.url().slice(0,100),r.failure()?.errorText));p.on('response',async r=>{if(/public_coach_page_v2/.test(r.url()))console.log('PAGE RPC',r.status(),Date.now()-T0,(await r.text().catch(e=>'ERR'+e.message)).slice(0,120));if(r.status()>=400)console.log('RESP',r.status(),r.url().slice(0,120))});
p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text().slice(0,200))});
const T0=Date.now();await p.goto(L.BASE+'/c/brightmaths-rs-1217');await p.waitForTimeout(20000);
console.log('TEXT',(await full(p)).slice(0,300));await b.close();})();
