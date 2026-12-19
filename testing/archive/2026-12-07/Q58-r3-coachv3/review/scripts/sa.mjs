import * as R from './rv.mjs';
const b=await R.launch(); const [c,p]=await R.signin(b);
await p.getByRole('tab',{name:'Students',exact:true}).click(); await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Add a student',exact:true}).click(); await p.waitForTimeout(800);
await p.getByLabel('Student name',{exact:true}).fill('Half typed Rv'); await p.reload({waitUntil:'networkidle'}); await p.getByRole('tab',{name:'Students',exact:true}).waitFor({timeout:60000});
const t=await R.text(p,600); console.log('after reload:',t.replace(/\n/g,' | ').slice(0,300),'| has name:',/Half typed/.test(await p.locator('body').innerHTML()));
await R.shot(p,'coach-v3-screens-Q7-011','R01-after-reload'); await b.close();
