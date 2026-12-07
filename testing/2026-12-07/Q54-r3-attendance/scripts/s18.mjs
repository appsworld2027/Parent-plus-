import {mkClass} from './h3.mjs';
export default async function({getPage,L,log}){ const c=await getPage('coach'); const d=c.getByRole('button',{name:'Discard old draft and continue'}); if(await d.count()) await d.click();
 log(await mkClass(c,'2026-12-07','20:10','21:00')); const page=await getPage('parent'); const ev=[]; page.on('response',async r=>{ if(/send_parent_signal/.test(r.url())) ev.push(r.status()); });
 await page.getByRole('button',{name:'Refresh family records'}).click(); await page.waitForTimeout(3500); const n=await page.getByRole('button',{name:'Missing today',exact:true}).count(); log('cards '+n);
 for(let i=0;i<n;i++){ const b=page.getByRole('button',{name:'Missing today',exact:true}).nth(i); await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(2500); }
 log('signal status codes '+ev.join(',')); await L.shot(page,'signal-attendance-X-006','00-parent-missing-today'); }
