export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const eml=L.emailFor('coach');
  const go=async()=>{ await page.goto(L.BASE,{waitUntil:'networkidle'}); await page.getByRole('button',{name:'Forgot password?',exact:true}).click(); await page.waitForTimeout(500); };
  const send=async(e)=>{ await page.getByLabel('Email address',{exact:true}).fill(e); const t=Date.now(); await page.getByRole('button',{name:'Send recovery email',exact:true}).click(); await page.waitForTimeout(3500); return {t:sw((await L.text(page,2000)).slice(0,330)),ms:Date.now()-t}; };
  const rt='**/auth/v1/recover**';
  const real=[]; page.on('request',r=>{ if(/auth\/v1\/recover/.test(r.url())) real.push(r.method()); });
  await go(); await page.getByLabel('Email address',{exact:true}).fill(eml); const b=page.getByRole('button',{name:'Send recovery email',exact:true}); await b.dblclick(); await page.waitForTimeout(3500); out('rc-dbl-requests',real.filter(m=>m==='POST').length); await L.cshot(page,'rc-dbl');
  for(const [k,fn] of [['429-realbody',r=>r.fulfill({status:429,contentType:'application/json',body:'{"code":429,"error_code":"over_email_send_rate_limit","msg":"email rate limit exceeded"}'})],['500',r=>r.fulfill({status:500,contentType:'application/json',body:'{"msg":"smtp stack boom"}'})],['offline',r=>r.abort('internetdisconnected')],['timeout',async r=>{ await new Promise(s=>setTimeout(s,16000)); r.abort('timedout'); }]]){
    await go(); await page.route(rt,fn); const x=await send(eml); out('rc-'+k,x.t+' ms='+x.ms+' rawLeak='+/boom|smtp|stack/.test(x.t)); await L.cshot(page,'rc-'+k); await page.unroute(rt); }
  // lost response after server saved: let request through, drop response, then retry
  await go(); await page.route(rt,async r=>{ await r.fetch().catch(()=>{}); await r.abort('connectionreset'); }); const lr=await send(eml); out('rc-lost-response',lr.t); await page.unroute(rt); const rr=await send(eml); out('rc-retry-after-lost',rr.t); await L.cshot(page,'rc-lost');
  // timing known vs unknown
  const ms=[]; for(const e of [eml,'qa-r3-q52-nobody@example.test']){ await go(); const x=await send(e); ms.push(x.ms); } out('rc-timing-known-vs-unknown-ms',ms.join(' vs '));
  // recovery link variants (no real mail): foreign host / raw token / altered code
  for(const u of ['/?code=abcdefghijklmnop','/#access_token=abc.def.ghi&refresh_token=x&type=recovery','/?redirect_to=https://evil.example/&code=zzz','/?error=access_denied&error_code=otp_expired&error_description=expired']){ await page.goto(L.BASE+u,{waitUntil:'networkidle'}); await page.waitForTimeout(2500); out('rc-link '+u.slice(0,40),sw((await L.text(page,500))).slice(0,230)+' | url='+page.url().replace(L.BASE,'').slice(0,40)); }
  await L.cshot(page,'rc-badlink');
}
