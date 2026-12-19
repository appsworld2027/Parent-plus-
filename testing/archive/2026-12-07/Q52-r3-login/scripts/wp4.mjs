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
  const a=await run('supported',{fake:true}); const on=a.p.getByRole('button',{name:/Turn on notifications/}); out('btn-on-count',await on.count());
  const t0=Date.now(); await on.first().click(); let st='?'; for(let i=0;i<30;i++){ await a.p.waitForTimeout(1000); const t=await L.text(a.p,4000); if(/Alerts are on/.test(t)){ st='ON after '+(Date.now()-t0)+'ms'; break; } if(/could not|try again|Try again/i.test(t)&&i>2){ st='ERR '+sw(t.match(/[^\n]*(could not|try again)[^\n]*/i)[0]); break; } }
  out('click-once-result',st); out('reqs',a.reqs.join(' ## ')); await L.cshot(a.p,'wp4-after-on');
  const off=a.p.getByRole('button',{name:/Turn off notifications/}); out('btn-off',await off.count());
  if(await off.count()){ await a.p.reload({waitUntil:'networkidle'}).catch(()=>{}); await a.p.waitForTimeout(4500); out('after-reload',sw((await L.text(a.p,4000)).match(/[^\n]*(Alerts are on|Turn on notifications)[^\n]*/)?.[0]||'?')); await L.cshot(a.p,'wp4-reload');
    await a.p.evaluate(()=>{}); const o2=a.p.getByRole('button',{name:/Turn off notifications/}); if(await o2.count()){ await o2.first().click(); await a.p.waitForTimeout(4000); out('after-off',sw((await L.text(a.p,4000)).match(/[^\n]*(Turn on notifications|Get alerts)[^\n]*/)?.[0]||'?')); out('reqs2',a.reqs.join(' ## ')); await L.cshot(a.p,'wp4-off'); } }
  await a.X.browser.close();
}
