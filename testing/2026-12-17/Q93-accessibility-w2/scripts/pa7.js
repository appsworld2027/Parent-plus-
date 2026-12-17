const L=require('./lib');(async()=>{const {b,p}=await L.ctx(1024,800);await L.plogin(p,'qa-q93-parent@example.test',9000);
const btn=p.getByRole('button',{name:'Connect a coach'});await btn.focus();await p.keyboard.press('Enter');await p.waitForTimeout(2000);
console.log('focus after open',await L.focused(p));
const seq=[];for(let i=0;i<9;i++){await p.keyboard.press('Tab');seq.push(await L.focused(p));}console.log('TAB IN DIALOG\n'+seq.join('\n'));
await p.keyboard.press('Escape');await p.waitForTimeout(800);console.log('after Escape dialog still open?',await p.getByRole('button',{name:'Review coach invitation'}).count(),'focus',await L.focused(p));
// reopen, close via Close, check focus return
if(!(await p.getByRole('button',{name:'Review coach invitation'}).count())){await btn.focus();await p.keyboard.press('Enter');await p.waitForTimeout(1500);}
await p.getByRole('button',{name:'Close Parent form'}).focus();await p.keyboard.press('Enter');await p.waitForTimeout(800);console.log('focus after Close',await L.focused(p));
await b.close()})()
