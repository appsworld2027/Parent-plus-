// Long-lived local driver: passwords live in memory (and 600 files under the creds dir), never printed.
// /signup?role=coach|coach2|staff -> creates account (+ academy for coach roles); /run?file=<abs module>&role=..&size=WxH runs a module in a cached signed-in page.
import http from 'node:http'; import fs from 'node:fs'; import crypto from 'node:crypto'; import * as L from './lib.mjs';
const CD='/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q55/pw.json';
const pws=fs.existsSync(CD)?JSON.parse(fs.readFileSync(CD)):{};
const pw=(r)=>{ if(!pws[r]){ pws[r]=crypto.randomBytes(18).toString('base64')+'aA1!'; fs.writeFileSync(CD,JSON.stringify(pws),{mode:0o600}); } return pws[r]; };
let browser=await L.chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
let cache={}; let n=0;
async function B(){ if(!browser.isConnected()){ browser=await L.chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']}); for(const k of Object.keys(cache)) delete cache[k]; } return browser; }
async function getPage(role,size=[390,844]){ const k=role+size.join('x'); if(cache[k]&&!cache[k].page.isClosed()) return cache[k].page;
  const o=await L.open({size,browser:await B()}); await L.signIn(o.page,pw(role),role); cache[k]=o; return o.page; }
async function fresh(role,size=[390,844],{signin=true}={}){ const o=await L.open({size,browser:await B()}); if(signin) await L.signIn(o.page,pw(role),role); return o; }
async function signup(role,acad,name){
  const {ctx,page}=await L.open({browser:await B()}); const parent=role.startsWith('parent');
  await page.goto(L.BASE+(parent?'/parent':'/'),{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Create an account',exact:true}).click(); await page.waitForTimeout(800);
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(role)); await page.getByLabel('Password',{exact:true}).fill(pw(role));
  const c=page.getByLabel(/Confirm password/i); if(await c.count()) await c.fill(pw(role));
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  if(parent) return {ctx,page};
  await page.getByLabel('Your name',{exact:true}).waitFor({timeout:60000});
  await page.getByLabel('Your name',{exact:true}).fill(name); await page.getByLabel('Academy name',{exact:true}).fill(acad);
  await page.getByRole('button',{name:'Create my workspace',exact:true}).click(); await L.waitToday(page); return {ctx,page};
}
http.createServer(async (req,res)=>{
  const u=new URL(req.url,'http://x'); const out=[]; const log=(...a)=>out.push(a.join(' '));
  try{
    if(u.pathname==='/signup'){ const r=u.searchParams.get('role'); const o=await signup(r,u.searchParams.get('academy')||'Fictional R3 Q55 Studio',u.searchParams.get('name')||'Coach Q55 Test'); await L.shot(o.page,'setup','signup-'+r); if(!r.startsWith('parent')) await o.ctx.close(); else cache[r+'390x844']={page:o.page,ctx:o.ctx}; log('signup ok '+L.emailFor(r)); }
    else { const file=u.searchParams.get('file'); const size=(u.searchParams.get('size')||'390x844').split('x').map(Number);
      const m=await import(file+'?v='+(++n)); await m.default({L,log,q:u.searchParams,size,getPage:(r='coach',s=size)=>getPage(r,s),fresh,get browser(){return browser},pw,cache,E:L.emailFor}); }
  }catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,4).join(' ')); }
  res.end(out.join('\n')+'\n');
}).listen(Number(process.env.PORT||7965),'127.0.0.1',()=>console.log('driver listening'));
