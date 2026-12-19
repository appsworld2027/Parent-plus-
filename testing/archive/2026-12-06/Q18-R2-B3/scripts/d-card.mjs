import {openRia} from './d-safety.mjs';
export default async function(S,log){ const L=S.L,page=S.pages.owner.page;
 const net=[]; page.on('response',async r=>{ if(/rpc|child_card|report/i.test(r.url()) && r.request().method()!=='GET') net.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,60)); });
 const seg=async(a='Ria Test · December',n=1400)=>{const t=await L.texts(page,16000); const i=t.indexOf(a); return i<0?'(missing '+a+')':t.slice(i,i+n)};
 const t0=Date.now(); await openRia(S,page); log('open ms',Date.now()-t0);
 log('CARD',await seg()); await L.shot(page,'coach-plus-child-card-X-001','01-card');
 log('BTN',JSON.stringify(await page.getByRole('button').allInnerTexts()));
 const idea=page.getByLabel('One idea for home (optional)');
 await idea.fill('Practise with Kiara Test at home'); await page.waitForTimeout(800); log('IDEA other child',await seg('One idea for home',300));
 await page.getByRole('button',{name:'Approve card'}).click(); await page.waitForTimeout(3000); log('APPROVE w other child',await seg('Ria Test · December',1200)); await L.shot(page,'child-card-SC-016-V2','01-other-child-name');
 await idea.fill('Must finish 10 drawings by next week to beat the others'); await page.waitForTimeout(800);
 await page.getByRole('button',{name:'Approve card'}).click().catch(e=>log('approve click',String(e).slice(0,80))); await page.waitForTimeout(3000); log('APPROVE w deadline',await seg('Ria Test · December',1200)); await L.shot(page,'child-card-SC-006-V2','01-deadline-words');
 await idea.fill('Mix two colours on a paper plate together.'); net.length=0;
 await page.getByRole('button',{name:'Approve card'}).dblclick().catch(e=>log('approve click',String(e).slice(0,80))); await page.waitForTimeout(4000);
 log('APPROVED',await seg('Ria Test · December',1500),'NET',JSON.stringify(net)); await L.shot(page,'coach-plus-child-card-X-002-V2','01-approved');
 log('BTN2',JSON.stringify(await page.getByRole('button').allInnerTexts()));
 log('MR',await seg('Child card: monthly progress report',1500)); 
}
