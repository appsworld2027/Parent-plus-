// q.marks = "Ria:present,Dev:absent" ; optional q.reopen=1 first
export default async function({page,L,log,q}){
  const id=q.get('id')||'FIX-0600'; const who=q.get('who');
  if(q.get('reopen')){ await page.getByRole('button',{name:'Reopen saved attendance'}).click(); await page.waitForTimeout(2000); }
  for(const m of q.get('marks').split(',')){ const [n,s]=m.split(':'); const row=page.locator('xpath=//*[normalize-space(text())="'+n+' Q65 Test"]/ancestor::*[.//*[normalize-space(text())="absent"]][1]'); await row.getByText(s,{exact:true}).first().click(); await page.waitForTimeout(400); }
  await L.shot(page,id,'02-marked-'+who+'-'+q.get('tag'));
  await page.getByRole('button',{name:'Save attendance to class'}).click(); await page.waitForTimeout(5000);
  const t=await L.text(page,3500); log(t.split('\n').filter(l=>/saved|Saved|marked|could|refus|permission|not allowed|Reference/i.test(l)).slice(0,6).join(' | ')); await L.shot(page,id,'03-saved-'+who+'-'+q.get('tag'));
}
