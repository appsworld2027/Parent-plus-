const L=require('./lib');(async()=>{const {b,c,p}=await L.ctx();
let ok=false;
for(let k=0;k<4&&!ok;k++){
 await p.goto(L.BASE,{waitUntil:'networkidle'});
 if(!(await p.getByLabel('Email address').isVisible({timeout:15000}).catch(()=>false))){console.log('no email field:',(await L.body(p,200)).replace(/\n/g,'|'));if(await p.getByRole('button',{name:'Menu',exact:true}).isVisible().catch(()=>false)){ok=true;break;}continue;}await p.getByLabel('Email address').fill('qa-q118-coach@example.test');await p.getByLabel('Password',{exact:true}).fill(L.PW);
 await p.getByRole('button',{name:'Sign in',exact:true}).click();
 for(let i=0;i<40;i++){await p.waitForTimeout(2000);if(await p.getByRole('button',{name:'Create my workspace'}).isVisible().catch(()=>false)||await p.getByRole('button',{name:'Menu',exact:true}).isVisible().catch(()=>false)){ok=true;break;}}
 console.log('login attempt',k,ok);}
if(!ok){console.log('LOGIN FAILED');await b.close();return;}
console.log('ONBOARD:',await L.body(p,1500));await p.screenshot({path:L.EV+'c2-onboard.png',fullPage:true});
if(await p.getByRole('button',{name:'Create my workspace'}).isVisible().catch(()=>false)){
 await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(1200);console.log('EMPTYSUBMIT:',(await L.body(p,900)).split('\n').filter(l=>/enter|name/i.test(l)).join('|'));
 await p.getByRole('textbox',{name:'Your name'}).fill('Meena Rao');await p.getByRole('radio',{name:'F'}).click();await p.getByRole('checkbox',{name:'Drawing'}).click();await p.waitForTimeout(500);
 await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(10000);}
console.log('TODAY:',await L.body(p,4000));await p.screenshot({path:L.EV+'c2-today.png',fullPage:true});
console.log('AXE today',await L.axe(p));
console.log('H',await p.evaluate(()=>[...document.querySelectorAll('h1,h2,h3,[role=heading]')].map(h=>h.tagName+(h.getAttribute('aria-level')||'')+':'+h.innerText.slice(0,20)).join(' | ')));
await p.getByRole('button',{name:'Menu',exact:true}).click();await p.waitForTimeout(1500);console.log('MENU:',await L.body(p,2500));await p.screenshot({path:L.EV+'c2-menu.png',fullPage:true});
await c.storageState({path:'/tmp/claude-0/s/934626150196/scratchpad/q118-coach-state.json'});
await b.close()})()
