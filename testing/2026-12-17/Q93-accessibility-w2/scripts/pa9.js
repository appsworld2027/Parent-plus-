const L=require('./lib');const fs=require('fs');(async()=>{const {b,p}=await L.ctx(390,1000);await L.plogin(p,'qa-q93-parent@example.test',9000);
const code=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/q93-code.txt','utf8').trim();
await p.getByRole('button',{name:'Connect a coach'}).click({timeout:90000});await p.waitForTimeout(1500);
console.log(await p.evaluate(()=>[...document.querySelectorAll('select')].map(s=>[...s.options].map(o=>o.value.slice(0,8)+':'+o.text+(o.selected?'*':'')))));
await p.getByLabel('Child receiving this feedback').selectOption({index:1});await p.getByLabel('Coach invitation code').click();await p.keyboard.type(code,{delay:2});await p.waitForTimeout(800);
console.log('len',await p.getByLabel('Coach invitation code').inputValue().then(v=>v.length));
console.log('btn disabled',await p.getByRole('button',{name:'Review coach invitation'}).isDisabled());
await p.getByRole('button',{name:'Review coach invitation'}).click();await p.waitForTimeout(7000);await p.getByRole('checkbox',{name:/right coach and child/}).click();await p.getByRole('button',{name:'Request coach approval'}).click();await p.waitForTimeout(7000);await p.screenshot({path:L.EV+'NF03-parent-claim-step2.png'});
console.log((await L.dump(p)).text.replace(/\n+/g,' | ').slice(1200,2400));
await b.close()})()
