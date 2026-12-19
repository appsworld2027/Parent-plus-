// QA-DEF-3801 control: one data request refused with 401 while the session is still valid on the server -> stay signed in.
export default async function({page,L,log}){
  let k=0; await page.route('**/rest/v1/**', r=>{ k++; return k===1? r.fulfill({status:401,contentType:'application/json',body:'{"message":"JWT expired"}'}) : r.continue(); });
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(8000);
  const t=await L.text(page,3000); log(`3801 control: M18=${t.includes('Your session ended')} stillSignedIn=${await page.getByRole('tab',{name:'Today',exact:true}).count()>0}`);
  await L.shot(page,'QA-DEF-3801','03-coach-single-401-control');
}
