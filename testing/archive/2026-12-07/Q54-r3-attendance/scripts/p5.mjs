import {goStudents} from './h.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coach'); await goStudents(page);
 await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(3000);
 const r=page.getByRole('button',{name:'Refresh Parent requests'}); if(await r.count()) await r.click(); await page.waitForTimeout(2500);
 await page.getByRole('checkbox',{name:'I verified the guardian and child match for Ria Test',exact:true}).click();
 await page.getByRole('button',{name:'Approve Parent connection for Ria Test',exact:true}).click();
 await page.getByText('Connection approved. Previously shared feedback is now available to this parent.',{exact:true}).waitFor({timeout:30000}); log('approved'); await L.shot(page,'setup','coach-approved'); }
