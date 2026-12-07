export default async function({page,L,log,q}){
  const id='FIX-502'; const vp=page.viewportSize(); const tag=vp.width+'x'+vp.height;
  await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(4000);
  await page.getByRole('button',{name:'Add a child',exact:true}).first().click().catch(async()=>{ await page.getByText('＋ Add child').first().click(); }); await page.waitForTimeout(1500);
  log(JSON.stringify(await L.buttons(page)).slice(0,500));
  await page.getByLabel('Child name',{exact:true}).fill(q.get('child')); 
  // colour radios
  const radios=await page.getByRole('radio').evaluateAll(es=>es.map(e=>({n:e.getAttribute('aria-label')||e.innerText,c:e.getAttribute('aria-checked'),box:(()=>{const b=e.getBoundingClientRect();return [Math.round(b.width),Math.round(b.height)]})()})));
  log('radios '+tag+': '+JSON.stringify(radios)); log('radiogroup: '+JSON.stringify(await page.getByRole('radiogroup').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')))));
  const sv=page.getByRole('button',{name:'Save child',exact:true}); await sv.scrollIntoViewIfNeeded().catch(()=>{}); const bb=await sv.boundingBox();
  log('Save child bbox '+tag+': '+JSON.stringify(bb)+' viewport '+JSON.stringify(vp)+' fullyInside='+(bb&&bb.y>=0&&bb.y+bb.height<=vp.height&&bb.x>=0&&bb.x+bb.width<=vp.width));
  await L.shot(page,id,'01-sheet-'+tag);
  await sv.click(); await page.waitForTimeout(5000); const t=await L.text(page,2500); log('after save '+tag+': saved msg='+/Child saved/.test(t)+' child listed='+t.includes(q.get('child'))); await L.shot(page,id,'02-after-save-'+tag);
}
