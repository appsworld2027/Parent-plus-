const L=require('./lib');const full=async p=>(await p.locator('body').innerText()).replace(/\n+/g,' | ');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
p.on('response',r=>{if(r.url().includes('supabase')&&r.request().method()!=='GET')console.log(r.request().method(),r.url().split('supabase.co')[1].slice(0,70),r.status())});
await p.goto('http://localhost:8099/c/qa-q73-drawing');await p.waitForTimeout(4500);
await p.getByRole('button',{name:/Ask for a trial in/}).click();await p.waitForTimeout(1500);
console.log(await full(p));console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('input,textarea,[role=checkbox]')].map(e=>[e.tagName,e.getAttribute('aria-label')||e.placeholder,e.type]))));await L.btns(p);await L.shot(p,'Q73-ex','enquiryform');await b.close();})();
