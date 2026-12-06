import {launch,signIn} from './lib.mjs';
const S='/home/claude/qa-q17/testing/2026-12-06/Q17-crosscut/screenshots/';
const b=await launch(); const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
await signIn(p,'qa-q17-parent-mxb9avgu@example.test','/parent'); await p.getByRole('tab',{name:'Parent Home',exact:true}).waitFor(); await p.waitForTimeout(2500);
await p.getByRole('button',{name:'Log a family moment'}).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
await p.keyboard.press('Tab'); await p.keyboard.type('QA-q17 keyboard moment'); 
for(let i=0;i<6;i++){ await p.keyboard.press('Tab'); const n=await p.evaluate(()=>(document.activeElement.getAttribute('aria-label')||'')); if(n==='Save family record') break; }
await p.keyboard.press('Enter'); await p.waitForTimeout(4000);
const t=await p.locator('body').innerText(); console.log(JSON.stringify({saved:/saved|Moment/i.test(t), msg:(t.match(/[^\n]*(saved|could not)[^\n]*/i)||[''])[0]}));
await p.screenshot({path:S+'Q17-KB-03--parent-moment-saved-by-keyboard.png'});
await p.getByRole('tab',{name:'Parent Week',exact:true}).click(); await p.waitForTimeout(2500); console.log('in week:', (await p.locator('body').innerText()).includes('QA-q17 keyboard moment'));
await b.close();
