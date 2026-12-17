const L=require('./lib');(async()=>{const {b,p}=await L.ctx(1024,900);await L.login(p,'qa-q93-coach@example.test',9000);
p.on('response',async r=>{if(/rpc\//.test(r.url())&&/approv|decid|claim|review|resolve/.test(r.url())){let t='';try{t=(await r.text()).slice(0,160)}catch{}console.log('RPC',r.status(),r.url().split('/rpc/')[1],t)}});
await p.getByRole('button',{name:'Refresh Parent requests'}).click({timeout:60000});await p.waitForTimeout(3500);
const cb=p.getByRole('checkbox',{name:/I verified the guardian and child match/});await cb.scrollIntoViewIfNeeded();await cb.focus();await p.keyboard.press('Space');await p.waitForTimeout(500);console.log('checkbox checked after Space',await cb.getAttribute('aria-checked'));
await p.keyboard.press('Tab');console.log('next focus',await L.focused(p));await p.keyboard.press('Enter');await p.waitForTimeout(6000);
console.log('focus after approve',await L.focused(p));
console.log('live',await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map(e=>e.getAttribute('role')+'/'+e.getAttribute('aria-live')+':'+e.innerText.slice(0,120))));
const d=await L.dump(p);const t=d.text.replace(/\n+/g,' | ');const i=t.indexOf('Parent connections');console.log(t.slice(i,i+500));
await p.screenshot({path:L.EV+'coach-after-approve.png'});
await b.close()})()
