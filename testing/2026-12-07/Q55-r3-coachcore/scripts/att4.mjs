import {dd,mark} from './att3.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p);
 await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(2500);
 await p.getByRole('button',{name:'Open attendance for Clay Juniors at 19:00'}).click(); await p.waitForTimeout(3000); await dd(p);
 log((await L.text(p,1500)).replace(/\n+/g,' | ').slice(0,500));
 await mark(p,{'Aarav Test':'absent','Ria Test':'absent','Dev Test':'absent','Kiara Test':'present','Riya Kapoor Test':'excused','Meera Test':'present'},false);
 await L.shot(p,'att4','before-save'); await p.getByRole('button',{name:'Save attendance to class'}).click(); await p.waitForTimeout(5000);
 log((await L.text(p,2500)).split('\n').filter(l=>/saved|Present|error|could|unmarked|Mark/i.test(l)).join(' / ')); await L.shot(p,'att4','after-save'); }
