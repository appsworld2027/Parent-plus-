import {cloneCtx} from './lib5b.mjs';
export default async function({parent,browser,L,log,q}){
  const vps=[[320,568],[390,844],[412,915],[768,1024],[1280,800]];
  for(const [w,h] of vps){
    const {ctx,page}=await cloneCtx(browser,parent,{size:[w,h]}); await page.goto(L.BASE+'/parent',{waitUntil:'domcontentloaded'}); await page.getByRole('button',{name:'Add a child',exact:true}).first().waitFor({timeout:40000}); await page.waitForTimeout(1500);
    const name=`Vp${w} Q56 Test`; const n0=await page.getByRole('tab',{name:/^Choose child /}).count();
    await page.getByRole('button',{name:'Add a child',exact:true}).first().click(); const f=page.getByLabel('Child name',{exact:true}); await f.waitFor({timeout:15000}); await f.fill(name);
    await page.keyboard.press('Tab'); const trail=[]; for(let i=0;i<14;i++){ const n=await page.evaluate(()=>(document.activeElement.getAttribute('aria-label')||document.activeElement.innerText||'').trim().slice(0,24)); trail.push(n); if(n==='Save child') break; await page.keyboard.press('Tab'); }
    const sv=page.getByRole('button',{name:'Save child',exact:true}); const box=await sv.boundingBox(); const inView=box&&box.y>=0&&box.y+box.height<=h; 
    // reachable by scrolling?
    await sv.scrollIntoViewIfNeeded(); const box2=await sv.boundingBox(); const reach=box2&&box2.y>=0&&box2.y+box2.height<=h;
    await L.shot(page,'core-parent-workspace-X-401',`${w}x${h}-before-save`);
    const focused=await page.evaluate(()=>document.activeElement.getAttribute('aria-label')||document.activeElement.innerText);
    await page.keyboard.press('Enter'); await page.waitForTimeout(4500);
    const n1=await page.getByRole('tab',{name:/^Choose child /}).count(); const dup=await page.getByRole('tab',{name:`Choose child ${name}`,exact:true}).count();
    log(`${w}x${h}: tabTrail=${trail.join('>').slice(-60)} focused=${focused} saveBoxY=${box?Math.round(box.y):'none'} visibleWithoutScroll=${inView} reachableByScroll=${reach} children ${n0}->${n1} namedChild=${dup}`);
    await L.shot(page,'core-parent-workspace-X-401',`${w}x${h}-after-save`); await ctx.close();
  }
}
