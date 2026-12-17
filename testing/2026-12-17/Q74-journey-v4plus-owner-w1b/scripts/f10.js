const L=require('./lib2');
(async()=>{const b=await L.launch();const {c,p,w}=await L.postStudio(b);
await p.getByRole('button',{name:'Open recorded observation'}).first().click();await p.waitForTimeout(4000);
await p.getByRole('button',{name:'Review and share to Parent'}).click();await p.waitForTimeout(5000);
// try share without checkbox
const sb=p.getByRole('button',{name:'Share approved feedback to Parent'});
console.log('share disabled before box:',await sb.getAttribute('aria-disabled'),await sb.isDisabled());
await p.getByText('I reviewed the feedback, recipients and media').click();await p.waitForTimeout(800);
console.log('share disabled after box:',await sb.isDisabled());
await sb.click();await p.waitForTimeout(8000);
let t=await L.body(p);const i=t.indexOf('Review and share to Parent');console.log('AFTERSHARE',t.slice(0,300),'...',t.slice(t.indexOf('Who should receive')-200,t.indexOf('Who should receive')+1200));
await L.shot(p,'Q74-J4','shared');
// studio preview for Meera
await p.getByRole('button',{name:'Class: Skating Beginners 6 PM'}).click();await p.waitForTimeout(2500);await p.getByRole('button',{name:'For Meera'}).click();await p.waitForTimeout(8000);
t=await L.studioText(p);console.log('PREV',t.slice(t.indexOf('Preview:'),t.indexOf('Progress report preview')));
await p.getByRole('button',{name:'For Kabir'}).click();await p.waitForTimeout(8000);
t=await L.studioText(p);console.log('PREVKABIR',t.slice(t.indexOf('Preview:'),t.indexOf('Progress report preview')));
console.log(JSON.stringify(w));await b.close();})().catch(e=>{console.error(e.message)});
