export default async function({page,L,log}){
  await page.getByRole('button',{name:/menu/i}).first().click().catch(async()=>page.getByText('☰').click()); await page.waitForTimeout(1200);
  await page.getByText('Families',{exact:true}).first().click(); await page.waitForTimeout(3000);
  await page.getByText('Ria Sen').first().click(); await page.waitForTimeout(2500);
  const hdr=async()=>{ const t=await L.text(page,3500); return t.split('\n').filter(l=>/Not invited|Invited|Pending|Approved|Connected|not connected|Parent is connected|they see/i.test(l)).join(' | '); };
  const r=page.getByRole('button',{name:'Refresh Parent requests'}); if(await r.count()) await r.click(); await page.waitForTimeout(3000);
  log('PENDING VIEW: '+await hdr()); log('SHOT '+await L.shot(page,'QA-DEF-2002','pending-approval'));
  log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('button,[role=checkbox]')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().slice(0,60)))));
}
