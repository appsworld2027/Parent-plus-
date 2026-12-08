process.on('uncaughtException',e=>console.error('UNCAUGHT',String(e).slice(0,200))); process.on('unhandledRejection',e=>console.error('UNHANDLED',String(e).slice(0,200)));
// Long-lived local driver (127.0.0.1:7962). Password generated in memory and mirrored to a 600 file under /tmp scratch creds (never in repo).
// Sessions (persistent pages) are kept in memory: S.coach, S.parent, ... A module is run with GET /run?file=<abs>&k=v ; it gets {S,L,log,q,B,mk,signIn,pw}.
import http from 'node:http'; import crypto from 'node:crypto'; import fs from 'node:fs'; import * as L from './lib.mjs';
const pwf=L.CRED+'pw'; let pw; if(fs.existsSync(pwf)) pw=fs.readFileSync(pwf,'utf8').trim(); else { pw=crypto.randomBytes(15).toString('base64').replace(/[+/=]/g,'x')+'aA1!'; fs.writeFileSync(pwf,pw,{mode:0o600}); }
const B=await L.launch(); const S={}; let n=0;
async function mk(name,size=[390,844]){ if(S[name]){ await S[name].ctx.close().catch(()=>{}); } const o=await L.newCtx(B,{size}); S[name]={...o,size}; return S[name]; }
http.createServer(async (req,res)=>{
  const u=new URL(req.url,'http://x'); const out=[]; const log=(...a)=>out.push(a.join(' '));
  try{
    if(u.pathname==='/exit'){ res.end('bye'); process.exit(0); }
    if(u.pathname==='/sessions'){ return res.end(Object.keys(S).join(',')); }
    const file=u.searchParams.get('file'); const m=await import(file+'?v='+(++n));
    await m.default({S,L,log,q:u.searchParams,B,mk,pw,signIn:(p,role='coach',email)=>L.signIn(p,email||L.emailFor(role),pw,role)});
  }catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,4).join(' ')); }
  res.end(out.join('\n')+'\n');
}).listen(7962,'127.0.0.1',()=>console.log('driver listening'));
