import * as L from './lib.mjs';
const log=(...a)=>console.log(...a); const sh=L.shared(); const ID='trial-requests-X-001';
const {browser,page}=await L.open(); page.setDefaultTimeout(30000);
await L.signInPw(page,sh.coach.email,sh.coach.password,'coach');
await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(3000);
log(JSON.stringify(await L.buttons(page)).slice(0,900));
await browser.close();
