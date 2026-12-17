const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q95-coach@example.test',3000).catch(e=>console.log('loginfail',e.message.slice(0,80)));
console.log(await L.txt(p,300));
await p.getByLabel('Your name').fill('प्रिया शर्मा');
await p.getByText('F',{exact:true}).first().click();
await p.getByText('Drawing',{exact:true}).first().click();
await p.waitForTimeout(800);
console.log(await p.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>(e.getAttribute('aria-label')||e.placeholder||e.name)+'='+e.value)));
await p.screenshot({path:L.EV+'ob-form.png',fullPage:true});
await b.close()})()
