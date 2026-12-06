import {start,shot} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start(); await p.waitForTimeout(3000);
await p.getByLabel('Class name',{exact:true}).fill('Chess Basics'); await p.getByLabel('Start time today',{exact:true}).fill('21:00'); await p.getByLabel('Children names').fill('Ria Test\nAarav Test');
await p.getByText('Create my class').click(); await p.waitForTimeout(6000); await shot(p,'q45-setup2--quickstart'); const t=await body(p); console.log(t.slice(0,200), t.match(/[^\n]*(could not|valid|must|later|past)[^\n]*/gi));
await b.close();
