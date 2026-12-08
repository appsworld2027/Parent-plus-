// Long-lived local driver (port 7952). Keeps one signed-in browser per role (session lives in sessionStorage so storageState cannot be reused).
process.on('uncaughtException',e=>console.error('UNCAUGHT',String(e).slice(0,200))); process.on('unhandledRejection',e=>console.error('UNHANDLED',String(e).slice(0,200)));
// Passwords are read from the creds dir outside the repo and never printed. POST /run?file=<abs module>&role=<role>&size=390x844
import http from 'node:http'; import * as L0 from './lib.mjs'; let L=L0;
const live={}; let n=0;
async function ensure(role,size){
  const key=role+size.join('x'); const a=L.acct()[role]; if(!a) throw new Error('no account '+role);
  let s=live[key]; if(!s){ const o=await L.open({size}); s=live[key]={...o,role}; }
  const {page}=s; const ok=async()=>{ try{ if(a.app==='parent') return await page.getByRole('tab',{name:'Parent Explore',exact:true}).isVisible(); return await page.getByRole('tab',{name:'Today',exact:true}).isVisible(); }catch{return false;} };
  if(!(await ok())){ await page.goto(L.BASE+(a.app==='parent'?'/parent':''),{waitUntil:'networkidle'}); await page.waitForTimeout(1500);
    if(!(await ok())){ const em=page.getByLabel('Email address',{exact:true}); if(await em.count()){ await em.fill(L.emailFor(role)); await page.getByLabel('Password',{exact:true}).fill(a.pw); await page.getByRole('button',{name:'Sign in',exact:true}).click(); }
      if(a.app==='parent') await page.getByRole('tab',{name:'Parent Explore',exact:true}).waitFor({timeout:60000}); else await L.waitToday(page,60000); } }
  return s;
}
http.createServer(async (req,res)=>{
  const u=new URL(req.url,'http://x'); const out=[]; const log=(...a)=>out.push(a.join(' '));
  if(u.pathname==='/close'){ for(const k in live){ await live[k].browser.close().catch(()=>{}); delete live[k]; } return res.end('closed\n'); }
  L=await import('./lib.mjs?v='+(++n)); const file=u.searchParams.get('file'); const role=u.searchParams.get('role')||'none'; const size=(u.searchParams.get('size')||'390x844').split('x').map(Number);
  let tmp; try{ let o; if(role==='none'){ tmp=await L.open({size}); o=tmp; } else o=await ensure(role,size);
    const m=await import(file+'?v='+(++n)); await m.default({...o,L,log,q:u.searchParams,live,ensure:(r)=>ensure(r,size),newCtx:(sz)=>L.open({size:sz||size})}); }
  catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,4).join(' ')); }
  finally{ await tmp?.browser.close().catch(()=>{}); }
  res.end(out.join('\n')+'\n');
}).listen(7952,'127.0.0.1',()=>console.log('driver listening'));
