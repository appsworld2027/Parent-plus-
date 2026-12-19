const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log,q}=env; const {page}=await sess(env,'coach'); const who=q.get('who')||'ria'; const id=q.get('id')||'hist';
  await tab(page,'Post'); await page.waitForTimeout(5000);
  const b=page.getByRole('button',{name:'Open recorded observation'}); const n=await b.count();
  for(let i=0;i<n;i++){ await b.nth(i).click(); await page.waitForTimeout(3000); const t=await L.text(page,1500); if(t.includes(who==='ria'?'Ria Test':'Kiara Test')&&t.includes('Selected students: 1')) break; await tab(page,'Post'); await page.waitForTimeout(4000); }
  await page.getByRole('button',{name:'Review and share to Parent'}).click(); await page.getByText('Who should receive this?').waitFor({timeout:30000}); await page.waitForTimeout(2000);
  const t=await L.text(page,9000); const i=t.indexOf('Held feedback and review history'); log(t.slice(i,i+700).replace(/\n/g,'|'));
  await page.getByText('Held feedback and review history').scrollIntoViewIfNeeded(); await L.shot(page,id,'01-history-'+who);
}
