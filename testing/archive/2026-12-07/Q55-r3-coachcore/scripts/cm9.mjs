import {openMedia} from './m.mjs'; import {dd} from './att3.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p); await p.reload({waitUntil:'networkidle'}); await L.waitToday(p); await openMedia(p); await p.waitForTimeout(1500);
 await p.getByLabel('Student consent record',{exact:true}).selectOption({label:'Ria Test'}); await p.waitForTimeout(600);
 log('coach view of Ria consent after parent withdrawal: '+JSON.stringify(await p.locator('[role=checkbox]').evaluateAll(es=>es.filter(e=>/permits/.test(e.getAttribute('aria-label')||'')).map(e=>e.getAttribute('aria-label')+'='+e.getAttribute('aria-checked'))))); await L.shot(p,'core-class-media-X-035','02-coach-sees-parent-withdrawal'); }
