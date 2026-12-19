import {dd} from './att3.mjs'; import {trace} from './t.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p); const ev=[]; trace(p,ev,/rpc\/(prepare|publish|review|share|create|record|save)[a-z_]*/);
 const t0=Date.now(); await p.getByRole('button',{name:'Review and share to Parent'}).click();
 for(let i=0;i<30;i++){ await p.waitForTimeout(1000); if(/Confirm|Cancel|Publish|Share now|Exact/i.test(await L.text(p,9000).catch(()=>''))&&i>1) break; }
 log('review panel after '+Math.round((Date.now()-t0)/1000)+'s'); const t=await L.text(p,9000); const a=t.indexOf('Share to Parent'); log(t.slice(a,a+2500).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(p))); await L.shot(p,'fo2','review'); log(ev.join('\n').slice(0,800)); }
