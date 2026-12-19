import {cloneCtx} from './lib5b.mjs';
export default async function({parent,browser,L,log}){
  const {ctx,page}=await cloneCtx(browser,parent,{size:[195,422]}); await page.goto(L.BASE+'/parent',{waitUntil:'domcontentloaded'}); await page.getByRole('button',{name:'Running late'}).waitFor({timeout:40000}); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Running late'}).scrollIntoViewIfNeeded(); await page.evaluate(()=>{ const e=[...document.querySelectorAll('[role=button]')].find(x=>x.innerText.trim()==='Running late'); e.scrollIntoView({block:'start'}); }); await page.waitForTimeout(500);
  await L.shot(page,'parent-quick-signals-X-020','04-200pct-signals');
  const r=await page.evaluate(()=>[...document.querySelectorAll('[role=button]')].filter(x=>/Running late|Missing today|Dropped off/.test(x.innerText)).map(x=>{const b=x.getBoundingClientRect(); return [x.innerText.trim(),Math.round(b.left),Math.round(b.right),Math.round(b.height)];})); log(JSON.stringify(r)); await ctx.close();
}
