export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 const seg=async(n=500)=>{ const t=await L.text(page,12000); const i=t.indexOf('Make-up classes'); return t.slice(i,i+n).split('\n').join(' | '); };
// 
 // SC-007 load failure
 await page.route('**/rest/v1/makeup_offers**',r=>r.abort('failed')); await page.route('**/rest/v1/makeup_requests**',r=>r.abort('failed'));
 await H.openBatch(page,'Sunrise Under-10'); await page.waitForTimeout(9000); log('LOADFAIL: '+await seg(300)); log((await L.lines(page,/Make-up requests could not|Try again/,12000)).join('|'));
 await page.getByText('Make-up classes could not be loaded. Nothing was changed.').scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['makeup-classes-SC-007'],'01-load-failed');
 await page.unroute('**/rest/v1/makeup_offers**'); await page.unroute('**/rest/v1/makeup_requests**');
 await page.getByRole('button',{name:'Try again',exact:true}).first().click(); await page.waitForTimeout(3000); log('RECOVERED: '+await seg(250));
 await H.shots(page,['makeup-classes-SC-007'],'02-after-try-again');
}
