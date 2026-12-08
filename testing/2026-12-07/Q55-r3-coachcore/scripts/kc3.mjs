import {dd} from './att3.mjs'; import {trace} from './t.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p); const ev=[]; trace(p,ev,/rpc\/send_family|family_messages/);
 await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(3000);
 const b=p.getByRole('button',{name:/Send in Parent Plus/}).first(); log('send button count '+await b.count());
 await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(3500);
 const t=await L.text(p,9000); const a=t.indexOf('Worth a kind check-in'); log(t.slice(a,a+700).replace(/\n+/g,' | ')); log(ev.join('\n').slice(0,600));
 await p.getByText('Worth a kind check-in').first().scrollIntoViewIfNeeded(); await L.shot(p,'kind-checkins-SC-007-V2','02-after-send-tap'); }
