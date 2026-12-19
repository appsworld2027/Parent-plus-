export default async function({browser,L,log}){
  for(const b of ['0123456789abcdef','ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCD','0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdeg']){
    const ctx=await L.newCtx(browser); const page=await ctx.newPage(); await page.goto(L.BASE+'/parent#invite='+b,{waitUntil:'networkidle'}); await page.waitForTimeout(1000);
    log('fresh page malformed ('+b.length+' chars): hash="'+await page.evaluate(()=>location.hash)+'" stored='+await page.evaluate(()=>!!sessionStorage.getItem('parentplus.invite-link.v1'))); await ctx.close(); }
}
