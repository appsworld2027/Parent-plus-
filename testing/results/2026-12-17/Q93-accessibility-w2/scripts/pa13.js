const L=require('./lib');(async()=>{const {b,p}=await L.ctx(1024,800);await L.plogin(p,'qa-q93-parent@example.test',10000);
const bt=p.getByRole('button',{name:/Load saved family records/});if(await bt.count()){await bt.click();await p.waitForTimeout(8000);}
const pay=p.getByRole('button',{name:/Pay ₹1,500 by UPI/});await pay.waitFor({timeout:60000});await pay.scrollIntoViewIfNeeded();await pay.focus();console.log('focused',await L.focused(p));await p.keyboard.press('Enter');await p.waitForTimeout(3000);
console.log('focus after open',await L.focused(p));
let d=await L.dump(p);const t=d.text.replace(/\n+/g,' | ');const i=t.indexOf('Pay');console.log(t.slice(t.indexOf('Parent v0.4.0')+20,t.indexOf('Parent v0.4.0')+900));console.log(d.ctl.filter(x=>!/tab\|/.test(x)).slice(-14).join('\n'));
const o=await L.audit(p,'NF03-parent-pay-dialog');console.log(L.sum(o));for(const v of o.ax.filter(v=>!/region|landmark|heading-one|label-content/.test(v.id)))console.log(' AX',v.id,v.impact,v.nodes.slice(0,3).map(x=>x.slice(0,140)));
const seq=[];for(let k=0;k<8;k++){await p.keyboard.press('Tab');seq.push(await L.focused(p));}console.log('TAB\n'+seq.join('\n'));
await p.keyboard.press('Escape');await p.waitForTimeout(800);console.log('after Esc focus',await L.focused(p));
await b.close()})()
