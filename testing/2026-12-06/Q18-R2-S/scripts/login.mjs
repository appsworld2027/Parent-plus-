import {browser,page,B,SS,body,xssState} from './lib.mjs'; import {rec,dump,shot} from './common.mjs';
const b=await browser(); const p=await page(b);
const P=['<script>window.__q45=1</script>@example.test',`x'); DROP TABLE students;--@example.test`,'<img src=x onerror="window.__q45=2">','=1+1'];
const msg=async()=>{ const t=await body(p); return t.split('\n').filter(l=>/valid|incorrect|wrong|email|password|could not|check|enter|match|characters|sent|If an account/i.test(l)).slice(0,6); };
await p.goto(B,{waitUntil:'networkidle'});
for(const [i,v] of P.entries()){ await p.locator('input').first().fill(v); await p.locator('input[type=password]').first().fill('Not-the-password-1234'); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(2500); await rec(p,'signin-email-'+i,{m:await msg()}); }
await shot(p,'login-signin-verification-X-018--refused');
for(const [i,v] of P.entries()){ await p.locator('input').first().fill('qa-q40-1525-nobody@example.test'); await p.locator('input[type=password]').first().fill(v); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(2500); await rec(p,'signin-pw-'+i,{m:await msg()}); }
await shot(p,'login-signin-verification-X-021--refused');
// sign-up probes (not submitted with a valid account)
await p.goto(B,{waitUntil:'networkidle'}); await p.getByText('Sign up as a Coach',{exact:true}).click(); await p.waitForTimeout(800);
const pw=p.locator('input[type=password]');
for(const [i,v] of P.entries()){ await p.locator('input').first().fill(v); await pw.nth(0).fill('Tulip-lantern-orbit-q45'); if(await pw.count()>1) await pw.nth(1).fill('Tulip-lantern-orbit-q45'); await p.getByRole('button',{name:'Create account'}).click(); await p.waitForTimeout(2500); await rec(p,'signup-email-'+i,{m:await msg(),url:p.url()}); 
 if(await p.getByText('☰').count()){ console.log('ACCOUNT CREATED with',v); break; } }
await shot(p,'login-signup-password-rules-X-018--refused');
const P2=['<script>window.__q45=1</script>xx',`Robert'); DROP TABLE students;--`,'<img src=x onerror="window.__q45=2">','=1+1'];
for(const [i,v] of P2.entries()){ await p.locator('input').first().fill(`qa-q40-1525-pwprobe${i}@example.test`); await pw.nth(0).fill(v); if(await pw.count()>1) await pw.nth(1).fill(v); await p.getByRole('button',{name:'Create account'}).click(); await p.waitForTimeout(3000); await rec(p,'signup-pw-'+i,{m:await msg()});
 if(await p.getByText('☰').count()||await p.getByText('Create my workspace').count()){ console.log('ACCOUNT CREATED pw',i); await shot(p,'login-signup-password-rules-X-022--created-'+i); break; } }
await shot(p,'login-signup-password-rules-X-022--refused');
// recovery
await p.goto(B,{waitUntil:'networkidle'}); const f=p.getByText(/Forgot|Reset password/i).first(); console.log('forgot',await f.count());
if(await f.count()){ await f.click(); await p.waitForTimeout(1500); console.log((await body(p)).slice(0,600)); console.log(await p.locator('input').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.placeholder)));
 for(const [i,v] of P.entries()){ await p.locator('input').first().fill(v); const s=p.getByRole('button',{name:/Send|Reset|link/i}).first(); await s.click().catch(()=>{}); await p.waitForTimeout(2500); await rec(p,'recover-'+i,{m:await msg()}); }
 await shot(p,'login-recovery-X-016--refused'); }
dump('login'); await b.close();
