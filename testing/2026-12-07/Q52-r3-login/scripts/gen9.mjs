export default async function({log,L,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const mkp=async()=>{ const X=await newCtx([390,844]); await X.page.goto(L.BASE,{waitUntil:'networkidle'}); return X; };
  // a) long emails on sign-in
  { const X=await mkp(); const p=X.page; for(const [k,e] of [['254',('a'.repeat(60)+'@'+('b'.repeat(60)+'.').repeat(3)+'example.test').slice(0,254)],['300','a'.repeat(64)+'@'+('c'.repeat(60)+'.').repeat(4)+'example.test']]){ await p.getByLabel('Email address',{exact:true}).fill(e); await p.getByLabel('Password',{exact:true}).fill('some long wrong password 1'); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(3500); out('si-email-'+k,`len=${e.length} -> `+sw(await L.text(p,300)).slice(0,170)); await L.cshot(p,'si-email-'+k); } await X.browser.close(); }
  // b) sign-in lost response then retry
  { const X=await mkp(); const p=X.page; let n=0; await p.route('**/auth/v1/token**',async r=>{ n++; if(n===1){ await r.fetch().catch(()=>{}); await r.abort('connectionreset'); } else r.continue(); });
    await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('su15')); await p.getByLabel('Password',{exact:true}).fill(A.su15.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(6000); out('si-lost-response',sw(await L.text(p,300)).slice(0,200)); await L.cshot(p,'si-lost');
    await p.getByRole('button',{name:'Sign in',exact:true}).click().catch(()=>{}); await p.waitForTimeout(9000); out('si-retry-after-lost',`tokenCalls=${n} `+sw(await L.text(p,300)).slice(0,200)); await L.cshot(p,'si-lost-retry'); await X.browser.close(); }
  // c) sign-up lost response then retry
  { const X=await mkp(); const p=X.page; await p.getByRole('button',{name:'Create an account',exact:true}).click(); await p.waitForTimeout(500); let n=0; const pw='lost response harbor maple 52'; A.lost1={pw,app:'coach'}; L.saveAcct(A);
    await p.route('**/auth/v1/signup**',async r=>{ n++; if(n===1){ await r.fetch().catch(()=>{}); await r.abort('connectionreset'); } else r.continue(); });
    await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('lost1')); await p.getByLabel('Password',{exact:true}).fill(pw); await p.getByLabel('Confirm password',{exact:true}).fill(pw); await p.getByRole('button',{name:'Create account',exact:true}).click(); await p.waitForTimeout(5000); out('su-lost-response',sw(await L.text(p,300)).slice(0,200)+' | pwfield='+await p.getByLabel('Password',{exact:true}).inputValue().then(v=>v.length)); await L.cshot(p,'su-lost');
    await p.getByRole('button',{name:'Create account',exact:true}).click().catch(()=>{}); await p.waitForTimeout(7000); out('su-retry-after-lost',`signupCalls=${n} `+sw(await L.text(p,300)).slice(0,220)); await L.cshot(p,'su-lost-retry'); await X.browser.close(); }
  // d) sign-up two tabs same new email
  { const X=await newCtx([390,844]); const p1=X.page; const p2=await X.ctx.newPage(); const pw='two tab harbor maple lamp 52'; A.dup3={pw,app:'coach'}; L.saveAcct(A);
    for(const p of [p1,p2]){ await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByRole('button',{name:'Create an account',exact:true}).click(); await p.waitForTimeout(400); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('dup3')); await p.getByLabel('Password',{exact:true}).fill(pw); await p.getByLabel('Confirm password',{exact:true}).fill(pw); }
    await Promise.all([p1,p2].map(p=>p.getByRole('button',{name:'Create account',exact:true}).click())); await p1.waitForTimeout(8000); out('su-two-tabs',sw(await L.text(p1,200)).slice(0,150)+' || '+sw(await L.text(p2,200)).slice(0,150)); await L.cshot(p1,'su-two-tabs'); await X.browser.close(); }
}
