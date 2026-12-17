const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await p.goto(L.BASE,{waitUntil:'networkidle'});
await p.getByText('Create an account').first().click();await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>document.body.innerText.slice(0,900)));
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,button,[role=button],[role=radio],a')].map(e=>(e.tagName+'|'+(e.getAttribute('role')||'')+'|'+(e.getAttribute('aria-label')||'')+'|'+(e.placeholder||'')+'|'+(e.innerText||'').slice(0,30))))));
await p.screenshot({path:L.EV+'s1.png'});await b.close()})()
