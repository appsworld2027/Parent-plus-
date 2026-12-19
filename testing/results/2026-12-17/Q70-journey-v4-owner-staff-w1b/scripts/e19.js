const L=require('./lib');
(async()=>{const b=await L.launch();const c=await L.ctx(b);const p=await c.newPage();
await L.signin(p,'qa-q70-owner@example.test');await p.waitForTimeout(5000);await L.openStaff(p);await p.waitForTimeout(10000);
const n=await p.getByRole('button',{name:'Create invite link'}).count();console.log('n',n);
await p.getByRole('button',{name:'Create invite link'}).nth(n-1).click();await p.waitForTimeout(8000);
const t2=await p.locator('body').innerText();const i=t2.indexOf('Or invite by link');console.log(t2.slice(i,i+900).replace(/\n+/g,' | '));console.log([...t2.matchAll(/assistant_invite=[0-9a-f]+/g)].length);
await L.shot(p,'e19','assist-link');await b.close();})();
