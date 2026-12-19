export default async function({coach:page,L,log}){
  const ev=[]; page.on('response',async r=>{ if(/\/rpc\//.test(r.url())&&r.request().method()==='POST'&&r.status()>=400) ev.push(r.url().split('/rpc/')[1]+' '+r.status()+' '+(await r.text().catch(()=>'')).slice(0,300)); });
  const sh=page.getByRole('button',{name:'Share approved feedback to Parent'}); if(!(await sh.count())){ await page.getByRole('button',{name:'Review and share to Parent'}).first().click(); await page.waitForTimeout(1500); }
  const cb=page.getByRole('checkbox',{name:'I reviewed the feedback, recipients and media for parents'}); if(await cb.count()&&!(await cb.isChecked().catch(()=>false))) await cb.click();
  await sh.click(); await page.waitForTimeout(5000); log(ev.join('\n')||'no 4xx');
}
