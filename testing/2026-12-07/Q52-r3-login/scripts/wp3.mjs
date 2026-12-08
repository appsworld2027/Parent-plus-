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
  const a=await run('supported',{fake:true}); a.p.on('response',async r=>{ if(/notify-batch|save_push/.test(r.url())) out('resp',r.status()+' '+r.url().split('/').pop()+' '+(await r.text().catch(()=>'')).slice(0,120).replace(/"publicKey":"[^"]*"/,'"publicKey":"<k>"')); });
  const on=a.p.getByRole('button',{name:/Turn on notifications/}); await on.first().click(); await a.p.waitForTimeout(5000); const t=await L.text(a.p,4000); out('after-on-text',sw(t.slice(t.search(/alerts/i)-40,t.search(/alerts/i)+300))); await L.cshot(a.p,'wp-on'); out('reqs',a.reqs.join(';'));
  const errs=[]; await a.X.browser.close();
}
