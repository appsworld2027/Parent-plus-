const {sess,tab}=await import('./s.mjs?'+Date.now()); const {openClass}=await import('./cm.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await openClass(page);
  for(const [n,s] of [['Ria Test','present'],['Aarav Test','late'],['Kiara Test','absent']]) await page.getByRole('radio',{name:`${n}: ${s}`,exact:true}).click();
  await page.getByRole('button',{name:'Save attendance to class'}).click(); await page.waitForTimeout(5000);
  log((await L.lines(page,/saved|attendance|marked/i)).join('|').slice(0,600)); await L.shot(page,'dbg','att-saved');
  log('feedback btn disabled='+await page.getByRole('button',{name:'Write feedback for this class'}).isDisabled());
}
