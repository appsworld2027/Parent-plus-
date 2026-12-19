import {openRia} from './d-safety.mjs';
export default async function(S,log){ const L=S.L,page=S.pages.owner.page;
 const seg=async(a='Ria Test · December',n=1300)=>{const t=await L.texts(page,16000); const i=t.indexOf(a); return i<0?'(missing '+a+')':t.slice(i,i+n)};
 const net=[]; page.on('response',async r=>{ if(/rpc/i.test(r.url()) && r.request().method()!=='GET') net.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,60)); });
 await page.getByRole('button',{name:'Send card in Parent Plus'}).dblclick(); await page.waitForTimeout(5000); log('SENT',await seg('One idea for home |',500),'NET',JSON.stringify(net)); await L.shot(page,'coach-plus-child-card-X-012','01-sent-in-app');
 // parent sees it
 const pp=S.pages.parent.page; await pp.goto(L.BASE+'/parent'); await pp.waitForTimeout(10000); const pt=await L.texts(pp,8000); const j=pt.search(/December|card|monthly/i); log('PARENT',pt.slice(pt.indexOf('From coaches'),pt.indexOf('From coaches')+1500)); await L.shot(pp,'coach-plus-child-card-X-002','01-parent-sees-card');
 // monthly report December
 await openRia(S,page); await page.getByRole('button',{name:'Prepare December 2026 report'}).click(); await page.waitForTimeout(4000);
 log('MR DEC',await seg('Child card: monthly progress report',1800)); log('BTN',JSON.stringify(await page.getByRole('button').allInnerTexts())); await L.shot(page,'monthly-progress-report-X-002','01-december');
 await page.getByRole('button',{name:'Prepare November 2026 report'}).click(); await page.waitForTimeout(4000);
 log('MR NOV',await seg('Child card: monthly progress report',1500)); await L.shot(page,'monthly-progress-report-X-003','01-november-empty');
}
