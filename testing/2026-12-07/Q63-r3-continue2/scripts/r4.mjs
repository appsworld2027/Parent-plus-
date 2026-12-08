import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const tc=S.tok.coach;
 const seg=async(n=380)=>{ const t=await L.text(page,20000); const i=t.indexOf('Generate up to'); const k=t.indexOf('Close',i); return t.slice(i,k+5).split('\n').join(' | '); };
 await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(3000); log('retry preview => '+await seg());
 await page.getByText(/will be created/).first().scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['repeating-classes-SC-008'],'02-retry-only-missing');
 await page.getByRole('button',{name:/^Create 1 class$/}).click(); await page.waitForTimeout(4000); log('after retry create: '+(await L.lines(page,/created|could not/,20000)).join(' | '));
 log('sessions in Saturday U12: '+await A.get(page,tc,'class_sessions?select=starts_at,status&batch_id=neq.1ffd1153-87b9-43e2-a25d-ad74d56cd732&order=starts_at'));
 await page.getByRole('button',{name:'Repeat a class weekly'}).click(); await page.waitForTimeout(500);
 await page.getByLabel('Starting from',{exact:true}).fill('2026-12-14'); await page.getByLabel('Generate up to',{exact:true}).fill('2026-12-28'); await page.getByRole('button',{name:'Monday',exact:true}).click().catch(()=>{});
 await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(3000); log('all skipped => '+await seg()); log('create button count: '+await page.getByRole('button',{name:/^Create \d/}).count());
 await page.getByText('No classes to create').scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['repeating-classes-SC-010'],'01-all-skipped');
}
