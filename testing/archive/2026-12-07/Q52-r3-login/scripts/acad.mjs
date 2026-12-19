export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const login=async(p,r)=>{ await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor(r)); await p.getByLabel('Password',{exact:true}).fill(A[r].pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByLabel('Academy name',{exact:true}).waitFor({timeout:60000}); };
  const sub=async(p,name,owner='Q52 Owner Test',wait=3000)=>{ await p.getByLabel('Your name',{exact:true}).fill(owner); await p.getByLabel('Academy name',{exact:true}).fill(name); await p.getByRole('button',{name:'Create my workspace',exact:true}).click(); await p.waitForTimeout(wait); return sw((await L.text(p,700)).slice(0,330)); };
  // acad1: spaces only, 101 chars (truncation), 100 chars accepted
  let X=await newCtx([390,844]); let p=X.page; await login(p,'acad1');
  out('ai-onb-screen',sw((await L.text(p,500)))); await L.cshot(p,'ai-onb');
  out('ai-spaces-only',await sub(p,'     ')); await L.cshot(p,'ai-spaces');
  await p.getByLabel('Academy name',{exact:true}).fill('A'.repeat(101)); out('ai-101-field-len',(await p.getByLabel('Academy name',{exact:true}).inputValue()).length); out('ai-counter',(await L.text(p,900)).match(/Academy name: [^\n]*/)?.[0]);
  out('ai-empty-owner',await sub(p,'Fictional Studio','   ')); 
  const reqs=[]; p.on('request',r=>{ if(/create_academy/.test(r.url())) reqs.push(1); });
  out('ai-100-dbl',await sub(p,'B'.repeat(100),'Q52 Owner Test',6000)+' createReqs='+reqs.length); await L.cshot(p,'ai-100-created'); await X.browser.close();
  // acad2: 1 char; second device sees same
  X=await newCtx([390,844]); p=X.page; await login(p,'acad2'); out('ai-1char',await sub(p,'Z',  'Q52 Owner Test',6000)); await L.cshot(p,'ai-1char'); 
  const Y=await newCtx([390,844]); await Y.page.goto(L.BASE,{waitUntil:'networkidle'}); await Y.page.getByLabel('Email address',{exact:true}).fill(L.emailFor('acad2')); await Y.page.getByLabel('Password',{exact:true}).fill(A.acad2.pw); await Y.page.getByRole('button',{name:'Sign in',exact:true}).click(); await L.waitToday(Y.page,60000); out('ai-second-device',(await L.text(Y.page,200)).match(/Z\b[^\n]*/)?.[0]+' | '+sw((await L.text(Y.page,160)))); await L.cshot(Y.page,'ai-second-device'); await Y.browser.close();
  // reload keeps value
  await p.reload({waitUntil:'networkidle'}); await L.waitToday(p,60000); out('ai-reload-name',sw((await L.text(p,120)))); await X.browser.close();
  // acad3: failed save (M15), then lost response, retry once; non-English + spaces
  X=await newCtx([390,844]); p=X.page; await login(p,'acad3'); const rt=/rpc\/create_academy/;
  await p.route(rt,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom db"}'})); out('ai-failsave',await sub(p,'  नमस्ते स्टूडियो Q52  ')+' | nameKept='+await p.getByLabel('Academy name',{exact:true}).inputValue()+' signOut='+await p.getByRole('button',{name:'Sign out',exact:true}).count()); await L.cshot(p,'ai-failsave'); await p.unroute(rt);
  await p.route(rt,async r=>{ await r.fetch().catch(()=>{}); await r.abort('connectionreset'); }); out('ai-lost-response',await sub(p,'  नमस्ते स्टूडियो Q52  ')); await L.cshot(p,'ai-lost'); await p.unroute(rt);
  out('ai-retry-after-lost',await sub(p,'  नमस्ते स्टूडियो Q52  ',  'Q52 Owner Test',6000)); await L.cshot(p,'ai-retry'); await X.browser.close();
  // acad4: two tabs create at once; session end while open
  X=await newCtx([390,844]); p=X.page; await login(p,'acad4'); const p2=await X.ctx.newPage(); await p2.goto(L.BASE,{waitUntil:'networkidle'}); await p2.waitForTimeout(3000);
  const f=async(q,n)=>{ await q.getByLabel('Your name',{exact:true}).fill('Q52 Owner Test'); await q.getByLabel('Academy name',{exact:true}).fill(n); }; await f(p,'Tab one studio'); await f(p2,'Tab two studio'); await Promise.all([p.getByRole('button',{name:'Create my workspace',exact:true}).click(),p2.getByRole('button',{name:'Create my workspace',exact:true}).click()]); await p.waitForTimeout(7000); out('ai-two-tabs',sw((await L.text(p,100)))+' || '+sw((await L.text(p2,100)))); await L.cshot(p,'ai-two-tabs-1'); await X.browser.close();
}
