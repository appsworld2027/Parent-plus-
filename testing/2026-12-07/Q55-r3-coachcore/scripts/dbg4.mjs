const {sess,tab}=await import('./s.mjs?'+Date.now()); const {openClass,openMedia,tick}=await import('./cm.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  const ev=[]; L.trace(page,ev);
  await openClass(page); await openMedia(page);
  await page.getByLabel('Student consent record',{exact:true}).selectOption({label:'Ria Test'}); await page.waitForTimeout(1000);
  log(JSON.stringify(await L.buttons(page)).slice(0,1500));
  await page.getByLabel('Consenting guardian name',{exact:true}).fill('Priya Test');
  await page.getByLabel('Permission evidence or withdrawal note',{exact:true}).fill('Verbal permission given at pickup, fictional');
  for(const n of ['Guardian permits class photos','Guardian permits class videos','Guardian permits sharing class media with parents','I confirm this records the guardian’s actual decision']) await page.getByRole('checkbox',{name:n,exact:true}).click();
  await page.getByRole('button',{name:'Save guardian permission',exact:true}).click(); await page.waitForTimeout(5000);
  log(ev.join('\n')); log((await L.lines(page,/permission|recorded|alert|could not|Record/i)).join('|')); await L.shot(page,'dbg','consent');
}
