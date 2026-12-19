import {mkClass} from './h3.mjs'; import {openSched as openAtt} from './h6.mjs'; import {checked} from './h4.mjs'; import {goStudents} from './h.mjs';
export default async function({getPage,L,log}){ const a=await getPage('coach'), b=await getPage('coach',[393,844]);
 const kr=a.getByRole('button',{name:'Keep reviewing'}); if(await kr.count()) await kr.click(); const bk=a.getByRole('button',{name:'Back to student entry'}); if(await bk.count()){ await bk.click(); await a.waitForTimeout(500);} 
 log(await mkClass(a,'2026-12-07','23:20','23:50')); await openAtt(a,'23:20'); await openAtt(b,'23:20');
 for(const [pg,m] of [[a,'present'],[b,'excused']]){ await pg.getByRole('button',{name:'Mark all present'}).click(); if(m==='excused') for(const n of ['Aarav Test','Dev Test']) await pg.getByRole('radio',{name:`${n}: excused`,exact:true}).click(); }
 const S=x=>x.getByRole('button',{name:'Save attendance to class'}); await Promise.all([S(a).click(),S(b).click()]); await a.waitForTimeout(12000);
 for(const [k,pg] of [['A',a],['B',b]]){ log(k+': '+(await L.text(pg,3500)).split('\n').filter(l=>/saved|Present:|changed|conflict|already|Reference|not confirmed|rejected|reopen/i.test(l)).slice(0,3).join(' / ')); await L.shot(pg,'excused-attendance-X-009','0'+(k==='A'?1:2)+'-device-'+k); }
}
