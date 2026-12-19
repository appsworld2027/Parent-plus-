import fs from 'fs'; import http from 'http'; import path from 'path';
export const OUT='/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-16/Q76-journey-v4plus-gu-w1';
export const SHA='2182887143fd5542d46e2b007b7467a763a48b17';
const HDR='row_id,plan_ref,persona,phase,surface,expected_before_run,steps,actual,status,reason_if_not_pass,evidence,severity_guess,build_sha\n';
if(!fs.existsSync(OUT+'/RESULTS.csv')) fs.writeFileSync(OUT+'/RESULTS.csv',HDR);
const q=s=>'"'+String(s??'').replace(/"/g,'""').replace(/\r?\n/g,' ')+'"';
export function row(r){fs.appendFileSync(OUT+'/RESULTS.csv',[r.id,r.ref,'Guest',r.phase,r.surface,r.exp,r.steps,r.act,r.status,r.reason||'',r.ev||'',r.sev||'',SHA].map(q).join(',')+'\n');console.log(r.id,r.status,'|',String(r.act).slice(0,160));}
export function serve(dir,port){return new Promise(res=>{const s=http.createServer((req,rs)=>{let p=decodeURIComponent(req.url.split('?')[0]);let f=path.join(dir,p);if(!f.startsWith(dir)||!fs.existsSync(f)||fs.statSync(f).isDirectory())f=path.join(dir,'index.html');const ext=path.extname(f);const t={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.ttf':'font/ttf','.ico':'image/x-icon'}[ext]||'application/octet-stream';rs.writeHead(200,{'content-type':t});fs.createReadStream(f).pipe(rs);}).listen(port,()=>res(s));});}
