export default async function({page,L,log,newCtx}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const A=L.acct();
  const B=await newCtx([390,844]); const p=B.page; const hdr={};
  p.on('request',r=>{ if(/supabase\.co\/(rest|auth)/.test(r.url())){ const h=r.headers(); if(h.authorization&&h.apikey&&/Bearer ey/.test(h.authorization)){ hdr.a=h.authorization; hdr.k=h.apikey; } } });
  await p.goto(L.BASE,{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(L.emailFor('staff')); await p.getByLabel('Password',{exact:true}).fill(A.staff.pw); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.waitForTimeout(9000);
  out('assistant-home',sw((await L.text(p,1500)))); out('assistant-btns',(await L.btns(p)).join(' / ')); await L.cshot(p,'as-home');
  await B.browser.close();
}
