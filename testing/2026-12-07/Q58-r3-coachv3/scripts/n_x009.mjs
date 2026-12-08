import * as H from './h2.mjs';
export default async function({coach:page,L,log,q}){
  await page.getByRole('button',{name:'Cancel archive'}).click().catch(()=>{});
  // loading state: delay observation requests
  await page.route(/\/rest\/v1\/observation/,async r=>{ await new Promise(s=>setTimeout(s,6000)); await r.continue(); });
  await page.reload({waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:40000});
  await page.waitForTimeout(1200); log('loading: '+await H.needs(page)); await H.shotAt(page,'coach-needs-you-X-009','01-loading-checking','Checking…');
  await page.unroute(/\/rest\/v1\/observation/);
  log('plural: '+await H.waitNeeds(page)); await H.shotAt(page,'coach-needs-you-X-009','02-plural-3-children','3 children need feedback');
}
