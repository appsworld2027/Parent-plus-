import * as L from './lib.mjs'; const CR='/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q63-review/'; const F='c_tp2.log'; const lg=s=>L.log(F,s);
const b=await L.launch(); const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Kolkata',locale:'en-IN'}); const page=await ctx.newPage();
import('node:fs').then(()=>0); await L.signIn(page,'qa-r3-q63-review-coach@example.test',(await import('node:fs')).readFileSync(CR+'coach.pw','utf8'));
const step=async(n,fn)=>{ try{ await fn(); }catch(e){ lg('ERR '+n+' '+String(e).slice(0,250)); } };
const seg=async(n=10)=>{ const t=(await L.text(page)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); return t.slice(i,i+n).join(' | '); };
const tpShot=async(id,st)=>{ await L.scrollTo(page,'Teaching path'); await L.shot(page,id,st); };
const mkDraft=async(txt)=>{ await L.openBatch(page,'Review Sunrise'); await page.waitForTimeout(3000); const cont=page.getByRole('button',{name:'Continue editing draft'}); if(await cont.count()){ await cont.click(); await page.waitForTimeout(1200); return; }
 await page.getByRole('button',{name:/Describe changes to how you teach|Describe how you teach/}).first().click(); await page.waitForTimeout(1000); await page.getByLabel('Your words (check and correct)',{exact:true}).fill(txt); await page.getByRole('button',{name:'Draft my path'}).click(); await page.waitForTimeout(600);
 for(let i=0;i<6 && !(await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).count());i++){ await page.getByRole('button',{name:/Skip|Next question/}).first().click({timeout:3000}).catch(()=>{}); await page.waitForTimeout(300); }
 const cb=page.getByRole('button',{name:'Create my draft path (simulated AI)'}); if(await cb.count()) await cb.click(); await page.waitForTimeout(2500); };
await step('X-016',async()=>{ await mkDraft('Session end (fictional Q63-review)'); await page.getByLabel('Stage 1 name',{exact:true}).fill('Review session stage');
 await page.route('**/rest/v1/rpc/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'})); await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(3000); lg('401 APPROVE: '+await seg(6)); lg('sign-in text: '+(await L.lines(page,/sign in|Sign in|session|PP-/i)).slice(0,4).join('|')); await tpShot('teaching-path-X-016','01-approve-session-ended'); await page.unroute('**/rest/v1/rpc/**'); });
await b.close();
