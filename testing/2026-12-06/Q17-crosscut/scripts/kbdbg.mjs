import {launch,BASE,PW} from './lib.mjs';
const b=await launch(); const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); await p.goto(BASE+'/'); 
let auth=0; p.on('request',r=>{if(r.url().includes('/auth/v1/token'))auth++});
await p.getByLabel('Email address',{exact:true}).focus(); await p.keyboard.type('qa-q17-coach-mxb99a2o@example.test'); await p.keyboard.press('Tab');
console.log(await p.evaluate(()=>document.activeElement.getAttribute('aria-label')||document.activeElement.outerHTML.slice(0,80)));
await p.keyboard.type(PW); await p.keyboard.press('Enter'); await p.waitForTimeout(6000);
console.log('auth requests',auth, 'today', await p.getByRole('tab',{name:'Today',exact:true}).count(), (await p.locator('body').innerText()).slice(0,300));
await p.screenshot({path:'/home/claude/qa-q17/testing/2026-12-06/Q17-crosscut/screenshots/QA-DEF-1704--coach-enter-in-password.png'});
// parent
const q=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); await q.goto(BASE+'/parent'); let a2=0; q.on('request',r=>{if(r.url().includes('/auth/v1/token'))a2++});
await q.getByLabel('Email address',{exact:true}).fill('qa-q17-parent-mxb9avgu@example.test'); await q.getByLabel('Password',{exact:true}).fill(PW); await q.getByLabel('Password',{exact:true}).press('Enter'); await q.waitForTimeout(6000);
console.log('parent auth',a2,'home',await q.getByRole('tab',{name:'Parent Home',exact:true}).count());
await q.screenshot({path:'/home/claude/qa-q17/testing/2026-12-06/Q17-crosscut/screenshots/QA-DEF-1704--parent-enter-in-password.png'});
await b.close();
