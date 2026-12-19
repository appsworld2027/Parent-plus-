const {sess,tab}=await import('./s.mjs?'+Date.now()); const {openClass}=await import('./cm.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await openClass(page); await page.getByRole('button',{name:'Write feedback for this class'}).click(); await page.waitForTimeout(5000);
  await page.getByRole('button',{name:'One child'}).click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'Ria Test',exact:true}).click();
  try{ await page.getByLabel('Linked class (optional)').selectOption({index:1}); }catch(e){ log('linked class select: '+String(e).slice(0,100)); }
  await page.getByLabel('Observation text',{exact:true}).fill('Rolled a smooth ball today');
  await page.getByRole('button',{name:'Save draft to workspace'}).click(); await page.waitForTimeout(4000);
  log('after draft: '+(await L.lines(page,/draft|saved|recorded|revision|Review|share|photo/i)).join('|').slice(0,900)); await L.shot(page,'core-feedback-observations-X-002','01-draft-saved');
  await page.getByRole('button',{name:'Save feedback'}).click(); await page.waitForTimeout(5000);
  log('after record: '+(await L.lines(page,/draft|saved|recorded|revision|Review|share|photo/i)).join('|').slice(0,900)); await L.shot(page,'core-feedback-observations-X-002','02-recorded');
  log(JSON.stringify((await L.buttons(page)).filter(x=>/review|share|photo|history|Edit|revis/i.test(x))));
}
