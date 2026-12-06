import {launch,signIn} from './lib.mjs';
const b=await launch(); const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
await signIn(p,'qa-q17-parent-mxb9avgu@example.test','/parent'); await p.getByRole('tab',{name:'Parent Home',exact:true}).waitFor(); await p.waitForTimeout(2500);
await p.getByRole('button',{name:'Add a child'}).first().focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(1200); await p.keyboard.press('Escape'); await p.waitForTimeout(800);
const f=await p.evaluate(()=>{const e=document.activeElement;return e===document.body?'BODY':(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,40)});
console.log(JSON.stringify({returnFocusAfterEscape:f}));
// moment sheet keyboard
await p.getByRole('button',{name:'Log a family moment'}).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
const first=await p.evaluate(()=>(document.activeElement.getAttribute('aria-label')||document.activeElement.textContent||'').trim().slice(0,30));
const seq=[]; for(let i=0;i<25;i++){await p.keyboard.press('Tab'); seq.push(await p.evaluate(()=>(document.activeElement.getAttribute('aria-label')||document.activeElement.textContent||document.activeElement.tagName).trim().slice(0,25)));}
await p.keyboard.press('Escape'); await p.waitForTimeout(800); const f2=await p.evaluate(()=>{const e=document.activeElement;return e===document.body?'BODY':(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,40)});
console.log(JSON.stringify({momentFirstFocus:first,seq,returnFocus:f2}));
await b.close();
