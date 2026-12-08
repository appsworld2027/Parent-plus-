import {dd} from './att3.mjs'; import {trace} from './t.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p); const ev=[]; trace(p,ev,/rpc\/[a-z_]*(handoff|publish|feedback|share|observation)[a-z_]*/);
 await p.getByRole('checkbox',{name:/I reviewed the feedback, recipients and media/}).click(); const b=p.getByRole('button',{name:'Share approved feedback to Parent'}); await b.dblclick(); await p.waitForTimeout(5000);
 const t=await L.text(p,9000); log('after share: '+t.split('\n').filter(l=>/shared|Shared|held|Held|sent|queued|published|Published|could not|status|failed/i.test(l)).slice(0,10).join(' | ')); await L.shot(p,'core-feedback-observations-X-020','02-after-confirm'); log(ev.join('\n').slice(0,900)); }
