import {cloneCtx} from './lib5b.mjs'; import {axe} from './axe1.mjs';
export default async function({coach,browser,L,log}){
  const open=async(size)=>{ const {ctx,page}=await cloneCtx(browser,coach,{size}); await page.goto(L.BASE,{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Students'}).waitFor({timeout:40000}); await page.getByRole('tab',{name:'Students'}).click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(3000); return {ctx,page}; };
  for(const size of [[320,568],[390,844],[768,1024],[1440,900],[844,390]]){
    const {ctx,page}=await open(size); await page.getByRole('button',{name:/^Prepare December 2026 report/}).click(); await page.waitForTimeout(3500);
    const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,bw:document.body.scrollWidth}));
    const sb=page.getByRole('button',{name:/Send (report )?in app/}).first(); await sb.scrollIntoViewIfNeeded(); const b=await sb.boundingBox(); 
    log(`${size.join('x')}: scrollW=${m.sw} clientW=${m.cw} sendBtn x=${Math.round(b.x)} w=${Math.round(b.width)} inViewport=${b.x>=0&&b.x+b.width<=size[0]}`); await L.shot(page,'coach-plus-child-card-X-019',`${size.join('x')}`);
    if(size[0]===320){ /* contrast at narrow */ }
    await ctx.close(); }
  {const {ctx,page}=await open([195,422]); await page.getByRole('button',{name:/^Prepare December 2026 report/}).click(); await page.waitForTimeout(3500); const v=await axe(page); log('200% axe: '+JSON.stringify(v.map(x=>x.id+':'+x.impact+':'+x.n))); const m=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth})); log('200% overflow '+JSON.stringify(m)); await page.getByRole('button',{name:/Send (report )?in app/}).first().scrollIntoViewIfNeeded(); await L.shot(page,'coach-plus-child-card-X-018','01-200pct-card'); await ctx.close();}
  {const {ctx,page}=await open([390,844]); await page.evaluate(()=>{window.scrollTo(0,0)}); const trail=[]; 
    const btn=page.getByRole('button',{name:/^Prepare December 2026 report/}); await btn.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(3500);
    for(let i=0;i<8;i++){ await page.keyboard.press('Tab'); trail.push(await page.evaluate(()=>{const e=document.activeElement; const cs=getComputedStyle(e); return (e.getAttribute('aria-label')||e.innerText||e.tagName).trim().replace(/\s+/g,' ').slice(0,30)+(cs.outlineStyle!=='none'?' [outline '+cs.outlineWidth+']':'');})); }
    log('keyboard trail after opening preview: '+trail.join(' > ')); await L.shot(page,'coach-plus-child-card-X-016','01-keyboard-preview'); await ctx.close();}
}
