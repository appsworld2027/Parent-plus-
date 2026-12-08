import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page,tc=S.tok.coach; const p2=S.coach2.page; const t2=await A.tok(p2,S,'coach2');
 const ria='b68f8022-e1f1-485c-91e8-9f4759d96253', can='0b43f268-121e-49b4-b127-de1787aa8b0b', ses='e2cb2b6e-ab84-4552-a410-d6634eb72edd';
 let dlg=0; page.on('dialog',d=>{dlg++; d.dismiss();});
 await H.openBatch(page,'Sunrise Under-10');
 const inp=page.getByLabel('Make-up time for Ria Test on 2026-12-07').first(); await inp.fill('<script>alert(1)</script>'); await page.getByRole('button',{name:'Offer make-up to Ria Test for 2026-12-07'}).first().click(); await page.waitForTimeout(3500);
 log('after script offer: '+(await L.lines(page,/script|offered|Could not/,12000)).join('|')+' dialogs='+dlg);
 await page.getByText('<script>alert(1)</script>').first().scrollIntoViewIfNeeded(); await H.shots(page,['makeup-classes-Q7-001'],'01-script-shown-as-text');
 log('5000 chars RPC: '+await A.call(page,tc,'offer_makeup',{target_session:ses,target_student:ria,proposed_in:'z'.repeat(5000)}));
 log('sql quote RPC: '+await A.call(page,tc,'offer_makeup',{target_session:ses,target_student:ria,proposed_in:"' OR 1=1 --"}));
 log('coach2 offer on my session: '+await A.call(p2,t2,'offer_makeup',{target_session:can,target_student:ria,proposed_in:'x'}));
 log('coach2 create slot in my batch: '+await A.call(p2,t2,'create_makeup_slot',{target_batch:'1ffd1153-87b9-43e2-a25d-ad74d56cd732',starts_in:'2026-12-20T10:00:00Z',capacity_in:5,booked_in:0}));
 log('coach2 propose my request: '+await A.call(p2,t2,'propose_makeup_slot',{target_request:'6058c34e-bfd1-446e-a253-d09165ee25b2',target_slot:'7cf15fbc-829d-4c58-aaf0-4ab2c2b12882'}));
 log('coach2 reads offers: '+await A.get(p2,t2,'makeup_offers?select=id')); log('coach2 reads requests: '+await A.get(p2,t2,'makeup_requests?select=id'));
 log('anon offer: '+await A.call(page,tc,'offer_makeup',{target_session:can,target_student:ria,proposed_in:'x'},true));
 log('anon read: '+await page.evaluate(async([b,k])=>{const r=await fetch(b+'/rest/v1/makeup_offers?select=id',{headers:{apikey:k}});return r.status+' '+(await r.text()).slice(0,100)},[tc.base,tc.key]));
}
