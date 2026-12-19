import {addStudent,goStudents} from './h.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); await addStudent(p,'Archive Test',{phone:'+91 90000 54041'}); log('added: '+(await L.text(p,800)).split('\n').filter(l=>/saved/i.test(l)).slice(0,1).join(''));
 await goStudents(p); await p.getByRole('button',{name:'View profile for Archive Test',exact:true}).click(); await p.waitForTimeout(2500);
 await p.getByRole('button',{name:'Archive Archive Test'}).click(); await p.waitForTimeout(1200); log('after 1st tap: '+(await L.text(p,9000)).split('\n').filter(l=>/archive|confirm|keep/i.test(l)).slice(0,6).join(' / ')); log(JSON.stringify((await L.btns(p)).filter(x=>/archive|confirm|keep/i.test(x)))); await L.shot(p,'restore-archived-X-027','01-archive-confirm'); }
