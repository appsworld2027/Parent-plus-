import {dd} from './att3.mjs'; import {trace} from './t.mjs';
const kc=async(p,L)=>{ const t=await L.text(p,9000); const a=t.indexOf('Worth a kind check-in'); if(a<0) return 'NO CARD'; const b=t.indexOf('Speak your feedback'); return t.slice(a,b>a?b:a+1200).replace(/\n+/g,' | ').replace(/Only a fact[^|]*\| /,''); };
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p);
 await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(3500);
 await p.getByText('Worth a kind check-in').first().scrollIntoViewIfNeeded(); await L.shot(p,'kind-checkins-V4-S-37','01-card'); await L.shot(p,'checkins-reports-settings-SC-001','01-card-two-children');
 log('1 before: '+await kc(p,L));
 await p.getByRole('button',{name:'Dismiss for Aarav Test',exact:true}).click(); await p.waitForTimeout(2500);
 log('2 after dismiss Aarav: '+await kc(p,L)); await L.shot(p,'kind-checkins-V4-S-37','02-after-dismiss');
 await p.reload({waitUntil:'networkidle'}); await L.waitToday(p); await p.waitForTimeout(2500);
 log('3 after reload: '+await kc(p,L)); await p.getByText('Worth a kind check-in').first().scrollIntoViewIfNeeded(); await L.shot(p,'kind-checkins-V4-S-37','03-after-reload');
 // double tap send for Ria, trace
 const ev=[]; trace(p,ev,/rpc\/send_family_message|rest\/v1\/family_messages|messages/);
 const b=p.getByRole('button',{name:/Send in Parent Plus/}).first(); await b.dblclick(); await p.waitForTimeout(4000);
 log('4 after double-tap send: '+await kc(p,L)); log(ev.map(e=>e.slice(0,300)).join('\n')); await L.shot(p,'kind-checkins-SC-005-V2','02-after-double-tap');
 log(JSON.stringify((await L.text(p,3000)).split('\n').filter(l=>/sent|Sent|could not|error/i.test(l)).slice(0,5)));
}
