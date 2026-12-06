import {open,shot,dump,STATE,text,log} from './lib.mjs'; import {saveState} from './lib.mjs';
const {browser,ctx,page}=await open({state:STATE});
await page.goto((await import('./lib.mjs')).BASE,{waitUntil:'networkidle'});
await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:40000});
await page.waitForTimeout(4000);
log('TODAY', (await text(page,4000)).replace(/\n/g,' | '));
for (const tab of ['Schedule','Fees']) { await page.getByRole('tab',{name:tab,exact:true}).click(); await page.waitForTimeout(3500); log(tab,(await text(page,2500)).replace(/\n/g,' | ')); log('buttons',(await page.getByRole('button').allInnerTexts()).join(' ; ').slice(0,1500)); }
await saveState(ctx,page); dump('explore'); await browser.close();
