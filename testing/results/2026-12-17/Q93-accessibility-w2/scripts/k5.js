const L=require('./lib');(async()=>{const {b,p}=await L.ctx(1024,800);await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('tab',{name:'Schedule'}).click();const cb=p.getByRole('button',{name:'Cancel class Drawing batch at 10:00'});await cb.waitFor({timeout:60000});await cb.focus();await p.keyboard.press('Enter');await p.waitForTimeout(1500);
console.log('focus after open Cancel panel',await L.focused(p));
console.log('dialog role present',await p.evaluate(()=>!!document.querySelector('[role=dialog],[role=alertdialog],dialog')));
const t=(await L.dump(p)).text.replace(/\n+/g,' | ');const i=t.indexOf('Cancel');console.log(t.slice(i,i+400));
const seq=[];for(let i=0;i<7;i++){await p.keyboard.press('Tab');seq.push(await L.focused(p));}console.log('TAB\n'+seq.join('\n'));
await p.keyboard.press('Escape');await p.waitForTimeout(800);console.log('after Escape panel text still there?',(await L.dump(p)).text.includes('Reason'),'focus',await L.focused(p));
const o=await L.audit(p,'NF05-cancel-panel');console.log(L.sum(o),o.ariaCheckedMissing);for(const v of o.ax.filter(v=>!/region|landmark|heading-one/.test(v.id)))console.log(v.id,v.impact,v.nodes.slice(0,2).map(n=>n.slice(0,140)));
await b.close()})()
