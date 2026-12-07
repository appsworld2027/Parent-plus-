import {openClass,checked} from './h4.mjs';
export default async function({getPage,L,log}){
 const p2=await getPage('coach',[392,844]); await openClass(p2,L); log('device2 (fresh sign-in) checked: '+await checked(p2)); await L.shot(p2,'attendance-correction-X-010','01-device2-after-signin');
 const p1=await getPage('coach'); await openClass(p1,L); log('device1 checked: '+await checked(p1));
 // concurrent correction of same class: dev1 Dev late->present, dev2 Dev late->absent
 await p1.getByRole('radio',{name:'Dev Test: present',exact:true}).click(); await p2.getByRole('radio',{name:'Dev Test: absent',exact:true}).click();
 await p1.getByLabel('Reason for the correction').fill('Device one says present'); await p2.getByLabel('Reason for the correction').fill('Device two says absent');
 const b1=p1.getByRole('button',{name:/Save correction with reason/}), b2=p2.getByRole('button',{name:/Save correction with reason/});
 await Promise.all([b1.click(),b2.click()]); await p1.waitForTimeout(5000);
 for(const [k,p] of [['dev1',p1],['dev2',p2]]){ const t=await L.text(p,2500); log(k+' outcome: '+t.split('\n').filter(l=>/Correction saved|changed|could not|conflict|already|updated|refresh|Try again|stale/i.test(l)).slice(0,4).join(' / ')); await p.getByText(/Correction|conflict|changed|saved/).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(p,'attendance-correction-X-029','02-'+k+'-outcome'); log(k+' checked: '+await checked(p)); }
}
