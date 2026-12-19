import {openCP,lines} from './cpl.mjs';
export default async function({page,L,log}){
  const P='coach-plus-coach-page-';
  // add a child whose name equals a word already on the shared page
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(4500);
  await page.getByRole('button',{name:'Add a student',exact:true}).click(); await page.waitForTimeout(1000);
  await page.getByLabel('Student name',{exact:true}).fill('Pottery'); await page.getByRole('button',{name:'q60 Clay Juniors',exact:true}).click().catch(()=>{});
  await page.getByRole('button',{name:'Save student',exact:true}).click(); await page.waitForTimeout(4000); log('student saved: '+(await L.text(page,500)).replace(/\n+/g,' | ').slice(0,200));
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await openCP(page,L); await page.waitForTimeout(3500);
  const st=await page.getByTestId('coach-page-status').innerText(); const msg=await page.getByTestId('coach-page-message').allInnerTexts();
  log('X-051 status='+st+' warning='+msg.join('/')); for(const id of ['CP-05b','X-051']) await L.shot(page,P+id,'01-warning-after-roster-add');
  // CP-05 / X-050 child named in field after roster has "Pottery": editing page to still name him; attempt Save changes
  const btn=await page.getByRole('button',{name:/Stop sharing|Share link/}).count(); log('stop/share buttons visible='+btn);
}
