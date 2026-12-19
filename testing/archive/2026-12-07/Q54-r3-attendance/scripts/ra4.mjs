import {goStudents} from './h.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); const q=await getPage('coach',[393,844]);
 const arch=async(pg)=>{ await goStudents(pg); await pg.getByRole('button',{name:'All batches',exact:true}).click().catch(()=>{}); await pg.waitForTimeout(1200); await pg.getByRole('button',{name:'View profile for Archive Test',exact:true}).click(); await pg.waitForTimeout(2500); await pg.getByRole('button',{name:'Archive Archive Test'}).click(); await pg.waitForTimeout(800); await pg.getByRole('button',{name:'Confirm archive'}).click(); await pg.waitForTimeout(3500); };

 await arch(p); log('archived: '+(await L.text(p,1500)).split('\n').filter(l=>/archived/i.test(l)).slice(0,1).join(''));
 // lost response on restore
 await p.route(/rpc\/restore_student/,async r=>{ await r.fetch(); await r.abort('connectionreset'); }); await p.getByRole('button',{name:/^Restore/}).first().click(); await p.waitForTimeout(8000);
 log('restore lost response: '+(await L.text(p,3000)).split('\n').filter(l=>/restor|could not|confirm|Reference|Archived|Active|retry/i.test(l)).slice(0,5).join(' / ')); await L.shot(p,'restore-archived-X-011','01-lost-response'); await p.unroute(/rpc\/restore_student/);
 const b=p.getByRole('button',{name:/^Restore/}); log('restore button still offered: '+await b.count()); if(await b.count()){ await b.first().click(); await p.waitForTimeout(3500); log('retry: '+(await L.text(p,2500)).split('\n').filter(l=>/restor|back in|could not|Reference|already/i.test(l)).slice(0,3).join(' / ')); } await L.shot(p,'restore-archived-X-011','02-after-retry'); }
