// Q59 long-lived driver. Keeps one signed-in browser context per role in memory (auth sessions live in sessionStorage, so state files do not work).
// Passwords: shared coach from shared.json; own accounts generated here and kept only in creds/Q59/accounts.json (mode 600).
// GET /session?name=coach|other|parent|coach2  -> signs in (or signs up once) and keeps the page.  GET /run?file=<abs module>&sessions=a,b&size=390x844 -> runs module default({S,L,log,q,...}).
import http from 'node:http'; import fs from 'node:fs'; import crypto from 'node:crypto'; import * as L from './lib.mjs';
const AF=L.CR+'accounts.json'; const accts=fs.existsSync(AF)?JSON.parse(fs.readFileSync(AF,'utf8')):{};
const save=()=>{ fs.writeFileSync(AF,JSON.stringify(accts),{mode:0o600}); };
const sess={}; // name -> {browser,ctx,page}
const email=n=>`qa-r3-q59-${n}@example.test`;
async function signup(page,role,em,pw){
  await page.goto(L.BASE+(role==='coach'?'/':'/parent'),{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Email address',{exact:true}).fill(em); await page.getByLabel('Password',{exact:true}).fill(pw);
  const c=page.getByLabel(/Confirm password/i); if(await c.count()) await c.fill(pw);
  await page.getByRole('button',{name:'Create account',exact:true}).click();
}
async function getSession(name,size=[390,844]){
  if(sess[name]) return sess[name];
  const {browser,ctx,page}=await L.open({size}); page.setDefaultTimeout(30000);
  const s={browser,ctx,page,name}; sess[name]=s;
  if(name==='coach'||name==='coachB'){ const sh=L.shared(); await L.signInPw(page,sh.coach.email,sh.coach.password,'coach'); }
  else if(name==='parent'){ const sh=L.shared(); await L.signInPw(page,sh.parent.email,sh.parent.password,'parent'); }
  else { const a=accts[name]; const role=name.startsWith('parent')?'parent':'coach';
    if(a){ await L.signInPw(page,a.email,a.pw,role); } else { const pw=crypto.randomBytes(18).toString('base64')+'aA1!'; accts[name]={email:email(name),pw,role}; save(); await signup(page,role,email(name),pw); } }
  return s;
}
let n=0;
http.createServer(async (req,res)=>{
  const u=new URL(req.url,'http://x'); const out=[]; const log=(...a)=>out.push(a.join(' '));
  try{
    if(u.pathname==='/session'){ const s=await getSession(u.searchParams.get('name')); log('session ok',s.name,s.page.url()); return res.end(out.join('\n')+'\n'); }
    if(u.pathname==='/close'){ const s=sess[u.searchParams.get('name')]; if(s){ await s.browser.close().catch(()=>{}); delete sess[s.name]; } return res.end('closed\n'); }
    if(u.pathname==='/accounts'){ return res.end(Object.entries(accts).map(([k,v])=>k+' '+v.email).join('\n')+'\n'); }
    const file=u.searchParams.get('file'); const names=(u.searchParams.get('sessions')||'coach').split(',').filter(Boolean);
    const S={}; for(const nm of names) S[nm]=await getSession(nm); const first=S[names[0]];
    const size=(u.searchParams.get('size')||'').split('x').map(Number); if(size.length==2) for(const s of Object.values(S)) await s.page.setViewportSize({width:size[0],height:size[1]});
    const m=await import(file+'?v='+(++n));
    await Promise.race([m.default({S,page:first?.page,ctx:first?.ctx,L,log,q:u.searchParams,accts,sess,email,newCtx:L.open}), new Promise((_,rej)=>setTimeout(()=>rej(new Error('module timeout 280s')),280000))]);
  }catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,4).join(' ')); }
  res.end(out.join('\n')+'\n');
}).listen(7959,'127.0.0.1',()=>console.log('driver listening'));
