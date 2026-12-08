import {dd} from './att3.mjs'; import {trace} from './t.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p); const ev=[]; trace(p,ev,/rpc\/queue_parent_feedback/);
 const c11=p.getByRole('checkbox',{name:'Include class photo 11'}); log('photo 11 (Kiara group) disabled='+await c11.isDisabled().catch(()=>'?')+' aria-disabled='+await c11.getAttribute('aria-disabled').catch(()=>'?'));
 await c11.click({force:true,timeout:3000}).catch(()=>{}); log('after click, photo 11 checked='+await c11.getAttribute('aria-checked'));
 await p.getByRole('checkbox',{name:'Include class photo 1',exact:true}).click(); await p.getByRole('checkbox',{name:/I reviewed the feedback, recipients and media/}).click();
 log('share disabled='+await p.getByRole('button',{name:'Share approved feedback to Parent'}).isDisabled()); await p.getByRole('button',{name:'Share approved feedback to Parent'}).scrollIntoViewIfNeeded(); await L.shot(p,'core-class-media-X-018','01-group-photo-blocked-ria-photo-ticked');
 await p.getByRole('button',{name:'Share approved feedback to Parent'}).click(); await p.waitForTimeout(5000);
 log('after share: '+(await L.text(p,9000)).split('\n').filter(l=>/Shared|held|blocked|could not|Media/i.test(l)).slice(0,5).join(' | ')); log(ev.join('\n').slice(0,700)); await L.shot(p,'core-class-media-X-022','01-after-confirm'); }
