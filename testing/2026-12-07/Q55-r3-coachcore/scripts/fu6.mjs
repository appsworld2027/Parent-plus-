import {dd} from './att3.mjs'; import fs from 'node:fs';
const sect=async(p,L)=>{ const t=await L.text(p,200000); const a=t.indexOf('Follow-ups'); const b=t.indexOf('Announce to a batch'); return t.slice(a,b>a?b:a+900).replace(/\n+/g,' | '); };
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p);
 await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(3000);
 for(const n of [7,8,9,10,11]){ await p.getByRole('button',{name:`Close Bulk fictional follow-up ${n} as Done`,exact:true}).first().click(); await p.waitForTimeout(2800); }
 const s=await sect(p,L); const closed=[...s.matchAll(/Closed: ([^|]*)/g)].map(m=>m[1]); const n=(s.match(/Closed: /g)||[]).length; log('closed lines shown: '+n+' (closed so far 7: A overdue, Double tap, Bulk 2..6)');
 await p.getByLabel('Follow-up title',{exact:true}).scrollIntoViewIfNeeded(); await L.shot(p,'followups-SC-010','01-last-five-closed');
 // axe + keyboard on the card
 const axe=fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8'); await p.evaluate(axe);
 const res=await p.evaluate(async()=>{ const r=await window.axe.run(document); return r.violations.map(v=>v.impact+':'+v.id+':'+v.nodes.length); }); log('axe (whole Today page): '+JSON.stringify(res));
 await p.getByLabel('Follow-up title',{exact:true}).focus(); const order=[]; for(let i=0;i<4;i++){ await p.keyboard.press('Tab'); order.push(await p.evaluate(()=>{const e=document.activeElement;return (e.getAttribute('aria-label')||e.innerText||e.tagName).slice(0,40)+'|'+(getComputedStyle(e).outlineStyle+getComputedStyle(e).outlineWidth);})); } log('Tab order after title: '+JSON.stringify(order));
 await L.shot(p,'followups-SC-011','01-keyboard-focus');
}
