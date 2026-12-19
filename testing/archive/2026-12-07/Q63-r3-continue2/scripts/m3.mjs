import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page,p=S.parent.page; const tp=S.tok.parent,tc=S.tok.coach;
 const ria='b68f8022-e1f1-485c-91e8-9f4759d96253', can='0b43f268-121e-49b4-b127-de1787aa8b0b';
 log('req2 cancelled class: '+await A.call(p,tp,'request_makeup',{target_session:can,target_student:ria}));
 await H.openBatch(page,'Sunrise Under-10');
 await page.getByRole('button',{name:/Propose this class to Ria Test: 7 of 8 booked/}).click(); await page.waitForTimeout(3000);
 const t=await L.text(page,12000); const i=t.indexOf('Make-up requests'); log(t.slice(i,i+500).split('\n').join(' | '));
 log('requests: '+await A.get(page,tc,'makeup_requests?select=id,status,slot_id,original_session_id'));
 log('coach tries accept (not the parent): '+await A.call(page,tc,'accept_makeup',{target_request:'d78bbad6-7b14-440b-8fd5-5c609f408ffa'}));
 log('anon accept: '+await A.call(page,tc,'accept_makeup',{target_request:'d78bbad6-7b14-440b-8fd5-5c609f408ffa'},true));
 log('parent accept #1: '+await A.call(p,tp,'accept_makeup',{target_request:'d78bbad6-7b14-440b-8fd5-5c609f408ffa'}));
 const rs=await A.get(page,tc,'makeup_requests?select=id,status&status=eq.proposed'); log(rs);
 const id2=(rs.match(/"id":"([^"]+)"/)||[])[1]; log('parent accept #2 (class now 8/8): '+await A.call(p,tp,'accept_makeup',{target_request:id2}));
 log('parent accept #1 again: '+await A.call(p,tp,'accept_makeup',{target_request:'d78bbad6-7b14-440b-8fd5-5c609f408ffa'}));
 await H.openBatch(page,'Sunrise Under-10'); const t2=await L.text(page,12000); const j=t2.indexOf('Make-up requests'); log('AFTER: '+t2.slice(j,j+600).split('\n').join(' | '));
 await page.getByText('Make-up requests',{exact:true}).scrollIntoViewIfNeeded(); await H.shots(page,['makeup-classes-SC-005-V2'],'02-after-accept');
 log('attendance unchanged: '+await A.get(page,tc,'attendance?select=student_id,status&session_id=eq.e2cb2b6e-ab84-4552-a410-d6634eb72edd'));
}
