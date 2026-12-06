import {launch,signIn,controls} from './lib.mjs'; import {audit,SIZES} from './audit.mjs';
import fs from 'node:fs';
const S='/home/claude/qa-q17/testing/2026-12-06/Q17-crosscut/screenshots/'; const out={};
const b=await launch();
for(const s of [[360,640],[390,844]]){ const p=await (await b.newContext({viewport:{width:s[0],height:s[1]}})).newPage();
 await signIn(p,'qa-q17-coach-mxb99a2o@example.test'); await p.getByRole('tab',{name:'Schedule',exact:true}).click(); await p.waitForTimeout(3000);
 await p.screenshot({path:S+`QA-DEF-1703--schedule-${s[0]}x${s[1]}.png`});
 out['schedule-'+s.join('x')]=await p.evaluate(()=>[...document.querySelectorAll('[role=button]')].filter(e=>/^(Attendance for|Edit class|Remind families|Cancel class)/.test(e.textContent.trim())).map(e=>{const r=e.getBoundingClientRect();const card=e.parentElement.getBoundingClientRect();return {t:e.textContent.trim(),left:Math.round(r.left),right:Math.round(r.right),vw:innerWidth,clipped:r.right>innerWidth||e.scrollWidth>e.clientWidth+1}}));
 if(s[0]===390){
  await p.getByRole('button',{name:/^Attendance for/}).first().click(); await p.waitForTimeout(3000);
  await audit(p,'coach-class',s);
  out.attendanceChips=await p.evaluate(()=>[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&['present','late','absent','excused'].includes(e.textContent.trim())).slice(0,4).map(e=>{let n=e;while(n&&!n.getAttribute('role')&&n.tabIndex<0)n=n.parentElement;return {text:e.textContent.trim(),focusableAncestorRole:n?n.getAttribute('role'):null,tabIndex:n?n.tabIndex:null,label:n?n.getAttribute('aria-label'):null,checked:n?(n.getAttribute('aria-checked')||n.getAttribute('aria-pressed')||n.getAttribute('aria-selected')):null}}));
  // keyboard: tab through class page and record order
  await p.locator('body').click({position:{x:5,y:5}}).catch(()=>{});
  const order=[]; for(let i=0;i<16;i++){ await p.keyboard.press('Tab'); order.push(await p.evaluate(()=>{const e=document.activeElement;return `${e.getAttribute('role')||e.tagName}:${(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,40)}`})); }
  out.classTabOrder=order;
 }
}
fs.writeFileSync('/tmp/q17/coach2.json',JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1)); await b.close();
