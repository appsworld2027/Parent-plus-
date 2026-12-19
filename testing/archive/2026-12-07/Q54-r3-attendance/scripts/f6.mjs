import {goStudents} from './h.mjs'; import {openSched as openAtt} from './h6.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); const badges=async()=>p.locator('[aria-label="Has a safety note"]').count();
 const bk=p.getByRole('button',{name:'Back to classes',exact:true}); if(await bk.count()){ await bk.click(); await p.waitForTimeout(600);} 
 await p.route(/rpc\/student_safety_flags/,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"fault injected by QA"}'}));
 await goStudents(p); await p.getByRole('button',{name:'Refresh roster'}).click().catch(()=>{}); await p.waitForTimeout(4000);
 log('C3 flags 500 on students list: badges='+await badges()+' alerts='+JSON.stringify(await p.getByRole('alert').allInnerTexts())+' text='+(await L.text(p,9000)).split('\n').filter(l=>/safety/i.test(l)).slice(0,3).join('/')); await L.shot(p,'safety-indicator-SI-C3','01-flags-500-students');
 await openAtt(p,'22:10'); await p.waitForTimeout(2500); log('C3 on attendance: badges='+await badges()+' alerts='+JSON.stringify(await p.getByRole('alert').allInnerTexts())+' text='+(await L.text(p,9000)).split('\n').filter(l=>/safety/i.test(l)).slice(0,3).join('/')); await L.shot(p,'safety-indicator-SI-C3','02-flags-500-attendance');
 await p.unroute(/rpc\/student_safety_flags/);
 // C10 card load fails + C7 save fails
 await goStudents(p); await p.route(/rpc\/get_student_safety_card/,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"fault injected by QA"}'}));
 await p.getByRole('button',{name:'View profile for Dev Test',exact:true}).click(); await p.waitForTimeout(3500); await p.getByLabel('Emergency contact',{exact:true}).scrollIntoViewIfNeeded();
 log('C10 card 500: alerts='+JSON.stringify(await p.getByRole('alert').allInnerTexts())+' saveDisabled='+await p.getByRole('button',{name:'Save safety card'}).isDisabled().catch(()=>'na')); await L.shot(p,'safety-indicator-SI-C10','01-card-load-fails'); await p.unroute(/rpc\/get_student_safety_card/);
 await p.route(/rpc\/save_student_safety_note/,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"fault injected by QA"}'})); const n=p.getByLabel('Safety and health note',{exact:true}); await n.fill('Fictional kept text after failed save'); await p.getByRole('button',{name:'Save safety note'}).click(); await p.waitForTimeout(3500);
 log('C7/notes save 500: alerts='+JSON.stringify(await p.getByRole('alert').allInnerTexts())+' kept='+await n.inputValue()); await n.scrollIntoViewIfNeeded(); await L.shot(p,'safety-indicator-SI-C7','01-save-fails-text-kept'); await p.unroute(/rpc\/save_student_safety_note/); }
