export default async function({coach:page,L,log}){
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(2000);
  const t=await L.text(page,3500); const i=t.indexOf('Needs you'); log(t.slice(i,i+300).replace(/\n/g,' | '));
  log(JSON.stringify((await L.buttons(page)).slice(0,25)));
  await L.shot(page,'setup','today3');
}
