import http from 'node:http'; import fs from 'node:fs'; import * as L from './lib.mjs';
const pw=fs.readFileSync(L.CRED+'pw','utf8').trim();
const o=await L.open(); const {browser,ctx,page}=o;
await L.signIn(page,pw,'coach'); console.log('signed in');
let n=0;
http.createServer(async(req,res)=>{ const u=new URL(req.url,'http://x'); const out=[]; const log=(...a)=>out.push(a.join(' '));
  try{ const file=u.searchParams.get('file'); const m=await import(file+'?v='+(++n)); await m.default({browser,ctx,page,L,log,pw,q:u.searchParams}); }catch(e){ log('ERR '+String(e.stack||e).split('\n').slice(0,4).join(' ')); }
  res.end(out.join('\n')+'\n'); }).listen(7961,'127.0.0.1',()=>console.log('listening'));
