import {goStudents} from './h.mjs';
import fs from 'node:fs';
export default async function({getPage,L,log,cache,q}){
  const pp=await getPage('parentb'); const page=await getPage('coachb');
  for(const kid of ['Ria Test']){
    await goStudents(page);
    await page.getByRole('button',{name:'View profile for '+kid,exact:true}).click(); await page.waitForTimeout(2500);
    await goStudents(page);
    await page.getByRole('button',{name:'View profile for '+kid,exact:true}).click(); await page.waitForTimeout(3000);
    await page.getByRole('checkbox',{name:'I verified the guardian and child match for '+kid,exact:true}).click();
    await page.getByRole('button',{name:'Approve Parent connection for '+kid,exact:true}).click();
    await page.getByText('Connection approved. Previously shared feedback is now available to this parent.',{exact:true}).waitFor({timeout:30000}); log('approved '+kid);
  }
}
