export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const login=async(r)=>{ await page.goto(L.BASE,{waitUntil:'networkidle'}); await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(r)); await page.getByLabel('Password',{exact:true}).fill(A[r].pw); await page.getByRole('button',{name:'Sign in',exact:true}).click(); await L.waitToday(page,60000); };
  await login('coach2'); const reqs=[]; page.on('request',r=>{ if(/rest\/v1|rpc/.test(r.url())) reqs.push(r.url().slice(-60)); });
  await L.menu(page,'Settings and account'); await L.cshot(page,'so-landing'); out('so-landing-btns',(await L.btns(page)).join(' / '));
  await page.getByRole('button',{name:'Sign out',exact:true}).first().click(); await page.waitForTimeout(3500); let t=await L.text(page,500); out('so-after',sw(t.slice(0,260))); await L.cshot(page,'so-after');
  const ss=await page.evaluate(()=>({s:Object.keys(sessionStorage).map(k=>k+':'+(sessionStorage.getItem(k)||'').length),l:Object.keys(localStorage).map(k=>k+':'+(localStorage.getItem(k)||'').length)})); out('so-storage',JSON.stringify(ss).slice(0,500));
  const tokenLeft=await page.evaluate(()=>[...Object.keys(sessionStorage),...Object.keys(localStorage)].some(k=>/auth-token$|auth-token-context/.test(k)&&/access_token/.test(sessionStorage.getItem(k)||localStorage.getItem(k)||'')));
  out('so-token-left',tokenLeft);
  await page.goBack().catch(()=>{}); await page.waitForTimeout(2000); t=await L.text(page,400); out('so-back',sw(t.slice(0,200))+' private='+/Rival Studio|Fees collected/.test(t));
  await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(2000); t=await L.text(page,400); out('so-reload',sw(t.slice(0,200))+' private='+/Rival Studio|Fees collected/.test(t)); await L.cshot(page,'so-reload');
  // direct private REST after sign-out: anon call must be refused
  const r=await page.evaluate(async()=>{ const ks=''; return 'n/a'; });
  // SO-07: other coach on same device
  await login('pw'); t=await L.text(page,500); out('so07-B-sees',/Rival Studio/.test(t)?'A DATA LEAK':'only own academy ('+(t.match(/Fictional R3 Q52 \w+ Studio/)||[''])[0]+')'); await L.cshot(page,'so07-B');
  const leftover=await page.evaluate(()=>JSON.stringify([...Object.keys(sessionStorage),...Object.keys(localStorage)]).slice(0,400)); out('so07-keys',leftover);
  // offline sign-out (SO-06)
  await L.menu(page,'Settings and account'); await page.route(/auth\/v1\/logout/,r=>r.abort('internetdisconnected')); await page.getByRole('button',{name:'Sign out',exact:true}).first().click(); await page.waitForTimeout(3500); t=await L.text(page,500); out('so06-offline-signout',sw(t.slice(0,300))); await L.cshot(page,'so06-offline');
}
