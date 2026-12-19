import {goStudents} from './h.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); const badges=async()=>p.locator('[aria-label="Has a safety note"]').count();
 // C7 card save fails
 await goStudents(p); await p.getByRole('button',{name:'View profile for Dev Test',exact:true}).click(); await p.waitForTimeout(3000); const c=p.getByLabel('Emergency contact',{exact:true}); await c.scrollIntoViewIfNeeded();
 await p.route(/rpc\/save_student_safety_card/,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"fault injected by QA"}'})); await c.fill('Fictional Aunt typed text kept'); await p.getByRole('button',{name:'Save safety card'}).click(); await p.waitForTimeout(3500);
 log('C7 card save 500: alerts='+JSON.stringify(await p.getByRole('alert').allInnerTexts())+' kept='+await c.inputValue()); await L.shot(p,'safety-indicator-SI-C7','02-card-save-fails'); await p.unroute(/rpc\/save_student_safety_card/);
 // C4 loading
 await goStudents(p); await p.route(/rpc\/student_safety_flags/,async r=>{ await new Promise(s=>setTimeout(s,9000)); r.continue().catch(()=>{}); }); await p.getByRole('button',{name:'Refresh roster'}).click().catch(()=>{}); await p.waitForTimeout(1500);
 log('C4 while loading: badges='+await badges()+' alerts='+JSON.stringify(await p.getByRole('alert').allInnerTexts())); await L.shot(p,'safety-indicator-SI-C4','01-flags-loading'); await p.waitForTimeout(9000); log('C4 after load: badges='+await badges()); await p.unroute(/rpc\/student_safety_flags/); }
