export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const B=await newCtx([390,844]); const p=B.page; 
  await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('staff')); await p.getByLabel('Password',{exact:true}).fill(A.staff.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByRole('button',{name:/^Open Q52 Clay Juniors/}).waitFor({timeout:60000});
  await p.getByRole('button',{name:/^Open Q52 Clay Juniors/}).click(); await p.waitForTimeout(3000); out('as-roster',sw((await L.text(p,1200)))); out('as-roster-btns',(await L.btns(p)).join(' / ')); await L.cshot(p,'as-roster');
  const body=await p.locator('body').innerText(); out('as-roster-has-fee-or-contact',/fee|₹|phone|\+91|age\b|note/i.test(body));
  // mark: Aarav present, Kiara late, Ria absent
  const mark=async(n,s)=>{ await p.getByRole('button',{name:new RegExp(`${s}.*${n}|${n}.*${s}`,'i')}).first().click().catch(async()=>{ await p.getByText(s,{exact:true}).first().click(); }); };
  out('mark-buttons',(await L.btns(p)).filter(x=>/present|late|absent|excused/i.test(x)).join(' / ').slice(0,300));
  await B.browser.close();
}
