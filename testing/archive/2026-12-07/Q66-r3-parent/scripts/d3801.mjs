// QA-DEF-3801: the session ends on the server. Simulated at the network layer: data API answers 401 and /auth/v1/user answers 401
// (what the server says for a revoked session). Expected: sign-in screen with M18, no endless retry.
const M18='Your session ended. Please sign in again.';
export default async function({page,L,log,q}){
  const role=q.get('as')||'coach'; let n401=0;
  await page.route('**/rest/v1/**', r=>{ n401++; return r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'}); });
  await page.route('**/auth/v1/user**', r=>r.fulfill({status:401,contentType:'application/json',body:'{"code":"session_not_found","message":"Session from session_id claim in JWT does not exist"}'}));
  await page.route('**/auth/v1/logout**', r=>r.fulfill({status:204,body:''}));
  if(role==='coach'){ await page.getByRole('tab',{name:'Students',exact:true}).click(); }
  else { await page.getByRole('tab',{name:'Parent Home',exact:true}).click().catch(()=>{}); }
  await page.waitForTimeout(8000);
  const t=await L.text(page,3000); const signIn=await page.getByRole('button',{name:'Sign in',exact:true}).count();
  log(`3801 ${role}: M18=${t.includes(M18)} signInButton=${signIn} 401s=${n401} retryVisible=${await page.getByRole('button',{name:/Retry|Try again/}).count()}`);
  await L.shot(page,'QA-DEF-3801',`01-${role}-session-ended`);
  const before=n401; await page.waitForTimeout(10000); log(`3801 ${role}: data requests in the next 10 s = ${n401-before}`);
}
