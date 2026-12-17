const L=require('./lib');(async()=>{const {b,p}=await L.ctx();
await p.goto(L.BASE+'/c/pune-art-corner',{waitUntil:'networkidle'});await p.waitForTimeout(5000);
await p.getByRole('button',{name:'What are the fees?'}).click();await p.waitForTimeout(3000);
console.log('FAQ answer region:',await p.evaluate(()=>[...document.querySelectorAll('[aria-live],[role=status],[role=alert]')].map(e=>e.getAttribute('role')+'/'+e.getAttribute('aria-live')+':'+e.innerText.slice(0,100))));
console.log((await L.dump(p)).text.replace(/\n+/g,' | ').slice(280,800));console.log('pressed',await p.getByRole('button',{name:'What are the fees?'}).getAttribute('aria-pressed'));
await p.screenshot({path:L.EV+'NF03-public-faq.png',fullPage:true});
await p.getByRole('button',{name:'Ask for a trial in Drawing batch'}).click();await p.waitForTimeout(2500);
const d=await L.dump(p);console.log(d.text.replace(/\n+/g,' | ').slice(300,1400));console.log(d.ctl.join('\n'));
const o=await L.audit(p,'NF03-public-enquiry-390');console.log(L.sum(o),o.smallList);
await p.screenshot({path:L.EV+'NF03-public-enquiry-full.png',fullPage:true});
// submit empty
const sub=p.getByRole('button',{name:/send|submit|request/i}).first();console.log('submit btn',await sub.innerText().catch(()=>'none'));await sub.click().catch(()=>{});await p.waitForTimeout(2000);
console.log('after empty submit',await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[aria-live],[aria-invalid=true]')].map(e=>e.tagName+'/'+e.getAttribute('role')+'/'+e.getAttribute('aria-invalid')+':'+(e.innerText||'').slice(0,100))));console.log('focus',await L.focused(p));
await b.close()})()
