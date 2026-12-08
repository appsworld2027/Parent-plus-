import {goStudents} from './h.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); await p.getByRole('button',{name:'Confirm archive'}).click(); await p.waitForTimeout(3500);
 log('after archive: '+(await L.text(p,1500)).split('\n').filter(l=>/archiv|Restore/i.test(l)).slice(0,5).join(' / ')); await goStudents(p); await p.getByRole('button',{name:'Archived',exact:true}).click().catch(()=>{}); await p.waitForTimeout(2000);
 log('archived list: '+(await L.text(p,2500)).replace(/\n+/g,' | ').slice(60,700)); log(JSON.stringify((await L.btns(p)).filter(x=>/Restore|Archived|profile/i.test(x)))); await L.shot(p,'restore-archived-X-027','02-archived-list-one-item'); }
