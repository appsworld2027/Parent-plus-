process.on('uncaughtException',e=>console.error('UNCAUGHT',String(e).slice(0,200))); process.on('unhandledRejection',e=>console.error('UNHANDLED',String(e).slice(0,200)));
// Long-lived local driver. Password read from a 0600 file outside the repo. Keeps one signed-in browser context per role.
// /run?file=<module>&role=coach|parent|both|none ; modules get {coach,parent,page,L,log,q,browser}. POST /open?role=.. signs in once.
import http from 'node:http'; import * as L from './lib.mjs';
const ctxs={}; const pages={}; let browser; let n=0;
async function ensureBrowser(){ if(!browser||!browser.isConnected()){ browser=await L.launch(); for(const k of Object.keys(pages)) delete pages[k]; for(const k of Object.keys(ctxs)) delete ctxs[k]; } return browser; }
async function signIn(role,size){
  const b=await ensureBrowser(); const key=role+(size?size.join('x'):'');
  if(pages[key]) return pages[key];
  const ctx=await L.newCtx(b,{size:size||[390,844]}); const page=await ctx.newPage(); ctxs[key]=ctx; pages[key]=page;
  await page.goto(L.BASE+(role==='coach'?'/':'/parent'),{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill(L.emailFor(role)); await page.getByLabel('Password',{exact:true}).fill(L.PW);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  if(role==='coach') await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000}); else await page.getByRole('tab',{name:/Home|Explore/}).first().waitFor({timeout:60000});
  return page;
}
http.createServer(async (req,res)=>{
  const u=new URL(req.url,'http://x'); const out=[]; const log=(...a)=>out.push(a.join(' '));
  try{
    const size=u.searchParams.get('size')?u.searchParams.get('size').split('x').map(Number):null;
    if(u.pathname==='/reset'){ for(const k of Object.keys(ctxs)){ await ctxs[k].close().catch(()=>{}); delete ctxs[k]; delete pages[k]; } log('reset'); }
    else if(u.pathname==='/signin'){ await signIn(u.searchParams.get('role'),size); log('signed in'); }
    else if(u.pathname==='/run'){
      const role=u.searchParams.get('role')||'none'; const b=await ensureBrowser(); const o={browser:b,L,log,q:u.searchParams,pw:L.PW,ctxs,pages,signIn};
      if(role==='coach'||role==='both') o.coach=await signIn('coach',size); if(role==='parent'||role==='both') o.parent=await signIn('parent',size);
      o.page=o.coach||o.parent;
      const m=await import(u.searchParams.get('file')+'?v='+(++n)); await m.default(o);
    }
  }catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,4).join(' ')); }
  res.end(out.join('\n')+'\n');
}).listen(7758,'127.0.0.1',()=>console.log('driver listening'));
