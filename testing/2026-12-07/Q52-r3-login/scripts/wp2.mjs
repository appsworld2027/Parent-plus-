export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const run=async(label,{perm,fake,unsupported,failSave})=>{
    const X=await newCtx([390,844]); const p=X.page; const h=L.hdrs(p);
    if(perm) await X.ctx.grantPermissions(perm==='granted'?['notifications']:[],{origin:L.BASE});
    await p.addInitScript(({perm,fake,unsupported})=>{
      if(unsupported){ try{ delete window.PushManager; }catch{} try{ Object.defineProperty(navigator,'serviceWorker',{value:undefined,configurable:true}); }catch{} return; }
      if(perm==='denied'){ try{ Object.defineProperty(Notification,'permission',{get:()=>'denied',configurable:true}); Notification.requestPermission=async()=>'denied'; }catch{} }
      if(fake){ Object.defineProperty(Notification,'permission',{get:()=>window.__perm||'default',configurable:true}); Notification.requestPermission=async()=>{ window.__perm='granted'; return 'granted'; };
        const sub={endpoint:'https://push.example.test/fictional-endpoint-q52',expirationTime:null,toJSON:()=>({endpoint:'https://push.example.test/fictional-endpoint-q52',keys:{p256dh:'B'+'Q'.repeat(86),auth:'Q'.repeat(22)}}),unsubscribe:async()=>{ window.__subbed=false; return true; }};
        const reg={pushManager:{getSubscription:async()=>window.__subbed?sub:null,subscribe:async()=>{ window.__subbed=true; return sub; }}};
        Object.defineProperty(navigator,'serviceWorker',{value:{register:async()=>reg,ready:Promise.resolve(reg),getRegistration:async()=>reg},configurable:true}); } },{perm,fake,unsupported});
    const reqs=[]; p.on('response',async r=>{ if(/save_push_subscription|remove_push_subscription/.test(r.url())) reqs.push('RESP '+r.status()+' '+(await r.text().catch(()=>'')).slice(0,90)); }); p.on('request',r=>{ if(/save_push_subscription|remove_push_subscription/.test(r.url())) reqs.push(r.url().split('/').pop()+' '+(r.postData()||'').slice(0,60)); });
    if(failSave) await p.route(/save_push_subscription/,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
    await p.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('parent')); await p.getByLabel('Password',{exact:true}).fill(A.parent.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByRole('tab',{name:'Parent Explore',exact:true}).waitFor({timeout:60000}); await p.getByRole('tab',{name:'Parent Home',exact:true}).click().catch(()=>{}); await p.waitForTimeout(3500);
    let t=await L.text(p,4000); const i=t.search(/alerts|notifications/i); out(label+'-card',i>=0?sw(t.slice(Math.max(0,i-60),i+260)):'NO CARD; text='+sw(t.slice(0,200))); await L.cshot(p,'wp-'+label);
    return {X,p,h,reqs};
  };
  const a=await run('supported',{fake:true}); const on=a.p.getByRole('button',{name:/Turn on notifications/}); out('btn-on-count',await on.count());
  if(await on.count()){ await on.first().dblclick(); await a.p.waitForTimeout(3500); out('after-on',sw((await L.text(a.p,4000)).match(/[^\n]*(Alerts are on|could not|Could not)[^\n]*/)?.[0]||'no on-state')+' reqs='+a.reqs.join(';')); await L.cshot(a.p,'wp-on');
    await a.p.reload({waitUntil:'networkidle'}).catch(()=>{}); await a.p.waitForTimeout(4000); out('after-reload',sw((await L.text(a.p,4000)).match(/[^\n]*(Alerts are on|Turn on notifications)[^\n]*/)?.[0]||'?'));
    const off=a.p.getByRole('button',{name:/Turn off notifications/}); out('btn-off',await off.count()); if(await off.count()){ await off.first().click(); await a.p.waitForTimeout(3000); out('after-off',sw((await L.text(a.p,4000)).match(/[^\n]*(Turn on notifications|Get alerts)[^\n]*/)?.[0]||'?')+' reqs='+a.reqs.join(';')); await L.cshot(a.p,'wp-off'); } }
  await a.X.browser.close();
  const d=await run('denied',{perm:'denied',fake:false}); const on2=d.p.getByRole('button',{name:/Turn on notifications/}); if(await on2.count()){ await on2.first().click(); await d.p.waitForTimeout(2500); out('denied-after-click',sw((await L.text(d.p,4000)).match(/[^\n]*blocked[^\n]*/)?.[0]||'?')+' reqs='+d.reqs.length); await L.cshot(d.p,'wp-denied-click'); } await d.X.browser.close();
  const u=await run('unsupported',{unsupported:true}); await u.X.browser.close();
  const f=await run('failsave',{fake:true,failSave:true}); const on3=f.p.getByRole('button',{name:/Turn on notifications/}); if(await on3.count()){ await on3.first().click(); await f.p.waitForTimeout(3000); const t=await L.text(f.p,4000); out('failsave-after',sw((t.match(/[^\n]*(could not|Could not|try again)[^\n]*/)||['?'])[0])+' | leakedBoom='+/boom/.test(t)); await L.cshot(f.p,'wp-failsave'); } await f.X.browser.close();
}
