import {open,shot,dump,STATE,BASE,text,log,saveState} from './lib.mjs';
const {browser,ctx,page:p}=await open({state:STATE});
await p.goto(BASE,{waitUntil:'networkidle'}); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:45000});
await p.getByRole('tab',{name:'Post',exact:true}).click(); await p.waitForTimeout(3000);
await p.locator('select').first().selectOption({label:'Keys Juniors'}); await p.waitForTimeout(2500);
log('POST',(await text(p,5000)).replace(/\n/g,' | '));
log('btns',(await p.getByRole('button').allInnerTexts()).map(s=>s.replace(/\n/g,' ')).join(' ; '));
log('checks',(await p.getByRole('checkbox').allInnerTexts()).join(';'), (await p.getByRole('radio').allInnerTexts()).join(';'));
await saveState(ctx,p); await browser.close();
