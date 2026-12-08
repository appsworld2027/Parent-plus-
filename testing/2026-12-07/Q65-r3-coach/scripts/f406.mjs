// FIX-406: fresh sign-in of q.r with academies request stalled: q.stall = 1 (first only) or 2 (first two). Stall = hold 60 s then abort.
export default async function({browser,L,log,q}){
  const r=q.get('r'); const n=+q.get('stall'); const id='FIX-406'; const ctx=await L.newCtx(browser); const page=await ctx.newPage(); let calls=0; const T0=Date.now(); const ev=[];
  await page.route(/rest\/v1\/academies\?select=id%2Cname%2Ctimezone/,async route=>{ if(route.request().method()==='OPTIONS') return route.continue(); calls++; const k=calls; ev.push(`academies call ${k} at +${Date.now()-T0} ms`); if(k<=n){ await new Promise(res=>setTimeout(res,60000)); return route.abort('timedout').catch(()=>{}); } return route.continue(); });
  await page.goto(L.BASE+'/',{waitUntil:'networkidle'}); await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(r)); await page.getByLabel('Password',{exact:true}).fill(L.PW);
  const t1=Date.now(); await page.getByRole('button',{name:'Sign in',exact:true}).click();
  let res='none'; for(let i=0;i<90;i++){ await page.waitForTimeout(1000); const t=await L.text(page,3000); if(await page.getByRole('tab',{name:'Today',exact:true}).count()){ res='WORKSPACE OPENED'; break; } if(/reconnect|could not be loaded|Reference|PP-/i.test(t)){ res='ERROR SCREEN'; break; } }
  log(`stall=${n}: result=${res} after ${Math.round((Date.now()-t1)/1000)} s; ${ev.join('; ')}; load ${(await import('node:os')).loadavg()[0].toFixed(2)}`);
  log((await L.text(page,1200)).replace(/\n/g,' | ')); await L.shot(page,id,'stall'+n+'-result');
  if(res==='ERROR SCREEN'){ log(JSON.stringify((await L.buttons(page)).slice(0,10))); }
  await ctx.close();
}
