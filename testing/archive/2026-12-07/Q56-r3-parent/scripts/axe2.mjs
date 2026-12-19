import {axe} from './axe1.mjs';
export default async function({coach,browser,L,log,q}){
  await coach.goto(L.BASE,{waitUntil:'domcontentloaded'}); await coach.getByRole('tab',{name:'Students'}).waitFor({timeout:40000}); await coach.getByRole('tab',{name:'Students'}).click(); await coach.waitForTimeout(1500); await coach.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await coach.waitForTimeout(3500);
  log('COACH PROFILE 390: '+JSON.stringify(await axe(coach)));
  await coach.getByRole('button',{name:/^Prepare December 2026 report/}).click(); await coach.waitForTimeout(3500);
  log('COACH CHILD CARD PREVIEW 390: '+JSON.stringify(await axe(coach)));
  await coach.getByText('Child card: monthly progress report').first().scrollIntoViewIfNeeded(); await L.shot(coach,'coach-plus-child-card-X-017','01-card-axe');
}
