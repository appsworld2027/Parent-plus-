import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const tc=S.tok.coach;
 await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1200); const bk=page.getByRole('button',{name:'Back to students'}); if(await bk.count()) await bk.click().catch(()=>{}); const bb=page.getByRole('button',{name:'Batches',exact:true}); if(await bb.count()) await bb.click(); await page.waitForTimeout(800);
 const b2=page.getByRole('button',{name:'Back to batches'}); if(await b2.count()){ await b2.click(); await page.waitForTimeout(800);} 
 await page.getByRole('button',{name:'Create a batch',exact:true}).click(); await page.waitForTimeout(800);
 await page.getByLabel('Batch name',{exact:true}).fill('Archive Me Q63'); await page.getByLabel('Room or location',{exact:true}).fill('Studio C'); await page.getByLabel('Monthly fee (₹)',{exact:true}).fill('1000'); await page.getByRole('button',{name:'Save batch',exact:true}).click(); await page.waitForTimeout(3500);
 const bats=JSON.parse((await A.get(page,tc,'batches?select=id,name,archived_at')).slice(4)); const b=bats.find(x=>x.name==='Archive Me Q63'); log('batch '+JSON.stringify(b));
 log('venue before archive: '+await A.call(page,tc,'save_venue_note',{target_batch:b.id,venue_in:'Hall (fictional)',rent_in:'x'}));
 const bb2=page.getByRole('button',{name:'Batches',exact:true}); if(await bb2.count()) await bb2.click(); await page.waitForTimeout(800);
 await page.getByRole('button',{name:'Archive batch Archive Me Q63',exact:true}).scrollIntoViewIfNeeded(); await page.getByRole('button',{name:'Archive batch Archive Me Q63',exact:true}).click(); await page.waitForTimeout(600); await page.getByRole('button',{name:'Confirm archive batch'}).click(); await page.waitForTimeout(3000);
 log('after archive: '+(await L.lines(page,/archived|Archived/i,6000)).slice(0,3).join('|'));
 log('venue after archive: '+await A.call(page,tc,'save_venue_note',{target_batch:b.id,venue_in:'CHANGED',rent_in:'y'}));
 log('rent end after archive: '+await A.call(page,tc,'save_rent_end',{target_batch:b.id,ends_in:'2027-03-01'}));
 log('venue row after: '+(await A.get(page,tc,'batch_venue_notes?select=venue,rent_note&batch_id=eq.'+b.id)));
 const ob=page.getByRole('button',{name:'Open batch Archive Me Q63',exact:true}); log('open btn count '+await ob.count()+' disabled='+(await ob.count()?await ob.isDisabled():'n/a'));
 await page.getByText('Archive Me Q63').first().scrollIntoViewIfNeeded(); await H.shots(page,['venue-reschedule-history-SC-003'],'01-archived-batch');
}
