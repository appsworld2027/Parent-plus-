const L=require('./lib');(async()=>{const {b,c,p}=await L.ctx();
const reqs=[];p.on('response',async r=>{const u=r.url();if(/\.js(\?|$)/.test(u)&&u.includes('vercel.app')){try{const buf=await r.body();reqs.push([u.split('/').pop(),buf.length,r.headers()['content-length']||'',r.headers()['content-encoding']||''])}catch{}}});
await p.goto(L.BASE,{waitUntil:'networkidle'});await p.waitForTimeout(2000);
console.log('JS',JSON.stringify(reqs));
console.log('lang',await p.evaluate(()=>document.documentElement.lang),'title',await p.title());
console.log('AXE signin',await L.axe(p));
await p.screenshot({path:L.EV+'un1-signin.png'});
await p.getByText('Forgot password?').first().click();await p.waitForTimeout(1200);console.log('FORGOT:',await L.body(p,900));await p.screenshot({path:L.EV+'un1-forgot.png'});
console.log('links/buttons on forgot:',await p.evaluate(()=>[...document.querySelectorAll('a,button,[role=button]')].map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim()).filter(Boolean).join(' | ')));
await p.reload({waitUntil:'networkidle'});
await p.getByText('Explore interface preview').first().click();await p.waitForTimeout(3000);console.log('EXPLORE:',await L.body(p,900));await p.screenshot({path:L.EV+'un1-explore.png'});
await b.close()})()
