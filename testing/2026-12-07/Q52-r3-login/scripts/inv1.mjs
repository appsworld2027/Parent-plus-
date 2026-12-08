import fs from 'node:fs';
export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct(); const oh=L.hdrs(page);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Staff and roles');
  const bx=page.getByLabel('Batch Q52 Clay Juniors',{exact:true}).nth(1); if(!(await bx.isChecked())) await bx.click(); await page.getByLabel('Access days',{exact:true}).fill('30'); await page.getByRole('button',{name:'Create invite link',exact:true}).click(); await page.waitForTimeout(3500);
  let body=await page.locator('body').innerText(); const m=body.match(/assistant_invite=([0-9a-f]{64})/); const token=m?m[1]:''; out('invite-created',!!token+' ; tokenInUrlBar='+/assistant_invite/.test(page.url())); out('invite-btns',(await L.btns(page)).filter(x=>/Copy|Hide|invite|Cancel|Revoke/i.test(x)).join(' / '));
  fs.writeFileSync(L.CRED+'invite.txt',token,{mode:0o600});
  await page.evaluate(()=>{ const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n; while(n=w.nextNode()){ n.nodeValue=n.nodeValue.replace(/[0-9a-f]{64}/g,'[token hidden for screenshot]'); } });
  await L.cshot(page,'inv-created');
  // hide
  const hide=page.getByRole('button',{name:/Hide/}); if(await hide.count()){ await hide.first().click(); await page.waitForTimeout(800); } body=await page.locator('body').innerText(); out('after-hide-token-visible',/[0-9a-f]{64}/.test(body)); out('invite-list',sw(body.slice(body.search(/Or invite by link/),body.search(/Or invite by link/)+500))); await L.cshot(page,'inv-hidden');
  // staff2 redeems via link
  const C=await newCtx([390,844]); const p=C.page; const ch=L.hdrs(p);
  await p.goto(L.BASE+'/?assistant_invite='+token,{waitUntil:'networkidle'}); out('link-url-after-open',p.url().replace(token,'<token>')); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('staff2')); await p.getByLabel('Password',{exact:true}).fill(A.staff2.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(9000);
  out('redeemed-ui',sw((await L.text(p,700)))); await L.cshot(p,'inv-redeemed');
  // reuse the same token from parent account via RPC
  const P=await newCtx([390,844]); const ph=L.hdrs(P.page); await P.page.goto(L.BASE+'/parent',{waitUntil:'networkidle'}); await P.page.getByLabel('Email address',{exact:true}).fill(L.emailFor('parent')); await P.page.getByLabel('Password',{exact:true}).fill(A.parent.pw); await P.page.getByRole('button',{name:'Sign in',exact:true}).click(); await P.page.getByRole('tab',{name:'Parent Explore',exact:true}).waitFor({timeout:60000});
  out('redeem-used-token-by-parent',await L.rpc(P.page,ph,'redeem_assistant_invite',{invite_token:token}));
  for(const t of ['abc','','z'.repeat(64),token.toUpperCase(),'0'.repeat(64)]) out('redeem-bad:'+(t.length>10?t.slice(0,3)+'..'+t.length:t),await L.rpc(P.page,ph,'redeem_assistant_invite',{invite_token:t}));
  out('redeem-anon',await L.rpc(P.page,ph,'redeem_assistant_invite',{invite_token:token},{anon:true}));
  out('create-invite-as-parent',await L.rpc(P.page,ph,'create_assistant_invite',{target_academy:'00000000-0000-0000-0000-000000000000',batch_ids:[],valid_days:3}));
  // owner academy/batch ids via my_access of staff
  const S=await newCtx([390,844]); const sh=L.hdrs(S.page); await S.page.goto(L.BASE,{waitUntil:'networkidle'}); await S.page.getByLabel('Email address',{exact:true}).fill(L.emailFor('staff')); await S.page.getByLabel('Password',{exact:true}).fill(A.staff.pw); await S.page.getByRole('button',{name:'Sign in',exact:true}).click(); await S.page.waitForTimeout(8000); const acc=await L.rpc(S.page,sh,'assistant_my_access',{}); await S.browser.close(); out('staff2-access',acc.slice(0,160)); const aid=(acc.match(/"academy_id": "([^"]+)"/)||[])[1], bid=(acc.match(/"batches": \[\{"id": "([^"]+)"/)||[])[1]; fs.writeFileSync(L.CRED+'ids.json',JSON.stringify({aid,bid}),{mode:0o600});
  // limits (owner): pending invites 20 max
  let lastOk=0,res=[]; for(let i=1;i<=22;i++){ const r=await L.rpc(page,oh,'create_assistant_invite',{target_academy:aid,batch_ids:[bid],valid_days:7}); if(/^200/.test(r)) lastOk=i; else { res.push(i+':'+r.slice(0,100)); break; } }
  out('pending-invite-cap','created='+lastOk+' firstRefusal='+res.join(' ')); 
  out('valid-days-bounds',[0,366,1,365].map(async()=>0).length?'':'');
  for(const d of [0,366]) out('invite-days-'+d,(await L.rpc(page,oh,'create_assistant_invite',{target_academy:aid,batch_ids:[bid],valid_days:d})).slice(0,120));
  out('invite-dup-batch',(await L.rpc(page,oh,'create_assistant_invite',{target_academy:aid,batch_ids:[bid,bid],valid_days:3})).slice(0,120));
  out('invite-foreign-batch',(await L.rpc(page,oh,'create_assistant_invite',{target_academy:aid,batch_ids:['00000000-0000-0000-0000-000000000001'],valid_days:3})).slice(0,120));
  out('invite-empty-batches',(await L.rpc(page,oh,'create_assistant_invite',{target_academy:aid,batch_ids:[],valid_days:3})).slice(0,120));
  const list=await L.rpc(page,oh,'list_assistant_invites',{target_academy:aid}); out('list-invites-has-token',/[0-9a-f]{64}/.test(list)+' sample='+list.slice(0,160));
  await C.browser.close(); await P.browser.close();
}
