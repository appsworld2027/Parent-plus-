const L=require('./lib');(async()=>{const {b,p}=await L.ctx(1024,768);await L.login(p,'qa-q93-coach@example.test',4000);
await p.getByRole('tab',{name:'Schedule'}).click();await p.waitForTimeout(4000);
await p.getByRole('button',{name:'Open attendance for Drawing batch on Thu, 17 Dec'}).click();await p.waitForTimeout(3500);
const r=p.getByRole('radio',{name:'QA Q93 Arjun: present'});await r.focus();console.log('focus',await L.focused(p));
await p.keyboard.press('Space');await p.waitForTimeout(400);console.log('after Space',await r.getAttribute('aria-checked'));
await p.keyboard.press('Enter');await p.waitForTimeout(400);console.log('after Enter',await r.getAttribute('aria-checked'));
const r2=p.getByRole('radio',{name:'QA Q93 Arjun: late'});await p.keyboard.press('ArrowRight');await p.waitForTimeout(300);console.log('after ArrowRight',await L.focused(p));
await p.keyboard.press('Tab');console.log('tab ->',await L.focused(p));await p.keyboard.press('Enter');await p.waitForTimeout(300);console.log('enter on tab-stop ->',await r2.getAttribute('aria-checked'),await L.focused(p));
// tab order count within radio group
let seq=[];await r.focus();for(let i=0;i<6;i++){await p.keyboard.press('Tab');seq.push(await L.focused(p));}console.log(seq.join('\n'));
await p.screenshot({path:L.EV+'NF04-attendance-kbd.png'});
await b.close()})()
