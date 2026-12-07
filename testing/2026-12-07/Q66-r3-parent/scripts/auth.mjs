// QA-DEF-2802 (429 on sign-in / sign-up shows the rate-limit copy) and QA-DEF-3804 (recovery always neutral, incl. 429; support line).
// role=none. 429s are forced at the network layer (Playwright route) because the hosted limit cannot be reached on purpose.
const RATE='Too many attempts. Please wait a little before trying again.', M12='If an account exists, a recovery email will arrive.', SUP='If the email does not arrive, contact Parent Plus support.';
export default async function({page,L,log,q}){
  const path=q.get('path')||'/'; const tag=path==='/'?'coach':'parent';
  const f429=(body)=>r=>r.fulfill({status:429,contentType:'application/json',body});
  // 2802 sign-in, 429 without a code
  await page.goto(L.BASE+path,{waitUntil:'networkidle'});
  await page.route('**/auth/v1/token?grant_type=password', f429('{"message":"Request rate limit reached"}'));
  await page.getByLabel('Email address',{exact:true}).fill(`qa-q51-${L.RUN}-ratelimit@example.test`);
  await page.getByLabel('Password',{exact:true}).fill('not-a-real-password-q51');
  await page.getByRole('button',{name:'Sign in',exact:true}).click(); await page.waitForTimeout(3500);
  let t=await L.text(page,3000); log(`2802 ${tag} sign-in 429 (no code): rate=${t.includes(RATE)} wrongPw=${/Check your email and password/.test(t)} M11=${/could not finish/.test(t)}`); await L.shot(page,'QA-DEF-2802',`01-${tag}-signin-429`);
  await page.unroute('**/auth/v1/token?grant_type=password');
  // 2802 sign-up, 429 with code
  await page.goto(L.BASE+path,{waitUntil:'networkidle'});
  await page.route('**/auth/v1/signup**', f429('{"code":"over_request_rate_limit","message":"Request rate limit reached"}'));
  await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Email address',{exact:true}).fill(`qa-q51-${L.RUN}-ratelimit-signup@example.test`);
  const pw='Q51 fictional ' + Math.random().toString(36).slice(2) + ' words here';
  await page.getByLabel('Password',{exact:true}).fill(pw); const c=page.getByLabel('Confirm password',{exact:true}); if(await c.count()) await c.fill(pw);
  await page.getByRole('button',{name:'Create account',exact:true}).click(); await page.waitForTimeout(3500);
  t=await L.text(page,3000); log(`2802 ${tag} sign-up 429: rate=${t.includes(RATE)} M11=${/could not finish/.test(t)} M7=${/If this email can be registered/.test(t)}`); await L.shot(page,'QA-DEF-2802',`02-${tag}-signup-429`);
  await page.unroute('**/auth/v1/signup**');
  // 3804 recovery: real call for an unknown email, then forced 429, then forced 500
  for(const [k,route] of [['real-unknown',null],['429',f429('{"code":"over_email_send_rate_limit","message":"email rate limit exceeded"}')],['429-nocode',f429('{}')],['500',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"Error sending recovery email"}'})]]){
    await page.goto(L.BASE+path,{waitUntil:'networkidle'});
    if(route) await page.route('**/auth/v1/recover**', route);
    await page.getByRole('button',{name:'Forgot password?',exact:true}).click(); await page.waitForTimeout(800);
    await page.getByLabel('Email address',{exact:true}).fill(k==='real-unknown'?`qa-q51-${L.RUN}-nobody@example.test`:L.emailFor(tag==='coach'?'coach':'parent'));
    await page.getByRole('button',{name:'Send recovery email',exact:true}).click(); await page.waitForTimeout(4000);
    t=await L.text(page,3000); log(`3804 ${tag} recovery ${k}: M12=${t.includes(M12)} support=${t.includes(SUP)} rate=${t.includes(RATE)} M11=${/could not finish/.test(t)}`); await L.shot(page,'QA-DEF-3804',`${tag}-recovery-${k}`);
    if(route) await page.unroute('**/auth/v1/recover**');
  }
}
