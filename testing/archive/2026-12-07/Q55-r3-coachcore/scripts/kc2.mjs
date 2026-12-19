import {mkClass} from './h3.mjs'; import {dd,mark} from './att3.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb');
 log('class: '+await mkClass(p,'2026-12-07','21:30','22:30'));
 await dd(p); await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(2500);
 await p.getByRole('button',{name:'Open attendance for Clay Juniors at 21:30'}).click(); await p.waitForTimeout(3000); await dd(p);
 await mark(p,{'Aarav Test':'absent','Dev Test':'absent','Ria Test':'present','Kiara Test':'present','Meera Test':'present','Riya Kapoor Test':'present'});
 log((await L.text(p,2500)).split('\n').filter(l=>/saved|Present:|error|could/i.test(l)).slice(0,2).join(' / '));
 const bk=p.getByRole('button',{name:'Back to classes',exact:true}); if(await bk.count()) await bk.click(); await dd(p);
 await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(4000);
 const t=await L.text(p,9000); const a=t.indexOf('Worth a kind check-in'); log('card: '+(a<0?'NO CARD':t.slice(a,a+1500).replace(/\n+/g,' | ')));
 await p.getByText('Worth a kind check-in').first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(p,'kind-checkins-SC-007-V2','01-no-connected-family'); }
