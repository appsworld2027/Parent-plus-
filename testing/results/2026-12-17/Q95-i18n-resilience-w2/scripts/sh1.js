const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q95-coach@example.test',4000);
await L.menu(p,'Settings and account');await p.getByText('Made for you to share',{exact:true}).first().click();await p.waitForTimeout(8000);
console.log((await L.txt(p,3500)).replace(/\n/g,' | '));console.log(await p.evaluate(()=>[...document.querySelectorAll('button,[role=radio]')].map(e=>(e.getAttribute('aria-label')||e.innerText||'').slice(0,40)).filter(x=>x).join(' ; ')));await L.shot(p,'share-studio-hi',true);
await b.close()})()
