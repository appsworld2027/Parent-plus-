import * as H from './h2.mjs';
export default async function({pages,L,log,q}){ const page=pages.coach2; const seen=[];
  const old=new Date(Date.now()-8*86400e3).toISOString();
  await page.route(/\/rest\/v1\/observation/,async r=>{ const res=await r.fetch(); let b=await res.text(); seen.push(r.request().url().replace(/^https:\/\/[^/]+/,'').slice(0,70)); try{ const j=JSON.parse(b); if(Array.isArray(j)&&j.length&&'recorded_at' in j[0]){ j.forEach(o=>{ if(o.recorded_at) o.recorded_at=old; }); b=JSON.stringify(j);} }catch{} await r.fulfill({response:res,body:b}); });
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:40000});
  log('urls '+[...new Set(seen)].join(' ; ')); log('today with recorded_at 8 days old: '+await H.waitNeeds(page)); await H.shotAt(page,'coach-needs-you-SC-007','01-8-days-old-counted-again','1 child needs feedback');
  await page.unroute(/\/rest\/v1\/observation/);
  const t6=new Date(Date.now()-6*86400e3).toISOString(); await page.route(/\/rest\/v1\/observation/,async r=>{ const res=await r.fetch(); let b=await res.text(); try{ const j=JSON.parse(b); if(Array.isArray(j)&&j.length&&'recorded_at' in j[0]){ j.forEach(o=>{ if(o.recorded_at) o.recorded_at=t6; }); b=JSON.stringify(j);} }catch{} await r.fulfill({response:res,body:b}); });
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:40000});
  log('6 days old: '+await H.waitNeeds(page)); await H.shotAt(page,'coach-needs-you-SC-007','02-6-days-old-not-counted','All caught up');
  await page.unroute(/\/rest\/v1\/observation/); await page.reload({waitUntil:'networkidle'});
}
