export default async function({page,L,log,newCtx}){
  const out=(k,v)=>log(`${k}: ${v}`); const sw=(s)=>s.replace(/\n+/g,' | ');
  const fresh=async()=>{ await page.goto(L.BASE,{waitUntil:'networkidle'}); await page.waitForTimeout(600); };
  const a=L.acct().coach; const eml=L.emailFor('coach');
  const fill=async(e,p)=>{ await page.getByLabel('Email address',{exact:true}).fill(e); await page.getByLabel('Password',{exact:true}).fill(p); };
  const signin=async()=>{ await page.getByRole('button',{name:'Sign in',exact:true}).click(); await page.waitForTimeout(3500); };
  const dialogs=[]; page.on('dialog',d=>{dialogs.push(d.message()); d.dismiss();});
  const reqs=[]; page.on('request',r=>{ if(/auth\/v1/.test(r.url())) reqs.push(r.method()+' '+r.url().replace(/^https:\/\/[^/]+/,'')); });
  const cons=[]; page.on('console',m=>cons.push(m.text().slice(0,200)));
  // SI empty password
  await fresh(); await fill(eml,''); await signin(); let t=await L.text(page); out('si-empty-pw',sw(t.slice(0,300))); await L.cshot(page,'si-empty-pw'); const nReqEmpty=reqs.length; out('reqs-after-empty',nReqEmpty);
  // empty email
  await fresh(); await fill('','x'); await signin(); t=await L.text(page); out('si-empty-email',sw(t.slice(0,300))); await L.cshot(page,'si-empty-email');
  // malformed email
  await fresh(); await fill('not-an-email','Some fictional pass 123'); await signin(); t=await L.text(page); out('si-bad-email',sw(t.slice(0,300))); await L.cshot(page,'si-bad-email');
  // wrong password (known) vs unknown email: identical message
  await fresh(); await fill(eml,'wrong password but long enough'); let t0=Date.now(); await signin(); let tw=await L.text(page); out('si-wrongpw',sw(tw.slice(0,400))+' ms='+(Date.now()-t0)); await L.cshot(page,'si-wrongpw');
  await fresh(); await fill('qa-r3-q52-nobody@example.test','wrong password but long enough'); t0=Date.now(); await signin(); let tu=await L.text(page); out('si-unknown',sw(tu.slice(0,400))+' ms='+(Date.now()-t0)); await L.cshot(page,'si-unknown');
  const pick=s=>(s.match(/Check your email and password[^\n]*/)||[''])[0]; out('si-identical',pick(tw)===pick(tu)&&pick(tw)!==''); 
  out('pw-field-after-fail', await page.getByLabel('Password',{exact:true}).inputValue().then(v=>v.length)); 
  // M10 forced 429 (no code) / M11 offline / 500
  const rt='**/auth/v1/token?grant_type=password';
  await fresh(); await page.route(rt,r=>r.fulfill({status:429,contentType:'application/json',body:'{"code":"over_request_rate_limit","message":"Request rate limit reached"}'})); await fill(eml,'wrong password but long enough'); await signin(); t=await L.text(page); out('si-429',sw(t.slice(0,300))); await L.cshot(page,'si-429'); await page.unroute(rt);
  await fresh(); await page.route(rt,r=>r.abort('internetdisconnected')); await fill(eml,'wrong password but long enough'); await signin(); t=await L.text(page); out('si-offline',sw(t.slice(0,300))+' | emailKept='+await page.getByLabel('Email address',{exact:true}).inputValue()); await L.cshot(page,'si-offline'); await page.unroute(rt);
  await fresh(); await page.route(rt,r=>r.fulfill({status:500,contentType:'application/json',body:'{"msg":"internal boom stack trace at x.js:1"}'})); await fill(eml,'wrong password but long enough'); await signin(); t=await L.text(page); out('si-500',sw(t.slice(0,300))+' rawLeak='+/boom|stack|x\.js/.test(t)); await L.cshot(page,'si-500'); await page.unroute(rt);
  await fresh(); await page.route(rt,async r=>{ await new Promise(s=>setTimeout(s,17000)); r.abort('timedout'); }); await fill(eml,'wrong password but long enough'); t0=Date.now(); await page.getByRole('button',{name:'Sign in',exact:true}).click(); await page.waitForTimeout(1500); out('si-slow-progress',sw((await L.text(page)).slice(0,200))); await L.cshot(page,'si-slow'); await page.waitForTimeout(17000); t=await L.text(page); out('si-slow-after',sw(t.slice(0,300))+' ms='+(Date.now()-t0)); await page.unroute(rt);
  // sign-up client validation
  await fresh(); await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(500);
  const sub=async(e,p,c)=>{ await page.getByLabel('Email address',{exact:true}).fill(e); await page.getByLabel('Password',{exact:true}).fill(p); await page.getByLabel('Confirm password',{exact:true}).fill(c); await page.getByRole('button',{name:'Create account',exact:true}).click(); await page.waitForTimeout(900); return sw((await L.text(page)).slice(0,450)); };
  const before=reqs.length;
  out('su-14chars',await sub('qa-r3-q52-nobody2@example.test','abcdefghijklmn','abcdefghijklmn')); await L.cshot(page,'su-14');
  out('su-mismatch',await sub('qa-r3-q52-nobody2@example.test','abcdefghijklmno','abcdefghijklmnp')); await L.cshot(page,'su-mismatch');
  out('su-bad-email',await sub('nobody-at-example','abcdefghijklmno','abcdefghijklmno')); await L.cshot(page,'su-bademail');
  const big='A'.repeat(300)+' b'; await page.getByLabel('Password',{exact:true}).fill(big); out('su-paste-300-kept',(await page.getByLabel('Password',{exact:true}).inputValue()).length);
  out('su-overlong',await sub('qa-r3-q52-nobody2@example.test','x'.repeat(1100),'x'.repeat(1100))); await L.cshot(page,'su-overlong');
  out('su-reqs-sent-for-invalid',reqs.length-before);
  // show password toggle
  await page.getByLabel('Password',{exact:true}).fill('visible test pass 15'); await page.getByRole('button',{name:/Show password/}).first().click(); out('su-show-type',await page.getByLabel('Password',{exact:true}).getAttribute('type')); 
  // XSS probes in email (sign-in and recovery)
  const probes=['<script>alert(1)</script>',"' OR 1=1 --",'"><img src=x onerror=alert(2)>','x'.repeat(5000)];
  await fresh(); for(const p of probes){ await page.getByLabel('Email address',{exact:true}).fill(p); await page.getByLabel('Password',{exact:true}).fill('probe password long enough'); await signin(); const tt=await L.text(page); out('probe-email',p.slice(0,20)+' -> '+sw(tt.slice(0,140))); }
  out('probe-dialogs',dialogs.length); await L.cshot(page,'probe-email');
  // recovery screen
  await fresh(); await page.getByRole('button',{name:'Forgot password?',exact:true}).click(); await page.waitForTimeout(700); out('rc-screen',sw((await L.text(page)).slice(0,400))); await L.cshot(page,'rc-screen');
  const rec=async(e)=>{ await page.getByLabel('Email address',{exact:true}).fill(e); const t1=Date.now(); await page.getByRole('button',{name:'Send recovery email',exact:true}).click(); await page.waitForTimeout(3500); const s=await L.text(page); return {s:sw(s.slice(0,420)),ms:Date.now()-t1}; };
  let r1=await rec(eml); out('rc-known',r1.s); await L.cshot(page,'rc-known');
  await fresh(); await page.getByRole('button',{name:'Forgot password?',exact:true}).click(); await page.waitForTimeout(500); let r2=await rec('qa-r3-q52-nobody@example.test'); out('rc-unknown',r2.s); await L.cshot(page,'rc-unknown'); out('rc-same',r1.s===r2.s);
  await fresh(); await page.getByRole('button',{name:'Forgot password?',exact:true}).click(); await page.waitForTimeout(500); let r3=await rec('"><script>alert(3)</script>@example.test'); out('rc-probe',r3.s); 
  out('rc-malformed',(await (async()=>{await fresh(); await page.getByRole('button',{name:'Forgot password?',exact:true}).click(); await page.waitForTimeout(500); return (await rec('notanemail')).s;})()));
  out('dialogs-total',dialogs.length); out('console-pw-leak',cons.some(c=>/wrong password|probe password|visible test pass/.test(c))); out('console-lines',cons.length+' '+cons.slice(0,3).join(' || '));
  out('urls-with-secret',reqs.filter(r=>/password=|access_token|refresh_token/.test(r)).length);
}
