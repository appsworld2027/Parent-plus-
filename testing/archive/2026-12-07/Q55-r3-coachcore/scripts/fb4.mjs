const {sess,tab}=await import('./s.mjs?'+Date.now()); const {openClass}=await import('./cm.mjs?'+Date.now());
export default async function(env){ const {L,log,q}=env; const {page}=await sess(env,'coach'); const child=q.get('child')||'Kiara Test'; const text=q.get('text')||'Kiara joined two clay coils';
  await openClass(page); await page.getByRole('button',{name:'Write feedback for this class'}).click(); await page.waitForTimeout(5000);
  await page.getByRole('button',{name:'One child'}).click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:child,exact:true}).click();
  await page.getByLabel('Linked class (optional)').selectOption({index:1});
  await page.getByLabel('Observation text',{exact:true}).fill(text);
  await page.getByRole('button',{name:'Save feedback'}).click(); await page.waitForTimeout(5000);
  log((await L.lines(page,/Recorded|recorded in/i)).join('|')); 
  await page.getByRole('button',{name:'Review and share to Parent'}).click(); await page.waitForTimeout(8000);
  log((await L.lines(page,/photo|Everyone pictured|handoff|Media blocked|permission/i)).join('|').slice(0,1200)); log(JSON.stringify((await L.buttons(page)).filter(x=>/photo|handoff|reviewed|Share approved/i.test(x))));
  await page.getByText('Who should receive this?').scrollIntoViewIfNeeded(); await L.shot(page,'core-class-media-V4-S-26','02-review-kiara-photo-blocked');
}
