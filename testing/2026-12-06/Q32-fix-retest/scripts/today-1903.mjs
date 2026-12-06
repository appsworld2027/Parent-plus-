// QA-DEF-1903 / 1904 / 1902: Today > Needs you voice-draft row opens that draft's review.
import fs from 'node:fs';
export default async function({page,L,log}){
  const ID='QA-DEF-1903'; const ev=[]; L.trace(page,ev);
  let draftsJson=''; page.on('response',async r=>{ if(/rest\/v1\/(voice_drafts|rpc\/.*voice.*draft)/.test(r.url())) { try{ draftsJson+=r.url().replace(/^https:\/\/[^/]+/,'').replace(/\?.*/,'')+' '+(await r.text()).slice(0,1500)+'\n'; }catch{} } });
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(7000);
  const row=page.getByText(/voice note drafts? to review/i).first();
  await row.scrollIntoViewIfNeeded().catch(()=>{});
  await L.shot(page,ID,'01-today-needs-you');
  const tx=await L.text(page,6000); log('TODAY\n'+tx.match(/Needs you[\s\S]{0,900}/)?.[0]);
  log('row count', await row.count());
  const tap=page.getByText(/Review and send to parents/i).first();
  if(await tap.count()) await tap.click(); else await row.click();
  await page.waitForTimeout(6000);
  await L.shot(page,ID,'02-after-tap');
  const after=await L.text(page,6000); log('AFTER TAP\n'+after);
  log('cards "Which child is this for?":', (after.match(/Which child is this for\?/g)||[]).length, '| heading:', after.match(/Needs assigning \(\d+\)/)?.[0]);
  await page.screenshot({path:L.SHOTS+'QA-DEF-1904--01-review-full.png',fullPage:true});
  // QA-DEF-1902: Type instead from the Speak screen
  const ti=page.getByRole('button',{name:/Type instead/i}).or(page.getByText('Type instead',{exact:true})).first();
  log('Type instead visible on review:', await ti.count());
  log('DRAFT READS\n'+draftsJson.slice(0,3000));
  log('TRACE\n'+ev.filter(e=>/voice|draft/i.test(e)).join('\n'));
}
