export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const run=async(label,{perm,fake,unsupported,failSave})=>{
    const X=await newCtx([390,844]); const p=X.page; const h=L.hdrs(p);
    if(perm) await X.ctx.grantPermissions(perm==='granted'?['notifications']:[],{origin:L.BASE});
    await p.addInitScript(({perm,fake,unsupported})=>{
      if(unsupported){ try{ delete window.PushManager; }catch{} try{ Object.defineProperty(navigator,'serviceWorker',{value:undefined,configurable:true}); }catch{} return; }
      if(perm==='denied'){ try{ Object.defineProperty(Notification,'permission',{get:()=>'denied',configurable:true}); Notification.requestPermission=async()=>'denied'; }catch{} }
      if(fake){ Object.defineProperty(Notification,'permission',{get:()=>window.__perm||'default',configurable:true}); Notification.requestPermission=async()=>{ window.__perm='granted'; return 'granted'; };
        const sub={endpoint:'https://fcm.googleapis.com/fcm/send/fictional-endpoint-q52-r3',expirationTime:null,toJSON:()=>({endpoint:'https://fcm.googleapis.com/fcm/send/fictional-endpoint-q52-r3',keys:{p256dh:'BIVTYB1PhSu1Yf9bDbcpNwSndth1j-p8lFuv02li9rWE9Vfamul4YQgWJDXdKXj9HhL3m0cdK_8BiUo2m4DcEbs',auth:'A1DcbLHDRK721oNqfuwGWg'}}),unsubscribe:async()=>{ window.__subbed=false; return true; }};
        const reg={pushManager:{getSubscription:async()=>window.__subbed?sub:null,subscribe:async()=>{ window.__subbed=true; return sub; }}};
        Object.defineProperty(navigator,'serviceWorker',{value:{register:async()=>reg,ready:Promise.resolve(reg),getRegistration:async()=>reg},configurable:true}); } },{perm,fake,unsupported});
    const reqs=[]; p.on('response',async r=>{ if(/save_push_subscription|remove_push_subscription|notify-batch/.test(r.url())) reqs.push('RESP '+r.url().split('/').pop().slice(0,30)+' '+r.status()+' '+((await r.text().catch(()=>''))||'').slice(0,90)); }); p.on('request',r=>{ if(/save_push_subscription|remove_push_subscription/.test(r.url())) reqs.push(r.url().split('/').pop()+' '+(r.postData()||'').slice(0,60)); });
    if(failSave) await p.route(/save_push_subscription/,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
    await p.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('parent')); await p.getByLabel('Password',{exact:true}).fill(A.parent.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByRole('tab',{name:'Parent Explore',exact:true}).waitFor({timeout:60000}); await p.getByRole('tab',{name:'Parent Home',exact:true}).click().catch(()=>{}); await p.waitForTimeout(3500);
    let t=await L.text(p,4000); const i=t.search(/alerts|notifications/i); out(label+'-card',i>=0?sw(t.slice(Math.max(0,i-60),i+260)):'NO CARD; text='+sw(t.slice(0,200))); await L.cshot(p,'wp-'+label);
    return {X,p,h,reqs};
  };
  const txt=async(p)=>sw((await L.text(p,4000)).match(/[^\n]*(Alerts are on|could not|Could not|session|Turn on notifications)[^\n]*/g)?.join(' / ')||'?').slice(0,260);
  { const a=await run('lost',{fake:true}); let n=0; await a.p.route(/save_push_subscription/,async r=>{ n++; if(n===1){ await r.fetch().catch(()=>{}); await r.abort('connectionreset'); } else r.continue(); });
    await a.p.getByRole('button',{name:/Turn on notifications/}).first().click(); await a.p.waitForTimeout(6000); out('wp-lost-response',await txt(a.p)); await L.cshot(a.p,'wp-lost');
    const b=a.p.getByRole('button',{name:/Turn on notifications/}); if(await b.count()){ await b.first().click(); await a.p.waitForTimeout(6000); } out('wp-retry-after-lost',await txt(a.p)+' calls='+n); await L.cshot(a.p,'wp-lost-retry');
    const off=a.p.getByRole('button',{name:/Turn off notifications/}); if(await off.count()){ await off.first().click(); await a.p.waitForTimeout(4000); out('wp-cleanup-off',await txt(a.p)); } await a.X.browser.close(); }
  { const a=await run('ended',{fake:true}); await a.p.route(/save_push_subscription/,r=>r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'})); await a.p.getByRole('button',{name:/Turn on notifications/}).first().click(); await a.p.waitForTimeout(5000); out('wp-session-ended',await txt(a.p)); await L.cshot(a.p,'wp-ended'); await a.X.browser.close(); }
}
