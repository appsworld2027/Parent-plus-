const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log,q}=env; const {page}=await sess(env,'parent'); const id=q.get('id')||'dbg';
  await page.waitForTimeout(1500); const r=page.getByRole('button',{name:'Refresh',exact:true}); if(await r.count()) await r.first().click(); await page.waitForTimeout(4000);
  const t=await L.text(page,6000); const i=t.indexOf('From coaches'); log(t.slice(i,i+900).replace(/\n/g,'|'));
  log('images: '+await page.locator('img').count()+' private-preview links: '+await page.getByText(/preview|photo/i).count());
  await page.getByText('From coaches').scrollIntoViewIfNeeded(); await L.shot(page,id,'01-parent-home');
}
