import {goStudents} from './h.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); const FX='/tmp/claude-0/s/934626150196/scratchpad/r3/q54fx/'; const ev=[]; p.on('response',async r=>{ if(/scan-roster|functions\/v1/.test(r.url())) ev.push(r.status()+' '+r.url().replace(/^.*v1\//,'')+' '+((await r.text().catch(()=>''))||'').slice(0,200)); });
 await goStudents(p); await p.getByRole('button',{name:/Scan student list/}).first().click(); await p.waitForTimeout(1500); await p.getByLabel('Batch for these students').selectOption({label:'Weekday U14'}).catch(()=>{});
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.getByRole('button',{name:'Take or choose register photo'}).click()]); await fc.setFiles(FX+'register.png'); await p.waitForTimeout(15000);
 log(ev.join('\n')); log((await L.text(p,3500)).replace(/\n+/g,' | ').slice(0,1500)); log(JSON.stringify(await L.btns(p))); await L.shot(p,'core-roster-scan-X-006','03-scan-result'); }
