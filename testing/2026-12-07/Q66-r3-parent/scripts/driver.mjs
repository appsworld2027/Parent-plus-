// Long-lived local driver. Password read from a 0600 file outside the repo. One signed-in browser context per role (kept open).
// /run?file=<module>&role=<coach|parent|coach2|...|both|none>&size=1280x800 ; modules get {page,coach,parent,L,log,q,browser,ctxs,pages,signIn,newPage}.
import http from 'node:http'; import * as L from './lib.mjs';
const ctxs={}; const pages={}; let browser; let n=0;
async function ensureBrowser(){ if(!browser||!browser.isConnected()){ browser=await L.launch(); for(const k of Object.keys(pages)) delete pages[k]; for(const k of Object.keys(ctxs)) delete ctxs[k]; } return browser; }
async function signIn(role,size){
  const b=await ensureBrowser(); const key=role+(size?size.join('x'):'');
  if(pages[key]&&!pages[key].isClosed()) return pages[key];
  const ctx=await L.newCtx(b,{size:size||[390,844]}); const page=await ctx.newPage(); ctxs[key]=ctx; pages[key]=page;
  await L.signInPage(page,role); return page;
}
async function newPage(role,size){ const b=await ensureBrowser(); const ctx=await L.newCtx(b,{size:size||[390,844]}); const page=await ctx.newPage(); ctxs['x'+Math.random()]=ctx; return page; }
http.createServer(async (req,res)=>{
  const u=new URL(req.url,'http://x'); const out=[]; const log=(...a)=>out.push(a.join(' '));
  try{
    const size=u.searchParams.get('size')?u.searchParams.get('size').split('x').map(Number):null;
    if(u.pathname==='/reset'){ for(const k of Object.keys(ctxs)){ await ctxs[k].close().catch(()=>{}); delete ctxs[k]; delete pages[k]; } log('reset'); }
    else if(u.pathname==='/signin'){ await signIn(u.searchParams.get('role'),size); log('signed in'); }
    else if(u.pathname==='/run'){
      const role=u.searchParams.get('role')||'none'; const b=await ensureBrowser(); const o={browser:b,L,log,q:u.searchParams,pw:L.PW,ctxs,pages,signIn:(r,s)=>signIn(r,s||size),newPage:(r,s)=>newPage(r,s||size)};
      if(role==='both'){ o.coach=await signIn('coach',size); o.parent=await signIn('parent',size); o.page=o.coach; }
      else if(role!=='none'){ o.page=await signIn(role,size); o[role]=o.page; }
      const m=await import(u.searchParams.get('file')+'?v='+(++n)); await m.default(o);
    }
  }catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,4).join(' ')); }
  res.end(out.join('\n')+'\n');
}).listen(7966,'127.0.0.1',()=>console.log('driver listening'));
