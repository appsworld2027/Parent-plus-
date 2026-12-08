import {goStudents} from './h.mjs'; import {openSched as openAtt} from './h6.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); const badges=async()=>p.locator('[aria-label="Has a safety note"]').count();
 await goStudents(p); await p.waitForTimeout(2500); log('students list badges: '+await badges()+' ; text note leak: '+/peanut/i.test(await L.text(p,9000))); await L.shot(p,'safety-indicator-SI-C1','01-students-list-badge');
 await openAtt(p,'22:10'); log('attendance badges: '+await badges()+' ; note text leak: '+/peanut/i.test(await L.text(p,9000))); await L.shot(p,'safety-indicator-SI-C1','02-attendance-badge');
 // C3 flags load fails
 const bk=p.getByRole('button',{name:'Back to classes',exact:true}); await bk.click(); await p.waitForTimeout(600);
 await p.route(/rpc\/student_safety_flags/,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"fault injected by QA"}'}));
 await goStudents(p); await p.getByRole('button',{name:'Refresh roster'}).click().catch(()=>{}); await p.waitForTimeout(3500);
 const al=await p.getByRole('alert').allInnerTexts(); log('C3 flags 500 on students list: badges='+await badges()+' alerts='+JSON.stringify(al)); await L.shot(p,'safety-indicator-SI-C3','01-flags-500-students');
 await openAtt(p,'22:10'); await p.waitForTimeout(2000); log('C3 on attendance: badges='+await badges()+' alerts='+JSON.stringify(await p.getByRole('alert').allInnerTexts())); await L.shot(p,'safety-indicator-SI-C3','02-flags-500-attendance');
 await p.unroute(/rpc\/student_safety_flags/); }
