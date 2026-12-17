const L=require('./lib');(async()=>{const {b,p}=await L.ctx(1024,768);
// keyboard-only sign-in
await p.goto(L.BASE,{waitUntil:'networkidle'});await p.waitForTimeout(1500);
const seq=[];for(let i=0;i<8;i++){await p.keyboard.press('Tab');seq.push(await L.focused(p));}console.log('SIGNIN TAB ORDER\n'+seq.join('\n'));
await p.getByLabel('Email address').focus();await p.keyboard.type('qa-q93-coach@example.test');await p.keyboard.press('Tab');await p.keyboard.type(L.PW);
const pre=await L.focused(p);await p.keyboard.press('Enter');await p.waitForTimeout(5000);console.log('Enter in password submits ->',(await L.dump(p)).text.slice(0,60).replace(/\n/g,'|'));console.log('focus after sign in',await L.focused(p));
// tab order on Today
const s2=[];for(let i=0;i<10;i++){await p.keyboard.press('Tab');s2.push(await L.focused(p));}console.log('TODAY TAB ORDER\n'+s2.join('\n'));
// skip link?
console.log('skip link', await p.evaluate(()=>!![...document.querySelectorAll('a')].find(a=>/skip/i.test(a.innerText))));
await b.close()})()
