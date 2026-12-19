// parent (signed-in driver page): add child q.child if missing, then Connect with pasted code from invite file q.tag
import fs from 'node:fs';
export default async function({page,L,log,q}){
  const inv=JSON.parse(fs.readFileSync(`/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q61-review/invite-${q.get('tag')}.json`,'utf8'));
  if(await page.getByRole('button',{name:'Add my first child',exact:true}).count()){ await page.getByRole('button',{name:'Add my first child',exact:true}).click(); await page.getByLabel('Child name',{exact:true}).fill(q.get('child')); await page.getByRole('button',{name:'Save child',exact:true}).click(); await page.waitForTimeout(5000); }
  await page.getByRole('tab',{name:'Parent Explore',exact:true}).click(); await page.getByRole('button',{name:'Connect a coach',exact:true}).click();
  await page.getByLabel('Child receiving this feedback',{exact:true}).selectOption({label:q.get('child')}); await page.getByLabel('Coach invitation code',{exact:true}).fill(inv.code);
  await page.getByRole('button',{name:'Review coach invitation',exact:true}).click(); await page.waitForTimeout(5000);
  log((await L.text(page,3500)).split('\n').filter(l=>/Coach student|right coach|could|email|Enter/i.test(l)).join(' | '));
  const cb=page.getByRole('checkbox',{name:'This is the right coach and child',exact:true}); if(await cb.count()){ await cb.click(); await page.getByRole('button',{name:'Request coach approval',exact:true}).click(); await page.getByText(/Connection request sent\./).waitFor({timeout:30000}).catch(()=>{}); log('claim: '+(await L.text(page,3000)).split('\n').filter(l=>/Connection request sent|could not|approval/i.test(l)).join(' | ')); }
  await L.shot(page,q.get('id')||'pclaim','claim-'+q.get('tag'));
}
