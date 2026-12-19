import fs from 'node:fs'; import {createRequire} from 'node:module';
export default async function({page,L,log,newCtx}){
  const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct(); const axeSrc=fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8');
  const axe=async(p,k)=>{ await p.evaluate(axeSrc); const r=await p.evaluate(async()=>{ const r=await axe.run(document,{resultTypes:['violations']}); return r.violations.map(v=>v.id+'('+v.impact+','+v.nodes.length+')'); }); out('axe-'+k,r.join(' ')||'none'); };
  // widths on sign-in / sign-up / recovery
  for(const [w,h] of [[320,640],[390,844],[768,1024],[1440,900]]){
    const X=await newCtx([w,h]); const p=X.page; await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.waitForTimeout(500);
    const sc=async(label)=>{ const o=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth})); out(`w${w}-${label}`,`scrollWidth=${o.sw} clientWidth=${o.cw} hscroll=${o.sw>o.cw+1}`); await L.cshot(p,`w${w}-${label}`); };
    await sc('signin'); await p.getByRole('button',{name:'Create an account',exact:true}).click(); await p.waitForTimeout(500); await sc('signup'); await p.getByRole('button',{name:'Back to sign in',exact:true}).click(); await p.getByRole('button',{name:'Forgot password?',exact:true}).click(); await p.waitForTimeout(500); await sc('recovery');
    if(w===390){ await p.getByRole('button',{name:'Back to sign in',exact:true}).click(); await axe(p,'signin'); await p.getByRole('button',{name:'Create an account',exact:true}).click(); await axe(p,'signup'); }
    await X.browser.close(); }
  // 200% zoom (195x422) sign-in
  { const X=await newCtx([195,422]); const p=X.page; await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.waitForTimeout(500); const o=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth})); out('zoom200-signin',JSON.stringify(o)); await L.cshot(p,'zoom200-signin'); await X.browser.close(); }
  // keyboard order sign-in
  { const X=await newCtx([390,844]); const p=X.page; await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.waitForTimeout(500); const seq=[]; for(let i=0;i<9;i++){ await p.keyboard.press('Tab'); seq.push(await p.evaluate(()=>{ const e=document.activeElement; const cs=getComputedStyle(e); return (e.getAttribute('aria-label')||e.innerText||e.tagName).trim().slice(0,22)+(cs.outlineStyle!=='none'||cs.boxShadow!=='none'?'[ring]':'[noring]'); })); } out('tab-order-signin',seq.join(' > ')); await L.cshot(p,'tab-signin');
    // enter key submits
    await p.getByLabel('Email address',{exact:true}).fill('qa-r3-q52-nobody@example.test'); await p.getByLabel('Password',{exact:true}).fill('enter key password test'); await p.keyboard.press('Enter'); await p.waitForTimeout(3500); out('enter-submits',/Check your email and password/.test(await L.text(p))); await X.browser.close(); }
  // performance: sign-in screen timing + Fast 3G
  const up=fs.readFileSync('/proc/loadavg','utf8').split(' ')[0]; out('loadavg',up);
  for(const net of ['none','fast3g']){ const X=await newCtx([390,844]); const p=X.page; const c=await X.ctx.newCDPSession(p); if(net==='fast3g') await c.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8}); const t0=Date.now(); await p.goto(L.BASE,{waitUntil:'commit'}); await p.getByRole('button',{name:'Sign in',exact:true}).waitFor({timeout:60000}); const ms=Date.now()-t0; const nav=await p.evaluate(()=>{ const n=performance.getEntriesByType('navigation')[0]; return Math.round(n.domContentLoadedEventEnd)+'/'+Math.round(n.loadEventEnd||0); }); out('perf-signin-'+net,`first usable sign-in ${ms} ms; DCL/load ${nav} ms; load avg ${up}`); await X.browser.close(); }
  // visitor request refusals (anon) via RPC: unknown token
  { const X=await newCtx([390,844]); const p=X.page; const h=L.hdrs(p); await p.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('parent')); await p.getByLabel('Password',{exact:true}).fill(A.parent.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(8000);
    for(const tok of ['unknown-token','0'.repeat(32),'']) out('visitor-anon-unknown-token:'+tok.slice(0,8),await L.rpc(p,h,'submit_visitor_request',{p_token:tok,child_in:'Test Child',phone_in:'9000052001',note_in:''},{anon:true}));
    out('visitor-list-anon',await L.rpc(p,h,'',null,{anon:true,method:'GET',path:'rest/v1/visitor_requests?select=*'})); await X.browser.close(); }
}
