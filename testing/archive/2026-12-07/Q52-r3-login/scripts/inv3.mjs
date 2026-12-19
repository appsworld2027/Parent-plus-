import fs from 'node:fs';
export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct(); const oh=L.hdrs(page);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Staff and roles');
  const bx=page.getByLabel('Batch Q52 Clay Juniors',{exact:true}).nth(1); if(!(await bx.isChecked())) await bx.click(); await page.getByLabel('Access days',{exact:true}).fill('30'); await page.getByRole('button',{name:'Create invite link',exact:true}).click(); await page.waitForTimeout(3500);
  const url=await page.getByLabel('Invite link',{exact:true}).inputValue(); const token=(url.match(/assistant_invite=([0-9a-f]{64})/)||[])[1]||''; out('invite-created',!!token+' urlShape='+url.replace(token,'<token>')); fs.writeFileSync(L.CRED+'invite.txt',token,{mode:0o600});
  await page.evaluate(()=>{ const e=document.querySelector('input[aria-label="Invite link"]'); if(e){ const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(e,'[link hidden for screenshot]'); } }); await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await L.cshot(page,'inv-created');
  out('list-pending-text',sw((await L.text(page,2500)).match(/Pending invite[^\n]*\n?[^\n]*/g)?.join(' ')||'').slice(0,300));
  const C=await newCtx([390,844]); const p=C.page; const ch=L.hdrs(p);
  await p.goto(L.BASE+'/?assistant_invite='+token,{waitUntil:'networkidle'}); out('url-after-open',p.url().replace(token,'<token>')); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('staff2')); await p.getByLabel('Password',{exact:true}).fill(A.staff2.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(9000);
  out('redeemed-ui',sw((await L.text(p,700)))); await L.cshot(p,'inv-redeemed');
  out('staff2-access',(await L.rpc(p,ch,'assistant_my_access',{})).slice(0,200));
  // token reuse (parent acct)
  const P=await newCtx([390,844]); const ph=L.hdrs(P.page); await P.page.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await P.page.getByLabel('Email address',{exact:true}).fill(L.emailFor('parent')); await P.page.getByLabel('Password',{exact:true}).fill(A.parent.pw); await P.page.getByRole('button',{name:'Sign in',exact:true}).click(); await P.page.getByRole('tab',{name:'Parent Explore',exact:true}).waitFor({timeout:60000});
  out('reuse-by-parent',await L.rpc(P.page,ph,'redeem_assistant_invite',{invite_token:token}));
  // invite as existing assistant / owner caller: owner redeem own invite needs a fresh token => skip; revoke freeing slot
  await C.browser.close(); await P.browser.close();
}
