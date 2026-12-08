import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const tc=S.tok.coach; const SES='85e75061-b9ed-4787-80ce-6c54926b88a1';
 const p2=S.coachB.page; 
 const openEdit=async(p)=>{ await H.jump(p,'2026-12-14'); await p.getByRole('button',{name:/^Edit class Sunrise Under-10 at 11:00/}).click(); await p.waitForTimeout(1500); };
 await openEdit(page); await openEdit(p2);
 const inst=l=>l.getByLabel(/Instructor for this class/);
 log('both forms show: '+await inst(page).inputValue()+' | '+await inst(p2).inputValue());
 await inst(page).fill('Concurrent Instructor A Test'); await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(3000); log('page1 saved: '+(await L.lines(page,/saved|could/i,5000)).slice(0,2).join('|'));
 await inst(p2).fill('Concurrent Instructor B Test'); await p2.getByRole('button',{name:'Save class'}).click(); await p2.waitForTimeout(3000); log('page2 (stale form) saved: '+(await L.lines(p2,/saved|could|changed|newer|already/i,5000)).slice(0,3).join('|'));
 await H.shots(p2,['class-instructor-X-013'],'01-second-tab-saved-over');
 log('stored: '+(await A.get(page,tc,'class_sessions?select=instructor&id=eq.'+SES)).slice(0,100));
 await page.getByRole('button',{name:'Back to classes'}).click().catch(()=>{}); await H.jump(page,'2026-12-14'); log('page1 after reload shows: '+(await L.lines(page,/Instructor:/,6000)).join('|'));
 log('parallel API: '+await Promise.all([A.call(page,tc,'set_class_instructor',{target_session:SES,instructor_name:'Parallel P Test'}),A.call(page,tc,'set_class_instructor',{target_session:SES,instructor_name:'Parallel Q Test'})]).then(x=>x.join(' || ')));
 log('stored after parallel: '+(await A.get(page,tc,'class_sessions?select=instructor&id=eq.'+SES)).slice(0,100));
}
