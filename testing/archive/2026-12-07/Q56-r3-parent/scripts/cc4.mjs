export default async function({coach:page,L,log,q}){
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:30000});
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(3500);
  const ev=[]; page.on('request',r=>{ if(/supabase\.co\/(rest|rpc)/.test(r.url())||/\/rest\/v1\//.test(r.url())) ev.push(r.method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,110)); });
  await page.getByRole('button',{name:/^Prepare December 2026 report/}).click(); await page.waitForTimeout(4000);
  log(ev.join('\n'));
}
