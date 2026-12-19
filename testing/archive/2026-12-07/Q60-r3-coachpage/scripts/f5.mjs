import {openCP} from './cpl.mjs';
export default async function({page,L,log}){
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await openCP(page,L);
  await page.getByText('Coach page for parents').first().scrollIntoViewIfNeeded(); await page.evaluate(()=>window.scrollTo(0,200));
  log('status='+await page.getByTestId('coach-page-status').innerText()+' labelActivity='+await page.getByLabel('Activity',{exact:true}).count());
  for(const id of ['CP-01','CP-13']) await L.shot(page,'coach-plus-coach-page-'+id,'02-top-label-activity');
}
