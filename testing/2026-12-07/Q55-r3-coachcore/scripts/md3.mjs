import {openMedia,consent,pickSubjects,upload,F} from './m.mjs'; import {trace} from './t.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coachb'); const ev=[]; trace(page,ev);
 await page.reload({waitUntil:'networkidle'}); await L.waitToday(page);
 await openMedia(page);
 await pickSubjects(page,['Ria Test']);
 log('btn state: '+(await L.text(page,6000)).split('\n').filter(l=>/Select students with photo/.test(l)).join('|'));
 await upload(page,'photo',F+'clay1.jpg');
 log('N3: '+(await L.text(page,6000)).split('\n').filter(l=>/saved|error|could|photo ·/i.test(l)).slice(0,6).join(' | ')); await L.shot(page,'md3','after-upload'); log(ev.join('\n'));
}
