const L=require('./lib');(async()=>{const {b,p}=await L.ctx();await L.login(p,'qa-q93-coach@example.test',9000);
await p.getByRole('button',{name:'Refresh Parent requests'}).click({timeout:60000});await p.waitForTimeout(3000);
const btn=p.getByRole('button',{name:'Approve Parent connection for QA Q93 Meera'});await btn.scrollIntoViewIfNeeded();await btn.focus();await p.keyboard.press('Enter');await p.waitForTimeout(5000);
let d=await L.dump(p);let t=d.text.replace(/\n+/g,' | ');console.log(t.slice(t.indexOf('Parent connections'),t.indexOf('Parent connections')+500));console.log('focus after approve',await L.focused(p));
console.log('live',await p.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status],[aria-live]')].map(e=>e.getAttribute('role')+'/'+e.getAttribute('aria-live')+':'+e.innerText.slice(0,100))));
await b.close()})()
