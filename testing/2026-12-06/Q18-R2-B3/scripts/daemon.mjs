// Keeps browser sessions alive in one process so generated passwords stay in memory only (never written or printed).
import http from 'node:http';
process.on('uncaughtException',e=>console.log('UNCAUGHT',String(e).slice(0,300)));process.on('unhandledRejection',e=>console.log('UNHANDLED',String(e).slice(0,300)));
import * as L from './lib.mjs';
const S={pw:{}, pages:{}, L};
S.mk=async(name,opts={})=>{ const o=await L.open(opts); S.pages[name]=o; return o; };
http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://x'); const file=url.searchParams.get('f'); const args=(url.searchParams.get('a')||'').split(' ').filter(Boolean);
  const out=[]; const log=(...a)=>out.push(a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' '));
  try{ const m=await import(file+'?t='+Date.now()); await m.default(S,log,args); }
  catch(e){ out.push('ERROR '+(e.stack||e).toString().slice(0,1500)); }
  res.end(out.join('\n')+'\n');
}).listen(18142,'127.0.0.1',()=>console.log('daemon up'));
