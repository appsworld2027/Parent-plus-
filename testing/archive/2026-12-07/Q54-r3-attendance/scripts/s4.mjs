import {mkClass} from './h3.mjs';
export default async function({getPage,L,log}){ const c=await getPage('coach'); log(await mkClass(c,'2026-12-07','17:30','18:30')); log(await mkClass(c,'2026-12-07','17:35','18:35'));
 const page=await getPage('parent'); const ev=[]; page.on('response',async r=>{ if(/send_parent_signal/.test(r.url())) ev.push(r.status()+' '+((await r.text().catch(()=>''))||'').slice(0,100)); });
 await page.getByRole('button',{name:'Refresh family records'}).click(); await page.waitForTimeout(3500); const n=await page.getByRole('button',{name:'Running late',exact:true}).count(); log('signal cards: '+n);
 for(let i=0;i<n;i++){ const b=page.getByRole('button',{name:'Running late',exact:true}).nth(i); await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(3000); }
 log(ev.join(' | ')); await L.shot(page,'signal-attendance-SC-011','03-parent-late'); }
