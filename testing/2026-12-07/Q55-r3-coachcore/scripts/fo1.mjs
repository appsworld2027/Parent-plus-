import {dd} from './att3.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p);
 await p.getByRole('tab',{name:'Post',exact:true}).click(); await p.waitForTimeout(2500);
 await p.getByLabel('Feedback batch',{exact:true}).selectOption({label:'Clay Juniors'}); await p.waitForTimeout(1500);
 await p.getByRole('button',{name:'One child'}).click(); await p.waitForTimeout(800);
 log((await L.text(p,2500)).replace(/\n+/g,' | ').slice(0,900)); log(JSON.stringify(await L.btns(p)));
 await p.getByRole('button',{name:'Ria Test',exact:true}).click().catch(e=>log('no Ria btn')); 
 await p.getByLabel('Observation text',{exact:true}).fill('Rolled a smooth ball today');
 await p.getByRole('button',{name:'Save draft to workspace'}).click(); await p.waitForTimeout(3500);
 log('after draft: '+(await L.text(p,5000)).split('\n').filter(l=>/draft|saved|recorded|revision|Review|share|photo|history/i.test(l)).join(' | ').slice(0,900)); await L.shot(p,'fo1','draft');
 await p.getByRole('button',{name:'Save feedback'}).click(); await p.waitForTimeout(4500);
 log('after record: '+(await L.text(p,5000)).split('\n').filter(l=>/draft|saved|recorded|revision|Review|share|photo|history/i.test(l)).join(' | ').slice(0,900)); log(JSON.stringify(await L.btns(p))); await L.shot(p,'fo1','recorded'); }
