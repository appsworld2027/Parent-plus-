const L=require('./lib');(async()=>{const {b,p}=await L.ctx(390,900);await L.login(p,'qa-q93-coach@example.test',9000);
await p.getByRole('button',{name:'Refresh Parent requests'}).click({timeout:60000});await p.waitForTimeout(3500);
const cb=p.getByRole('checkbox',{name:/I verified the guardian and child match/});await cb.scrollIntoViewIfNeeded();await cb.click();await p.waitForTimeout(500);
await p.getByRole('button',{name:'Approve Parent connection for QA Q93 Meera'}).click();await p.waitForTimeout(6000);
console.log('live',await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map(e=>e.getAttribute('role')+'/'+e.getAttribute('aria-live')+':'+e.innerText.slice(0,150))));
await p.screenshot({path:L.EV+'coach-approved.png'});
await b.close()})()
