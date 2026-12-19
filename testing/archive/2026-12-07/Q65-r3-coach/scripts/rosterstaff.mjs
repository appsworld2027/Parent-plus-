export default async function({page,L,log,q}){
  const ev=[]; const h=async r=>{ if(/supabase\.co\/rest/.test(r.url())&&r.request().method()!=='OPTIONS'){ let b=''; try{ b=(await r.text()).slice(0,140);}catch{} ev.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+\/rest\/v1\//,'').slice(0,110)+' => '+b); } }; page.on('response',h);
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(1000);
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Refresh roster',exact:true}).click(); await page.waitForTimeout(6000);
  log((await L.text(page,800)).replace(/\n/g,' | ')); log(ev.join('\n')); page.off('response',h);
}
