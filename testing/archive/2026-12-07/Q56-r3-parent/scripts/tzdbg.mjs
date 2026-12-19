import {cloneCtx} from './lib5b.mjs';
export default async function({parent,browser,L,log,q}){
  for(const time of [null,'2026-12-07T18:31:00Z']){
  const {ctx,page}=await cloneCtx(browser,parent,{tz:'America/New_York',time});
  await page.goto(L.BASE+'/parent',{waitUntil:'domcontentloaded'}); await page.waitForTimeout(8000);
  const t=await L.text(page,600); log(time+' => '+t.replace(/\n+/g,' / ').slice(0,300)); log('ss keys '+await page.evaluate(()=>Object.keys(sessionStorage).length)); await ctx.close(); }
}
