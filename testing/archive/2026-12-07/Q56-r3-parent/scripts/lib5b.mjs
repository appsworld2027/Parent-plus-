// Clone a signed-in page's sessionStorage (the app keeps the Supabase session there) into a new context with another time zone / clock.
export async function cloneCtx(browser,page,{tz='Asia/Kolkata',size=[390,844],time=null,extra={}}={}){
  const dump=await page.evaluate(()=>JSON.stringify(Object.fromEntries(Object.entries(sessionStorage))));
  const ctx=await browser.newContext({viewport:{width:size[0],height:size[1]},timezoneId:tz,locale:'en-IN',...extra});
  await ctx.addInitScript(d=>{ try{ if(!sessionStorage.getItem('__q56')){ const o=JSON.parse(d); for(const k in o) sessionStorage.setItem(k,o[k]); sessionStorage.setItem('__q56','1'); } }catch{} },dump);
  const p=await ctx.newPage(); if(time) await p.clock.install({time:new Date(time)}); return {ctx,page:p};
}
