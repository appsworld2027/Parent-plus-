const L=require('./lib');(async()=>{const {b,p}=await L.ctx(1024,900);await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(500);await p.getByRole('button',{name:'My Class Page',exact:true}).click();
await p.getByText('Coach page for parents').waitFor({timeout:90000});await p.waitForTimeout(1500);
const cb=p.getByRole('checkbox',{name:'Online classes'});await cb.scrollIntoViewIfNeeded();await cb.focus();
console.log('start',await cb.getAttribute('aria-checked'));await p.keyboard.press('Space');await p.waitForTimeout(400);console.log('after Space',await cb.getAttribute('aria-checked'));
await p.keyboard.press('Enter');await p.waitForTimeout(400);console.log('after Enter',await cb.getAttribute('aria-checked'));
await p.keyboard.press('Space');await p.waitForTimeout(400);console.log('after Space2',await cb.getAttribute('aria-checked'));
// tabs Space
await p.getByRole('tab',{name:'Schedule'}).focus();await p.keyboard.press('Space');await p.waitForTimeout(1500);console.log('tab Space ->',(await L.dump(p)).text.replace(/\n+/g,'|').slice(60,110));
await p.getByRole('tab',{name:'Students'}).focus();await p.keyboard.press('Enter');await p.waitForTimeout(1500);console.log('tab Enter ->',(await L.dump(p)).text.replace(/\n+/g,'|').slice(60,120));
await p.keyboard.press('ArrowRight');await p.waitForTimeout(300);console.log('tab ArrowRight focus',await L.focused(p));
await b.close()})()
