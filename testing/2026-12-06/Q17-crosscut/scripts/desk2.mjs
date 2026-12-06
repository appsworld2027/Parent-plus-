import {launch,signIn,BASE} from './lib.mjs';
const b=await launch();
for(const [path,signin] of [['/',true],['/parent',false]]){
const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();
if(signin){await signIn(p,'qa-q17-coach-mxb99a2o@example.test'); await p.waitForTimeout(3000);}
else { await signIn(p,'qa-q17-parent-mxb9avgu@example.test','/parent'); await p.waitForTimeout(3000);}
const q=()=>p.evaluate(()=>({sy:scrollY,bodyTop:document.body.scrollTop,tabs:[...document.querySelectorAll('[role=tab]')].map(t=>Math.round(t.getBoundingClientRect().bottom))}));
console.log(path,'before',await q());
await p.mouse.move(100,400); await p.mouse.wheel(0,1000); await p.waitForTimeout(800); console.log(path,'wheel on background',await q());
await p.screenshot({path:`/home/claude/qa-q17/testing/2026-12-06/Q17-crosscut/screenshots/Q17-RESP-1280--${path==='/'?'coach':'parent'}-after-background-scroll.png`});
}
await b.close();
