import {openMedia,consent,pickSubjects,upload,F} from './m.mjs'; import {dd} from './att3.mjs'; import {trace} from './t.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p); await p.reload({waitUntil:'networkidle'}); await L.waitToday(p); await openMedia(p);
 await consent(p,'Kiara Test',{photos:true,videos:false,sharing:true,guardian:'Guardian of Kiara Test'}); log('kiara consent: '+(await L.text(p,9000)).split('\n').filter(l=>/permission recorded|could not/i.test(l)).slice(0,2).join(' | '));
 await pickSubjects(p,['Ria Test','Kiara Test']); await upload(p,'photo',F+'clay2.jpg'); log('group upload: '+(await L.text(p,9000)).split('\n').filter(l=>/saved privately|could not|Saved class media/i.test(l)).join(' | '));
 const unc=async n=>{ const c=p.getByRole('checkbox',{name:'Media includes '+n,exact:true}); if((await c.getAttribute('aria-checked'))==='true') await c.click(); };
 await unc('Ria Test'); const e=p.getByRole('checkbox',{name:'Everyone pictured is selected above',exact:true}); if((await e.getAttribute('aria-checked'))!=='true') await e.click();
 await upload(p,'photo',F+'clay1.jpg'); log('kiara-only upload: '+(await L.text(p,9000)).split('\n').filter(l=>/saved privately|could not|Saved class media|photo ·/i.test(l)).join(' | '));
 await L.shot(p,'core-class-media-V4-S-26','01-kiara-photos-uploaded');
 // withdraw Kiara
 await p.getByLabel('Student consent record',{exact:true}).selectOption({label:'Kiara Test'}); await p.getByLabel('Consenting guardian name',{exact:true}).fill('Guardian of Kiara Test'); await p.getByLabel('Permission evidence or withdrawal note',{exact:true}).fill('Withdrawn by phone today');
 await p.getByRole('checkbox',{name:'I confirm this records the guardian’s actual decision',exact:true}).click(); await p.getByRole('button',{name:'Withdraw guardian permission',exact:true}).click(); await p.waitForTimeout(3500);
 log('withdraw: '+(await L.text(p,9000)).split('\n').filter(l=>/withdrawn|could not/i.test(l)).slice(0,2).join(' | ')); await L.shot(p,'core-class-media-X-035','01-kiara-withdrawn');
}
