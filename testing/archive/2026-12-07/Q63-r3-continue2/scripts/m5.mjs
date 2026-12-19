import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page,tc=S.tok.coach; const ev=[]; L.trace(page,ev,/rpc\/offer|rpc\/log_makeup|rpc\/complete/);
 const seg=async(n=700)=>{ const t=await L.text(page,12000); const i=t.indexOf('Make-up classes'); return t.slice(i,i+n).split('\n').join(' | '); };
 await H.openBatch(page,'Sunrise Under-10');
 // SC-005 old flow with Kiara
 await page.getByRole('button',{name:'Family said yes to make-up for Kiara Test'}).click(); await page.waitForTimeout(3000); log('YES: '+(await seg(500)));
 await page.getByRole('button',{name:'Make-up done for Kiara Test'}).scrollIntoViewIfNeeded(); await H.shots(page,['makeup-classes-SC-005-V2'],'03-family-yes-then-done-button');
 await page.getByRole('button',{name:'Make-up done for Kiara Test'}).click(); await page.waitForTimeout(3000); log('DONE: '+(await seg(500)));
 log('attendance after: '+await A.get(page,tc,'attendance?select=student_id,status&session_id=eq.e2cb2b6e-ab84-4552-a410-d6634eb72edd'));
 log('complete again: '+await A.call(page,tc,'complete_makeup',{target_offer:(await A.get(page,tc,'makeup_offers?select=id')).match(/"id":"([^"]+)"/)[1]}));
 // SC-006: fail offer
 const inp=page.getByLabel('Make-up time for Aarav Test on 2026-12-07'); await inp.scrollIntoViewIfNeeded(); await inp.fill('Sunday 5 pm (Q63)');
 await page.route('**/rest/v1/rpc/offer_makeup',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
 await page.getByRole('button',{name:'Offer make-up to Aarav Test for 2026-12-07'}).click(); await page.waitForTimeout(2500);
 log('FAIL500: '+(await L.lines(page,/Could not|offered/,9000)).join('|')+' | kept='+await page.getByLabel('Make-up time for Aarav Test on 2026-12-07').inputValue());
 await page.getByLabel('Make-up time for Aarav Test on 2026-12-07').scrollIntoViewIfNeeded(); await H.shots(page,['makeup-classes-SC-006'],'01-failed-offer-keeps-time');
 await page.unroute('**/rest/v1/rpc/offer_makeup');
 // double tap with delay
 let n=0; await page.route('**/rest/v1/rpc/offer_makeup',async r=>{ n++; await new Promise(z=>setTimeout(z,2500)); r.continue(); });
 const b=page.getByRole('button',{name:'Offer make-up to Aarav Test for 2026-12-07'}); await b.dblclick({delay:50}).catch(()=>{}); await b.click({timeout:1500,force:true}).catch(()=>{}); await page.waitForTimeout(6000);
 log('double tap offer calls='+n+' | '+(await L.lines(page,/offered|Could not/,9000)).join('|'));
 await page.unroute('**/rest/v1/rpc/offer_makeup'); log(await A.get(page,tc,'makeup_offers?select=student_id,status,proposed_time'));
 log(ev.join('\n').slice(0,1500));
 await H.shots(page,['makeup-classes-SC-006'],'02-after-double-tap');
}
