export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  const eml=L.emailFor('pw'), A=L.acct();
  // --- SS-01/02 token renewal with fake clock (own context so the shared page keeps real time)
  const X=await newCtx([390,844]); const p=X.page; const nets=[];
  await p.clock.install({time:new Date()});
  p.on('request',r=>{ if(/auth\/v1\/token\?grant_type=refresh_token/.test(r.url())) nets.push(r.method()); });
  await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(eml); await p.getByLabel('Password',{exact:true}).fill(A.pw.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await L.waitToday(p,60000);
  await p.getByRole('button',{name:'Add to My Week'}).first().scrollIntoViewIfNeeded().catch(()=>{});
  await p.getByLabel('Where or what',{exact:true}).fill('half typed draft text'); await p.waitForTimeout(500);
  const seen=[]; const watch=setInterval(async()=>{ try{ const t=await p.locator('body').innerText(); if(/Opening your workspace/.test(t)) seen.push('OPENING'); }catch{} },50);
  await p.clock.runFor(59*60*1000); await p.waitForTimeout(2500); clearInterval(watch);
  out('ss01-refresh-calls',nets.length); out('ss01-form-kept',await p.getByLabel('Where or what',{exact:true}).inputValue()); out('ss01-opening-seen',seen.length); out('ss01-still-today',await p.getByRole('tab',{name:'Today',exact:true}).isVisible()); await L.cshot(p,'ss01-after-renew');
  await p.clock.runFor(30*60*1000); await p.waitForTimeout(2500); out('ss01-after-90min-calls',nets.length+' form='+await p.getByLabel('Where or what',{exact:true}).inputValue().catch(()=>'gone'));
  // --- SS-11 second tab signs in as another coach (same context)
  const p2=await X.ctx.newPage(); await p2.goto(L.BASE,{waitUntil:'networkidle'}); await p2.getByLabel('Email address',{exact:true}).fill(L.emailFor('coach2')); await p2.getByLabel('Password',{exact:true}).fill(A.coach2.pw); await p2.getByRole('button',{name:'Sign in',exact:true}).click(); await p2.waitForTimeout(6000);
  out('ss11-tab2',sw((await L.text(p2,200)))); await p.bringToFront(); await p.waitForTimeout(1500); out('ss11-tab1-academy',(await L.text(p,200)).match(/Fictional R3 Q52 \w+ Studio/)?.[0]); await L.cshot(p,'ss11-tab1');
  await X.browser.close();
  // --- SS-03 opening state, SS-09 offline open, SS-10 bad link while signed in (fresh ctx signed in once, reload)
  const Y=await newCtx([390,844]); const q=Y.page; await q.goto(L.BASE,{waitUntil:'networkidle'}); await q.getByLabel('Email address',{exact:true}).fill(eml); await q.getByLabel('Password',{exact:true}).fill(A.pw.pw); await q.getByRole('button',{name:'Sign in',exact:true}).click(); await L.waitToday(q,60000);
  await q.route('**/auth/v1/user**',async r=>{ await new Promise(s=>setTimeout(s,3500)); r.continue(); });
  const frames=[]; const t0=Date.now(); const reload=q.reload({waitUntil:'commit'}); for(let i=0;i<40;i++){ await q.waitForTimeout(150); const t=await q.locator('body').innerText().catch(()=>''); frames.push(t.slice(0,160).replace(/\n+/g,' | ')); if(/Today/.test(t)&&/Fictional R3/.test(t)) break; } await reload.catch(()=>{});
  const open=frames.filter(f=>/Opening your workspace/.test(f)); const leak=frames.filter(f=>/Fictional R3 Q52 Pw Studio|Good (morning|evening|afternoon)/.test(f)&&!/Opening/.test(f)); out('ss03-opening-frames',open.length+' firstOpening='+(open[0]||'').slice(0,100)+' | workspaceBeforeCheck='+leak.length); await q.waitForTimeout(500);
  await q.unroute('**/auth/v1/user**');
  await q.goto(L.BASE+'/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired',{waitUntil:'networkidle'}); await q.waitForTimeout(3000); const tl=await L.text(q,600); out('ss10-badlink',sw(tl.slice(0,380))); await L.cshot(q,'ss10-badlink');
  // offline: block supabase
  await q.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(q,60000).catch(()=>{});
  await q.route(/supabase\.co/,r=>r.abort('internetdisconnected')); await q.reload({waitUntil:'networkidle'}); await q.waitForTimeout(6000); const to=await L.text(q,500); out('ss09-offline-open',sw(to.slice(0,300))); await L.cshot(q,'ss09-offline'); 
  const hasRetry=await q.getByRole('button',{name:/Retry/}).count(); const hasSO=await q.getByRole('button',{name:/Sign out/}).count(); out('ss09-buttons','retry='+hasRetry+' signout='+hasSO+' setupShown='+/Your academy, your way/.test(to));
  await q.unroute(/supabase\.co/); if(hasRetry) await q.getByRole('button',{name:/Retry/}).first().click(); await q.waitForTimeout(5000); out('ss09-after-retry',sw((await L.text(q,200)))); await L.cshot(q,'ss09-recovered');
  // --- session end while open: sign out everywhere from another ctx, then act in q
  const Z=await newCtx([390,844]); await Z.page.goto(L.BASE,{waitUntil:'networkidle'}); await Z.page.getByLabel('Email address',{exact:true}).fill(eml); await Z.page.getByLabel('Password',{exact:true}).fill(A.pw.pw); await Z.page.getByRole('button',{name:'Sign in',exact:true}).click(); await L.waitToday(Z.page,60000);
  await L.menu(Z.page,'Settings and account'); await Z.page.getByRole('button',{name:'Settings',exact:true}).first().click(); await Z.page.waitForTimeout(1200); await Z.page.getByRole('button',{name:'Sign out of all devices',exact:true}).first().click(); await Z.page.waitForTimeout(600); await Z.page.getByRole('button',{name:'Sign out everywhere',exact:true}).click(); await Z.page.waitForTimeout(4000); out('so-all-confirmed-ctxZ',sw((await L.text(Z.page,300)).slice(0,160))); await L.cshot(Z.page,'so-all-confirmed');
  await Z.browser.close();
  await q.goto(L.BASE,{waitUntil:'networkidle'}).catch(()=>{}); await q.waitForTimeout(3500); const te=await L.text(q,500); out('ss04-other-device-after-global-signout',sw(te.slice(0,300))+' | privateData='+/Fictional R3 Q52 Pw Studio|Fees collected/.test(te)); await L.cshot(q,'ss04-session-ended');
  await Y.browser.close();
}
