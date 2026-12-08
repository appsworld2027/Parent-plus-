import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){
  const F=n=>page.getByLabel(n,{exact:true}); const create=page.getByRole('button',{name:'Create workshop',exact:true}); const msg=async()=> (await H.text(page,9000)).split('\n').filter(l=>/Enter|Use|must|cannot|Choose|saved|created|could not|Capacity|date|fee|Reference|YYYY/i.test(l)&&!/Starts on|Ends on|Fee in rupees|Fee and kit are/.test(l)).slice(0,5).join(' | ');
  const id='coach-w5-tutor-extras-Q7-001';
  await create.click(); await page.waitForTimeout(1500); log('all empty: '+await msg()); await H.shot(page,id,'01-all-empty');
  await F('Workshop title').fill('Q58 Clay Camp'); await F('Starts on (YYYY-MM-DD)').fill('abc'); await F('Ends on (YYYY-MM-DD)').fill('2026-12-20'); await F('Capacity').fill('ten'); await F('Fee in rupees').fill('x'); await create.click(); await page.waitForTimeout(1500); log('letters: '+await msg()); await H.shot(page,id,'02-letters');
  await F('Starts on (YYYY-MM-DD)').fill('2026-12-20'); await F('Ends on (YYYY-MM-DD)').fill('2026-12-10'); await F('Capacity').fill('10'); await F('Fee in rupees').fill('500'); await create.click(); await page.waitForTimeout(1500); log('end before start: '+await msg()); await H.shot(page,id,'03-end-before-start');
  await F('Starts on (YYYY-MM-DD)').fill('2020-01-01'); await F('Ends on (YYYY-MM-DD)').fill('2020-01-02'); await create.click(); await page.waitForTimeout(1500); log('past dates: '+await msg()); await H.shot(page,id,'04-past-dates');
}
