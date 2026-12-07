export default async function({parent:page,L,log,q}){
  const ev=[]; page.on('request',r=>{ if(/\/rpc\/(send|withdraw)_parent_signal/.test(r.url())) ev.push(r.url().split('/rpc/')[1].slice(0,20)+' '+(r.postData()||'').match(/"signal":"[a-z_]*"/)); });
  const show=async(l,step)=>{ const t=await L.text(page,6000); const a=t.indexOf('Today’s class'); log(l+': '+t.slice(a+14,a+170).replace(/\n+/g,' / ')); await page.getByText('Today’s class').first().scrollIntoViewIfNeeded(); await L.shot(page,'parent-quick-signals-X-023',step); };
  await page.getByRole('button',{name:'Running late'}).click(); await page.waitForTimeout(4000); await show('after Running late','11-sent');
  await page.getByRole('button',{name:'Dropped off'}).click(); await page.waitForTimeout(4000); await show('changed to Dropped off','12-changed');
  await page.getByRole('button',{name:'Undo',exact:true}).click(); await page.waitForTimeout(4000); await show('after Undo','13-undo');
  log(ev.join(' | '));
}
